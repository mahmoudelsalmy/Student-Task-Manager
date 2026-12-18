using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TaskMate.Application.DTOs;
using TaskMate.Application.Interfaces;

namespace TaskMate.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/study/goals")]
public sealed class StudyGoalsController(IStudyGoalService goals) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<StudyGoalResponse>>> GetGoals(CancellationToken cancellationToken)
    {
        if (CurrentUserId() is not { } userId) return Unauthorized();
        return Ok(await goals.GetGoalsAsync(userId, cancellationToken));
    }

    [HttpPost]
    public async Task<ActionResult<StudyGoalResponse>> CreateGoal(StudyGoalRequest request, CancellationToken cancellationToken)
    {
        if (CurrentUserId() is not { } userId) return Unauthorized();
        var result = await goals.CreateGoalAsync(userId, request, cancellationToken);
        if (result.Error is not null) return Invalid(result.Error);
        return CreatedAtAction(nameof(GetGoals), null, result.Value);
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<StudyGoalResponse>> UpdateGoal(Guid id, StudyGoalRequest request, CancellationToken cancellationToken)
    {
        if (CurrentUserId() is not { } userId) return Unauthorized();
        var result = await goals.UpdateGoalAsync(userId, id, request, cancellationToken);
        if (result.NotFound) return NotFound();
        if (result.Error is not null) return Invalid(result.Error);
        return Ok(result.Value);
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> DeleteGoal(Guid id, CancellationToken cancellationToken)
    {
        if (CurrentUserId() is not { } userId) return Unauthorized();
        return await goals.DeleteGoalAsync(userId, id, cancellationToken) ? NoContent() : NotFound();
    }

    private Guid? CurrentUserId() => Guid.TryParse(User.FindFirst("sub")?.Value, out var id) ? id : null;
    private BadRequestObjectResult Invalid(string detail) => BadRequest(new ProblemDetails
    {
        Title = "Invalid study goal.", Detail = detail, Status = StatusCodes.Status400BadRequest
    });
}
