using Microsoft.EntityFrameworkCore;
using TaskMate.Api.Data;
using TaskMate.Api.Domain;

namespace TaskMate.Api.Services;

public sealed class ReminderProcessor(TaskMateDbContext db, TimeProvider clock, IConfiguration configuration, IEmailSender emailSender, ILogger<ReminderProcessor> logger) : IReminderProcessor
{
    private const string Pending = "Pending";
    private const string Sent = "Sent";
    private const string Cancelled = "Cancelled";

    public async Task ProcessAsync(CancellationToken cancellationToken)
    {
        var now = clock.GetUtcNow().UtcDateTime;
        await ScheduleUpcomingRemindersAsync(now, cancellationToken);
        await db.SaveChangesAsync(cancellationToken);

        var preferences = await db.NotificationPreferences.AsNoTracking()
            .ToDictionaryAsync(item => item.UserId, cancellationToken);
        var dueReminders = await db.Reminders
            .Where(item => item.Status == Pending && item.ScheduledAtUtc <= now)
            .OrderBy(item => item.ScheduledAtUtc)
            .Take(100)
            .ToListAsync(cancellationToken);

        foreach (var reminder in dueReminders)
        {
            if (!IsEnabled(reminder, preferences))
            {
                Cancel(reminder, now);
                continue;
            }

            var content = await ResolveNotificationAsync(reminder, cancellationToken);
            if (content is null)
            {
                Cancel(reminder, now);
                continue;
            }

            var alreadyCreated = await db.Notifications.AnyAsync(
                item => item.ReminderId == reminder.Id, cancellationToken);

            // Task deadline emails are sent only when explicitly enabled. The
            // user's registered email address is read from the Users table.
            if (reminder.SourceType == "Task" &&
                reminder.Kind == "TaskDue24Hours" &&
                configuration.GetValue<bool>("Email:Enabled"))
            {
                var userEmail = await db.Users.AsNoTracking()
                    .Where(user => user.Id == reminder.UserId)
                    .Select(user => user.Email)
                    .SingleOrDefaultAsync(cancellationToken);

                if (!string.IsNullOrWhiteSpace(userEmail))
                {
                    await emailSender.SendAsync(
                        userEmail,
                        content.Value.Title,
                        $"{content.Value.Message}\n\nThis is an automatic reminder from TaskMate.",
                        cancellationToken);
                    logger.LogInformation("Task deadline email sent for reminder {ReminderId}.", reminder.Id);
                }
            }

            if (!alreadyCreated)
            {
                db.Notifications.Add(new Notification
                {
                    UserId = reminder.UserId,
                    ReminderId = reminder.Id,
                    Title = content.Value.Title,
                    Message = content.Value.Message,
                    LinkUrl = content.Value.LinkUrl,
                    CreatedAtUtc = now
                });
            }

            reminder.Status = Sent;
            reminder.ProcessedAtUtc = now;
        }

        await db.SaveChangesAsync(cancellationToken);
    }

    private async Task ScheduleUpcomingRemindersAsync(DateTime now, CancellationToken cancellationToken)
    {
        var preferences = await db.NotificationPreferences.AsNoTracking()
            .ToDictionaryAsync(item => item.UserId, cancellationToken);
        var today = DateOnly.FromDateTime(now);
        var taskHorizon = today.AddDays(30);
        var tasks = await db.Tasks.AsNoTracking()
            .Where(task => task.DueDate != null &&
                           task.DueDate >= today &&
                           task.DueDate <= taskHorizon &&
                           task.Status != TaskState.Completed)
            .ToListAsync(cancellationToken);

        foreach (var task in tasks)
        {
            if (preferences.TryGetValue(task.UserId, out var preference) &&
                !preference.TaskRemindersEnabled)
            {
                continue;
            }

            // Date-only task deadlines are treated as end-of-day UTC. The reminder
            // is scheduled 24 hours earlier and remains stable across app restarts.
            var targetAtUtc = DateTime.SpecifyKind(
                task.DueDate!.Value.ToDateTime(TimeOnly.MaxValue), DateTimeKind.Utc);
            await AddReminderIfMissingAsync(
                task.UserId,
                "Task",
                task.Id,
                "TaskDue24Hours",
                targetAtUtc,
                targetAtUtc.AddDays(-1),
                cancellationToken);
        }

        var examHorizon = now.AddDays(90);
        var exams = await db.Exams.AsNoTracking()
            .Where(exam => exam.ScheduledAtUtc > now && exam.ScheduledAtUtc <= examHorizon)
            .ToListAsync(cancellationToken);

        foreach (var exam in exams)
        {
            if (preferences.TryGetValue(exam.UserId, out var preference) &&
                !preference.ExamRemindersEnabled)
            {
                continue;
            }

            var remaining = exam.ScheduledAtUtc - now;
            if (remaining >= TimeSpan.FromHours(24))
            {
                await AddReminderIfMissingAsync(
                    exam.UserId, "Exam", exam.Id, "Exam24Hours",
                    exam.ScheduledAtUtc, exam.ScheduledAtUtc.AddHours(-24), cancellationToken);
            }

            // When an exam is first added less than an hour before it starts,
            // create the one-hour reminder immediately instead of losing it.
            if (remaining >= TimeSpan.FromHours(1) || remaining > TimeSpan.Zero)
            {
                await AddReminderIfMissingAsync(
                    exam.UserId, "Exam", exam.Id, "Exam1Hour",
                    exam.ScheduledAtUtc, exam.ScheduledAtUtc.AddHours(-1), cancellationToken);
            }
        }
    }

    private async Task AddReminderIfMissingAsync(
        Guid userId,
        string sourceType,
        Guid sourceId,
        string kind,
        DateTime targetAtUtc,
        DateTime scheduledAtUtc,
        CancellationToken cancellationToken)
    {
        var idempotencyKey = $"{sourceType}:{sourceId:N}:{kind}:{targetAtUtc.Ticks}";
        if (await db.Reminders.AnyAsync(
                item => item.IdempotencyKey == idempotencyKey, cancellationToken))
        {
            return;
        }

        db.Reminders.Add(new Reminder
        {
            UserId = userId,
            SourceType = sourceType,
            SourceId = sourceId,
            Kind = kind,
            TargetAtUtc = targetAtUtc,
            ScheduledAtUtc = scheduledAtUtc,
            IdempotencyKey = idempotencyKey,
            Status = Pending,
            CreatedAtUtc = clock.GetUtcNow().UtcDateTime
        });
    }

    private async Task<NotificationContent?> ResolveNotificationAsync(
        Reminder reminder,
        CancellationToken cancellationToken)
    {
        if (reminder.SourceType == "Task")
        {
            var task = await db.Tasks.AsNoTracking().SingleOrDefaultAsync(
                item => item.Id == reminder.SourceId && item.UserId == reminder.UserId,
                cancellationToken);
            if (task is null || task.Status == TaskState.Completed || task.DueDate is null)
            {
                return null;
            }

            var currentTarget = DateTime.SpecifyKind(
                task.DueDate.Value.ToDateTime(TimeOnly.MaxValue), DateTimeKind.Utc);
            if (currentTarget.Ticks != reminder.TargetAtUtc.Ticks)
            {
                return null;
            }

            return new NotificationContent(
                "Task deadline coming up",
                $"{task.Title} is due on {task.DueDate.Value:yyyy-MM-dd}.",
                $"/Tasks?edit={task.Id}");
        }

        if (reminder.SourceType == "Exam")
        {
            var exam = await db.Exams.AsNoTracking().SingleOrDefaultAsync(
                item => item.Id == reminder.SourceId && item.UserId == reminder.UserId,
                cancellationToken);
            if (exam is null || exam.ScheduledAtUtc.Ticks != reminder.TargetAtUtc.Ticks)
            {
                return null;
            }

            var title = reminder.Kind == "Exam24Hours"
                ? "Exam tomorrow"
                : "Exam starting soon";
            return new NotificationContent(
                title,
                $"{exam.Title} starts at {exam.ScheduledAtUtc:yyyy-MM-dd HH:mm} UTC.",
                $"/Exams?edit={exam.Id}");
        }

        return null;
    }

    private static bool IsEnabled(
        Reminder reminder,
        IReadOnlyDictionary<Guid, NotificationPreference> preferences)
    {
        if (!preferences.TryGetValue(reminder.UserId, out var preference))
        {
            return true;
        }

        return reminder.SourceType switch
        {
            "Task" => preference.TaskRemindersEnabled,
            "Exam" => preference.ExamRemindersEnabled,
            _ => false
        };
    }

    private static void Cancel(Reminder reminder, DateTime now)
    {
        reminder.Status = Cancelled;
        reminder.ProcessedAtUtc = now;
    }

    private readonly record struct NotificationContent(string Title, string Message, string LinkUrl);
}
