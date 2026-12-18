using Microsoft.EntityFrameworkCore;
using TaskMate.Application.DTOs;
using TaskMate.Application.Interfaces;
using TaskMate.Core.Entities;
using TaskMate.Infrastructure.Data;

namespace TaskMate.Infrastructure.Services;

public sealed class CourseService(TaskMateDbContext db, TimeProvider clock) : ICourseService
{
    public async Task<IReadOnlyList<CourseResponse>> GetCoursesAsync(Guid userId, CancellationToken cancellationToken)
    {
        var courses = await db.Courses.AsNoTracking().Where(course => course.UserId == userId)
            .OrderBy(course => course.Name).ToListAsync(cancellationToken);
        return courses.Select(ToResponse).ToArray();
    }

    public async Task<CourseResponse?> GetCourseAsync(Guid userId, Guid courseId, CancellationToken cancellationToken)
    {
        var course = await db.Courses.AsNoTracking()
            .SingleOrDefaultAsync(item => item.Id == courseId && item.UserId == userId, cancellationToken);
        return course is null ? null : ToResponse(course);
    }

    public async Task<CourseResponse> CreateCourseAsync(Guid userId, CreateCourseRequest request, CancellationToken cancellationToken)
    {
        var course = new Course
        {
            UserId = userId,
            Name = request.Name.Trim(),
            Code = Normalize(request.Code),
            Instructor = Normalize(request.Instructor),
            Semester = Normalize(request.Semester),
            Color = request.Color,
            CreatedAtUtc = clock.GetUtcNow().UtcDateTime
        };
        db.Courses.Add(course);
        await db.SaveChangesAsync(cancellationToken);
        return ToResponse(course);
    }

    public async Task<CourseResponse?> UpdateCourseAsync(Guid userId, Guid courseId, UpdateCourseRequest request, CancellationToken cancellationToken)
    {
        var course = await db.Courses.SingleOrDefaultAsync(
            item => item.Id == courseId && item.UserId == userId, cancellationToken);
        if (course is null) return null;
        course.Name = request.Name.Trim();
        course.Code = Normalize(request.Code);
        course.Instructor = Normalize(request.Instructor);
        course.Semester = Normalize(request.Semester);
        course.Color = request.Color;
        await db.SaveChangesAsync(cancellationToken);
        return ToResponse(course);
    }

    public async Task<bool> DeleteCourseAsync(Guid userId, Guid courseId, CancellationToken cancellationToken)
    {
        var course = await db.Courses.SingleOrDefaultAsync(
            item => item.Id == courseId && item.UserId == userId, cancellationToken);
        if (course is null) return false;
        db.Courses.Remove(course);
        await db.SaveChangesAsync(cancellationToken);
        return true;
    }

    private static string? Normalize(string? value) => string.IsNullOrWhiteSpace(value) ? null : value.Trim();
    private static CourseResponse ToResponse(Course course) =>
        new(course.Id, course.Name, course.Code, course.Instructor, course.Semester, course.Color, course.CreatedAtUtc);
}
