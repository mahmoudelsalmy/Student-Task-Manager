using Microsoft.EntityFrameworkCore;
using TaskMate.Application.DTOs;
using TaskMate.Application.Interfaces;
using TaskMate.Core.Entities;
using TaskMate.Infrastructure.Data;

namespace TaskMate.Infrastructure.Services;

public sealed class NotificationService(TaskMateDbContext db, TimeProvider clock) : INotificationService
{
    public async Task<NotificationInboxResponse> GetInboxAsync(Guid userId, bool unreadOnly, int limit, CancellationToken cancellationToken)
    {
        var owned = db.Notifications.AsNoTracking().Where(item => item.UserId == userId);
        var unreadCount = await owned.CountAsync(item => item.ReadAtUtc == null, cancellationToken);
        var query = unreadOnly ? owned.Where(item => item.ReadAtUtc == null) : owned;
        var items = await query.OrderByDescending(item => item.CreatedAtUtc)
            .ThenByDescending(item => item.Id).Take(limit).ToListAsync(cancellationToken);
        return new NotificationInboxResponse(items.Select(ToResponse).ToArray(), unreadCount);
    }

    public async Task<NotificationPreferencesResponse> GetPreferencesAsync(Guid userId, CancellationToken cancellationToken)
    {
        var preference = await db.NotificationPreferences.AsNoTracking()
            .SingleOrDefaultAsync(item => item.UserId == userId, cancellationToken);
        return preference is null
            ? new NotificationPreferencesResponse(true, true)
            : new NotificationPreferencesResponse(preference.TaskRemindersEnabled, preference.ExamRemindersEnabled);
    }

    public async Task<NotificationPreferencesResponse> UpdatePreferencesAsync(Guid userId, UpdateNotificationPreferencesRequest request, CancellationToken cancellationToken)
    {
        var preference = await db.NotificationPreferences
            .SingleOrDefaultAsync(item => item.UserId == userId, cancellationToken);
        if (preference is null)
        {
            preference = new NotificationPreference { UserId = userId };
            db.NotificationPreferences.Add(preference);
        }
        preference.TaskRemindersEnabled = request.TaskRemindersEnabled;
        preference.ExamRemindersEnabled = request.ExamRemindersEnabled;
        preference.UpdatedAtUtc = clock.GetUtcNow().UtcDateTime;
        await db.SaveChangesAsync(cancellationToken);
        return new NotificationPreferencesResponse(preference.TaskRemindersEnabled, preference.ExamRemindersEnabled);
    }

    public async Task<bool> MarkReadAsync(Guid userId, Guid notificationId, CancellationToken cancellationToken)
    {
        var notification = await db.Notifications.SingleOrDefaultAsync(
            item => item.Id == notificationId && item.UserId == userId, cancellationToken);
        if (notification is null) return false;
        notification.ReadAtUtc ??= clock.GetUtcNow().UtcDateTime;
        await db.SaveChangesAsync(cancellationToken);
        return true;
    }

    public async Task MarkAllReadAsync(Guid userId, CancellationToken cancellationToken)
    {
        var now = clock.GetUtcNow().UtcDateTime;
        await db.Notifications.Where(item => item.UserId == userId && item.ReadAtUtc == null)
            .ExecuteUpdateAsync(update => update.SetProperty(item => item.ReadAtUtc, now), cancellationToken);
    }

    private static NotificationResponse ToResponse(Notification item) => new(
        item.Id, item.Title, item.Message, item.LinkUrl,
        new DateTimeOffset(DateTime.SpecifyKind(item.CreatedAtUtc, DateTimeKind.Utc)),
        item.ReadAtUtc is null ? null : new DateTimeOffset(DateTime.SpecifyKind(item.ReadAtUtc.Value, DateTimeKind.Utc)));
}
