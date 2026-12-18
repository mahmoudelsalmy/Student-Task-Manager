using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TaskMate.Application.DTOs;
using TaskMate.Application.Interfaces;

namespace TaskMate.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/notifications")]
public sealed class NotificationsController(INotificationService notifications) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<NotificationInboxResponse>> GetNotifications(
        [FromQuery] bool unreadOnly = false,
        [FromQuery] int limit = 50,
        CancellationToken cancellationToken = default)
    {
        if (CurrentUserId() is not { } userId) return Unauthorized();
        if (limit is < 1 or > 100) return BadRequest(new ProblemDetails
        {
            Title = "Invalid notification query.",
            Detail = "Limit must be between 1 and 100.",
            Status = StatusCodes.Status400BadRequest
        });
        return Ok(await notifications.GetInboxAsync(userId, unreadOnly, limit, cancellationToken));
    }

    [HttpGet("preferences")]
    public async Task<ActionResult<NotificationPreferencesResponse>> GetPreferences(CancellationToken cancellationToken)
    {
        if (CurrentUserId() is not { } userId) return Unauthorized();
        return Ok(await notifications.GetPreferencesAsync(userId, cancellationToken));
    }

    [HttpPut("preferences")]
    public async Task<ActionResult<NotificationPreferencesResponse>> UpdatePreferences(
        UpdateNotificationPreferencesRequest request, CancellationToken cancellationToken)
    {
        if (CurrentUserId() is not { } userId) return Unauthorized();
        return Ok(await notifications.UpdatePreferencesAsync(userId, request, cancellationToken));
    }

    [HttpPost("{id:guid}/read")]
    public async Task<IActionResult> MarkRead(Guid id, CancellationToken cancellationToken)
    {
        if (CurrentUserId() is not { } userId) return Unauthorized();
        return await notifications.MarkReadAsync(userId, id, cancellationToken) ? NoContent() : NotFound();
    }

    [HttpPost("read-all")]
    public async Task<IActionResult> MarkAllRead(CancellationToken cancellationToken)
    {
        if (CurrentUserId() is not { } userId) return Unauthorized();
        await notifications.MarkAllReadAsync(userId, cancellationToken);
        return NoContent();
    }

    private Guid? CurrentUserId() => Guid.TryParse(User.FindFirst("sub")?.Value, out var id) ? id : null;
}
