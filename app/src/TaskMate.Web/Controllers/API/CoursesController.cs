using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TaskMate.Application.DTOs;
using TaskMate.Application.Interfaces;

namespace TaskMate.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/courses")]
public sealed class CoursesController(ICourseService courses) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<CourseResponse>>> GetCourses(CancellationToken cancellationToken)
    {
        if (CurrentUserId() is not { } userId) return Unauthorized();
        return Ok(await courses.GetCoursesAsync(userId, cancellationToken));
    }

    [HttpGet("{courseId:guid}")]
    public async Task<ActionResult<CourseResponse>> GetCourse(Guid courseId, CancellationToken cancellationToken)
    {
        if (CurrentUserId() is not { } userId) return Unauthorized();
        var course = await courses.GetCourseAsync(userId, courseId, cancellationToken);
        return course is null ? NotFound() : Ok(course);
    }

    [HttpPost]
    public async Task<ActionResult<CourseResponse>> CreateCourse(CreateCourseRequest request, CancellationToken cancellationToken)
    {
        if (CurrentUserId() is not { } userId) return Unauthorized();
        var course = await courses.CreateCourseAsync(userId, request, cancellationToken);
        return CreatedAtAction(nameof(GetCourse), new { courseId = course.Id }, course);
    }

    [HttpPut("{courseId:guid}")]
    public async Task<ActionResult<CourseResponse>> UpdateCourse(Guid courseId, UpdateCourseRequest request, CancellationToken cancellationToken)
    {
        if (CurrentUserId() is not { } userId) return Unauthorized();
        var course = await courses.UpdateCourseAsync(userId, courseId, request, cancellationToken);
        return course is null ? NotFound() : Ok(course);
    }

    [HttpDelete("{courseId:guid}")]
    public async Task<IActionResult> DeleteCourse(Guid courseId, CancellationToken cancellationToken)
    {
        if (CurrentUserId() is not { } userId) return Unauthorized();
        return await courses.DeleteCourseAsync(userId, courseId, cancellationToken) ? NoContent() : NotFound();
    }

    private Guid? CurrentUserId() => Guid.TryParse(User.FindFirst("sub")?.Value, out var id) ? id : null;
}
