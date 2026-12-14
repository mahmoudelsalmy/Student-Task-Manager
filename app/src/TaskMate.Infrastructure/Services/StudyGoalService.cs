using Microsoft.EntityFrameworkCore;
using TaskMate.Application.DTOs;
using TaskMate.Application.Interfaces;
using TaskMate.Core.Entities;
using TaskMate.Infrastructure.Data;

namespace TaskMate.Infrastructure.Services;

public sealed class StudyGoalService(TaskMateDbContext db, TimeProvider clock) : IStudyGoalService
{
    public async Task<IReadOnlyList<StudyGoalResponse>> GetGoalsAsync(Guid userId, CancellationToken cancellationToken)
    {
        var goals = await db.StudyGoals.AsNoTracking().Where(goal => goal.UserId == userId)
            .OrderBy(goal => goal.CreatedAtUtc).ToListAsync(cancellationToken);
        var monday = WeekStartUtc(clock.GetUtcNow().UtcDateTime);
        var responses = new List<StudyGoalResponse>(goals.Count);
        foreach (var goal in goals)
        {
            var sessions = db.StudySessions.Where(session => session.UserId == userId && session.StartedAtUtc >= monday);
            if (goal.CourseId is { } courseId) sessions = sessions.Where(session => session.CourseId == courseId);
            var minutes = await sessions.SumAsync(session => (int?)session.DurationMinutes, cancellationToken) ?? 0;
            responses.Add(ToResponse(goal, minutes));
        }
        return responses;
    }

    public async Task<ApplicationResult<StudyGoalResponse>> CreateGoalAsync(Guid userId, StudyGoalRequest request, CancellationToken cancellationToken)
    {
        if (!await OwnsCourseAsync(userId, request.CourseId, cancellationToken))
            return ApplicationResult<StudyGoalResponse>.Invalid("The selected course does not belong to your account.");
        var goal = new StudyGoal
        {
            UserId = userId, CourseId = request.CourseId, Title = request.Title.Trim(),
            TargetMinutesPerWeek = request.TargetMinutesPerWeek, CreatedAtUtc = clock.GetUtcNow().UtcDateTime
        };
        db.StudyGoals.Add(goal);
        await db.SaveChangesAsync(cancellationToken);
        return ApplicationResult<StudyGoalResponse>.Success(ToResponse(goal, 0));
    }

    public async Task<ApplicationResult<StudyGoalResponse>> UpdateGoalAsync(Guid userId, Guid goalId, StudyGoalRequest request, CancellationToken cancellationToken)
    {
        var goal = await db.StudyGoals.SingleOrDefaultAsync(item => item.Id == goalId && item.UserId == userId, cancellationToken);
        if (goal is null) return ApplicationResult<StudyGoalResponse>.Missing();
        if (!await OwnsCourseAsync(userId, request.CourseId, cancellationToken))
            return ApplicationResult<StudyGoalResponse>.Invalid("The selected course does not belong to your account.");
        goal.CourseId = request.CourseId;
        goal.Title = request.Title.Trim();
        goal.TargetMinutesPerWeek = request.TargetMinutesPerWeek;
        await db.SaveChangesAsync(cancellationToken);
        var sessions = db.StudySessions.Where(session => session.UserId == userId && session.StartedAtUtc >= WeekStartUtc(clock.GetUtcNow().UtcDateTime));
        if (goal.CourseId is { } courseId) sessions = sessions.Where(session => session.CourseId == courseId);
        var minutes = await sessions.SumAsync(session => (int?)session.DurationMinutes, cancellationToken) ?? 0;
        return ApplicationResult<StudyGoalResponse>.Success(ToResponse(goal, minutes));
    }

    public async Task<bool> DeleteGoalAsync(Guid userId, Guid goalId, CancellationToken cancellationToken)
    {
        var goal = await db.StudyGoals.SingleOrDefaultAsync(item => item.Id == goalId && item.UserId == userId, cancellationToken);
        if (goal is null) return false;
        db.StudyGoals.Remove(goal);
        await db.SaveChangesAsync(cancellationToken);
        return true;
    }

    private Task<bool> OwnsCourseAsync(Guid userId, Guid? courseId, CancellationToken cancellationToken) =>
        courseId is null ? Task.FromResult(true) : db.Courses.AnyAsync(course => course.Id == courseId && course.UserId == userId, cancellationToken);

    private static DateTime WeekStartUtc(DateTime now)
    {
        var monday = now.Date.AddDays(-(((int)now.DayOfWeek + 6) % 7));
        return DateTime.SpecifyKind(monday, DateTimeKind.Utc);
    }

    private static StudyGoalResponse ToResponse(StudyGoal goal, int minutes) => new(
        goal.Id, goal.CourseId, goal.Title, goal.TargetMinutesPerWeek, minutes,
        DateTime.SpecifyKind(goal.CreatedAtUtc, DateTimeKind.Utc));
}
