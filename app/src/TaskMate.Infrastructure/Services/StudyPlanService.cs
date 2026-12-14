using Microsoft.EntityFrameworkCore;
using TaskMate.Application.DTOs;
using TaskMate.Application.Interfaces;
using TaskMate.Core.Entities;
using TaskMate.Infrastructure.Data;

namespace TaskMate.Infrastructure.Services;

public sealed class StudyPlanService(TaskMateDbContext db, TimeProvider clock) : IStudyPlanService
{
    public async Task<IReadOnlyList<StudyPlanBlockResponse>> GetBlocksAsync(Guid userId, DateTimeOffset fromUtc, DateTimeOffset throughUtc, CancellationToken cancellationToken)
    {
        var blocks = await db.StudyPlanBlocks.AsNoTracking()
            .Where(block => block.UserId == userId && block.StartsAtUtc >= fromUtc.UtcDateTime && block.StartsAtUtc < throughUtc.UtcDateTime)
            .OrderBy(block => block.StartsAtUtc).ToListAsync(cancellationToken);
        return blocks.Select(ToResponse).ToArray();
    }

    public async Task<ApplicationResult<StudyPlanBlockResponse>> CreateBlockAsync(Guid userId, StudyPlanBlockRequest request, CancellationToken cancellationToken)
    {
        var error = await ValidateReferencesAsync(userId, request, cancellationToken);
        if (error is not null) return ApplicationResult<StudyPlanBlockResponse>.Invalid(error);
        var block = new StudyPlanBlock
        {
            UserId = userId, CourseId = request.CourseId, TaskId = request.TaskId,
            Title = request.Title.Trim(), StartsAtUtc = request.StartsAtUtc.UtcDateTime,
            DurationMinutes = request.DurationMinutes, CreatedAtUtc = clock.GetUtcNow().UtcDateTime
        };
        db.StudyPlanBlocks.Add(block);
        await db.SaveChangesAsync(cancellationToken);
        return ApplicationResult<StudyPlanBlockResponse>.Success(ToResponse(block));
    }

    public async Task<ApplicationResult<StudyPlanBlockResponse>> UpdateBlockAsync(Guid userId, Guid blockId, StudyPlanBlockRequest request, CancellationToken cancellationToken)
    {
        var block = await db.StudyPlanBlocks.SingleOrDefaultAsync(item => item.Id == blockId && item.UserId == userId, cancellationToken);
        if (block is null) return ApplicationResult<StudyPlanBlockResponse>.Missing();
        var error = await ValidateReferencesAsync(userId, request, cancellationToken);
        if (error is not null) return ApplicationResult<StudyPlanBlockResponse>.Invalid(error);
        block.CourseId = request.CourseId;
        block.TaskId = request.TaskId;
        block.Title = request.Title.Trim();
        block.StartsAtUtc = request.StartsAtUtc.UtcDateTime;
        block.DurationMinutes = request.DurationMinutes;
        await db.SaveChangesAsync(cancellationToken);
        return ApplicationResult<StudyPlanBlockResponse>.Success(ToResponse(block));
    }

    public async Task<bool> DeleteBlockAsync(Guid userId, Guid blockId, CancellationToken cancellationToken)
    {
        var block = await db.StudyPlanBlocks.SingleOrDefaultAsync(item => item.Id == blockId && item.UserId == userId, cancellationToken);
        if (block is null) return false;
        db.StudyPlanBlocks.Remove(block);
        await db.SaveChangesAsync(cancellationToken);
        return true;
    }

    private async Task<string?> ValidateReferencesAsync(Guid userId, StudyPlanBlockRequest request, CancellationToken cancellationToken)
    {
        if (request.StartsAtUtc == default || request.StartsAtUtc.Offset != TimeSpan.Zero)
            return "StartsAtUtc must use the UTC offset (Z).";
        if (request.CourseId is { } courseId &&
            !await db.Courses.AnyAsync(course => course.Id == courseId && course.UserId == userId, cancellationToken))
            return "The selected course does not belong to your account.";
        if (request.TaskId is { } taskId &&
            !await db.Tasks.AnyAsync(task => task.Id == taskId && task.UserId == userId, cancellationToken))
            return "The selected task does not belong to your account.";
        if (request.CourseId is not null && request.TaskId is not null &&
            !await db.Tasks.AnyAsync(task => task.Id == request.TaskId && task.UserId == userId && task.CourseId == request.CourseId, cancellationToken))
            return "The selected task is not linked to the selected course.";
        return null;
    }

    private static StudyPlanBlockResponse ToResponse(StudyPlanBlock block) => new(
        block.Id, block.Title, new DateTimeOffset(DateTime.SpecifyKind(block.StartsAtUtc, DateTimeKind.Utc)),
        block.DurationMinutes, block.CourseId, block.TaskId,
        new DateTimeOffset(DateTime.SpecifyKind(block.CreatedAtUtc, DateTimeKind.Utc)));
}
