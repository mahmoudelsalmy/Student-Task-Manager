using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TaskMate.Application.DTOs;
using TaskMate.Application.Interfaces;

namespace TaskMate.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/exams")]
public sealed class ExamsController(IExamService exams) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<ExamResponse>>> GetExams(CancellationToken cancellationToken)
    {
        if (CurrentUserId() is not { } userId) return Unauthorized();
        return Ok(await exams.GetExamsAsync(userId, cancellationToken));
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<ExamResponse>> GetExam(Guid id, CancellationToken cancellationToken)
    {
        if (CurrentUserId() is not { } userId) return Unauthorized();
        var exam = await exams.GetExamAsync(userId, id, cancellationToken);
        return exam is null ? NotFound() : Ok(exam);
    }

    [HttpPost]
    public async Task<ActionResult<ExamResponse>> CreateExam(ExamRequest request, CancellationToken cancellationToken)
    {
        if (CurrentUserId() is not { } userId) return Unauthorized();
        var result = await exams.CreateExamAsync(userId, request, cancellationToken);
        if (result.Error is not null) return Invalid(result.Error);
        var exam = result.Value!;
        return CreatedAtAction(nameof(GetExam), new { id = exam.Id }, exam);
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<ExamResponse>> UpdateExam(Guid id, ExamRequest request, CancellationToken cancellationToken)
    {
        if (CurrentUserId() is not { } userId) return Unauthorized();
        var result = await exams.UpdateExamAsync(userId, id, request, cancellationToken);
        if (result.NotFound) return NotFound();
        if (result.Error is not null) return Invalid(result.Error);
        return Ok(result.Value);
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> DeleteExam(Guid id, CancellationToken cancellationToken)
    {
        if (CurrentUserId() is not { } userId) return Unauthorized();
        return await exams.DeleteExamAsync(userId, id, cancellationToken) ? NoContent() : NotFound();
    }

    private Guid? CurrentUserId() => Guid.TryParse(User.FindFirst("sub")?.Value, out var id) ? id : null;
    private BadRequestObjectResult Invalid(string detail) => BadRequest(new ProblemDetails
    {
        Title = "Invalid exam.", Detail = detail, Status = StatusCodes.Status400BadRequest
    });
}
