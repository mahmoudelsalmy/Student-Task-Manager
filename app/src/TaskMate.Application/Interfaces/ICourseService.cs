using TaskMate.Application.DTOs;

namespace TaskMate.Application.Interfaces;

public interface ICourseService
{
    Task<IReadOnlyList<CourseResponse>> GetCoursesAsync(Guid userId, CancellationToken cancellationToken);
    Task<CourseResponse?> GetCourseAsync(Guid userId, Guid courseId, CancellationToken cancellationToken);
    Task<CourseResponse> CreateCourseAsync(Guid userId, CreateCourseRequest request, CancellationToken cancellationToken);
    Task<CourseResponse?> UpdateCourseAsync(Guid userId, Guid courseId, UpdateCourseRequest request, CancellationToken cancellationToken);
    Task<bool> DeleteCourseAsync(Guid userId, Guid courseId, CancellationToken cancellationToken);
}
