using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TaskMate.Application.DTOs;
using TaskMate.Application.Interfaces;

namespace TaskMate.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/study/plan")]
public sealed class StudyPlanController(IStudyPlanService studyPlan) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<StudyPlanBlockResponse>>> GetBlocks(
        [FromQuery] DateTimeOffset fromUtc,
        [FromQuery] DateTimeOffset throughUtc,
        CancellationToken cancellationToken)
    {
        if (CurrentUserId() is not { } userId) return Unauthorized();
        if (fromUtc.Offset != TimeSpan.Zero || throughUtc.Offset != TimeSpan.Zero ||
            throughUtc <= fromUtc || throughUtc - fromUtc > TimeSpan.FromDays(8))
            return BadRequest(new ProblemDetails { Title = "Invalid planning range.", Detail = "Use UTC timestamps for a range up to eight days.", Status = 400 });
        return Ok(await studyPlan.GetBlocksAsync(userId, fromUtc, throughUtc, cancellationToken));
    }

    [HttpPost]
    public async Task<ActionResult<StudyPlanBlockResponse>> CreateBlock(StudyPlanBlockRequest request, CancellationToken cancellationToken)
    {
        if (CurrentUserId() is not { } userId) return Unauthorized();
        var result = await studyPlan.CreateBlockAsync(userId, request, cancellationToken);
        if (result.Error is not null) return Invalid(result.Error);
        return CreatedAtAction(nameof(GetBlocks), new { fromUtc = request.StartsAtUtc, throughUtc = request.StartsAtUtc.AddDays(1) }, result.Value);
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<StudyPlanBlockResponse>> UpdateBlock(Guid id, StudyPlanBlockRequest request, CancellationToken cancellationToken)
    {
        if (CurrentUserId() is not { } userId) return Unauthorized();
        var result = await studyPlan.UpdateBlockAsync(userId, id, request, cancellationToken);
        if (result.NotFound) return NotFound();
        if (result.Error is not null) return Invalid(result.Error);
        return Ok(result.Value);
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> DeleteBlock(Guid id, CancellationToken cancellationToken)
    {
        if (CurrentUserId() is not { } userId) return Unauthorized();
        return await studyPlan.DeleteBlockAsync(userId, id, cancellationToken) ? NoContent() : NotFound();
    }

    private Guid? CurrentUserId() => Guid.TryParse(User.FindFirst("sub")?.Value, out var id) ? id : null;
    private BadRequestObjectResult Invalid(string detail) => BadRequest(new ProblemDetails
    {
        Title = "Invalid study block.", Detail = detail, Status = StatusCodes.Status400BadRequest
    });
}
