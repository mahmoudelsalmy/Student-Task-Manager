using Microsoft.EntityFrameworkCore;
using TaskMate.Application.DTOs;
using TaskMate.Application.Interfaces;
using TaskMate.Core.Entities;
using TaskMate.Infrastructure.Data;

namespace TaskMate.Infrastructure.Services;

public sealed class ExamService(TaskMateDbContext db, TimeProvider clock) : IExamService
{
    public async Task<IReadOnlyList<ExamResponse>> GetExamsAsync(Guid userId, CancellationToken cancellationToken)
    {
        var exams = await db.Exams.AsNoTracking().Where(exam => exam.UserId == userId)
            .OrderBy(exam => exam.ScheduledAtUtc).ToListAsync(cancellationToken);
        return exams.Select(ToResponse).ToArray();
    }

    public async Task<ExamResponse?> GetExamAsync(Guid userId, Guid examId, CancellationToken cancellationToken)
    {
        var exam = await db.Exams.AsNoTracking()
            .SingleOrDefaultAsync(item => item.Id == examId && item.UserId == userId, cancellationToken);
        return exam is null ? null : ToResponse(exam);
    }

    public async Task<ApplicationResult<ExamResponse>> CreateExamAsync(Guid userId, ExamRequest request, CancellationToken cancellationToken)
    {
        var validation = await ValidateRequestAsync(userId, request, cancellationToken);
        if (validation is not null) return ApplicationResult<ExamResponse>.Invalid(validation);
        var exam = new Exam
        {
            UserId = userId,
            CourseId = request.CourseId,
            Title = request.Title.Trim(),
            Description = Normalize(request.Description),
            ScheduledAtUtc = request.ScheduledAtUtc.UtcDateTime,
            DurationMinutes = request.DurationMinutes,
            Location = Normalize(request.Location),
            CreatedAtUtc = clock.GetUtcNow().UtcDateTime
        };
        db.Exams.Add(exam);
        await db.SaveChangesAsync(cancellationToken);
        return ApplicationResult<ExamResponse>.Success(ToResponse(exam));
    }

    public async Task<ApplicationResult<ExamResponse>> UpdateExamAsync(Guid userId, Guid examId, ExamRequest request, CancellationToken cancellationToken)
    {
        var exam = await db.Exams.SingleOrDefaultAsync(item => item.Id == examId && item.UserId == userId, cancellationToken);
        if (exam is null) return ApplicationResult<ExamResponse>.Missing();
        var validation = await ValidateRequestAsync(userId, request, cancellationToken);
        if (validation is not null) return ApplicationResult<ExamResponse>.Invalid(validation);
        exam.CourseId = request.CourseId;
        exam.Title = request.Title.Trim();
        exam.Description = Normalize(request.Description);
        exam.ScheduledAtUtc = request.ScheduledAtUtc.UtcDateTime;
        exam.DurationMinutes = request.DurationMinutes;
        exam.Location = Normalize(request.Location);
        await db.SaveChangesAsync(cancellationToken);
        return ApplicationResult<ExamResponse>.Success(ToResponse(exam));
    }

    public async Task<bool> DeleteExamAsync(Guid userId, Guid examId, CancellationToken cancellationToken)
    {
        var exam = await db.Exams.SingleOrDefaultAsync(item => item.Id == examId && item.UserId == userId, cancellationToken);
        if (exam is null) return false;
        db.Exams.Remove(exam);
        await db.SaveChangesAsync(cancellationToken);
        return true;
    }

    private async Task<string?> ValidateRequestAsync(Guid userId, ExamRequest request, CancellationToken cancellationToken)
    {
        if (request.ScheduledAtUtc == DateTimeOffset.MinValue || request.ScheduledAtUtc.Offset != TimeSpan.Zero)
            return "ScheduledAtUtc must be a valid UTC date and time (Z).";
        if (request.CourseId is { } courseId &&
            !await db.Courses.AnyAsync(course => course.Id == courseId && course.UserId == userId, cancellationToken))
            return "The selected course does not belong to your account.";
        return null;
    }

    private static string? Normalize(string? value) => string.IsNullOrWhiteSpace(value) ? null : value.Trim();
    private static ExamResponse ToResponse(Exam exam) => new(
        exam.Id, exam.CourseId, exam.Title, exam.Description,
        new DateTimeOffset(DateTime.SpecifyKind(exam.ScheduledAtUtc, DateTimeKind.Utc)),
        exam.DurationMinutes, exam.Location,
        new DateTimeOffset(DateTime.SpecifyKind(exam.CreatedAtUtc, DateTimeKind.Utc)));
}
