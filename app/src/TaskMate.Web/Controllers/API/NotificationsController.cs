using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TaskMate.Application.DTOs;
using TaskMate.Infrastructure.Data;
using TaskMate.Core.Entities;

namespace TaskMate.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/notifications")]
public sealed class NotificationsController(TaskMateDbContext db, TimeProvider clock) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<NotificationInboxResponse>> GetNotifications(
        [FromQuery] bool unreadOnly = false,
        [FromQuery] int limit = 50,
        CancellationToken cancellationToken = default)
    {
        var userId = CurrentUserId();
        if (userId is null) return Unauthorized();
        if (limit is < 1 or > 100) return BadRequest(new ProblemDetails
        {
            Title = "Invalid notification query.",
            Detail = "Limit must be between 1 and 100.",
            Status = StatusCodes.Status400BadRequest
        });

        var owned = db.Notifications.AsNoTracking().Where(item => item.UserId == userId.Value);
        var unreadCount = await owned.CountAsync(item => item.ReadAtUtc == null, cancellationToken);
        var query = unreadOnly ? owned.Where(item => item.ReadAtUtc == null) : owned;
        var items = await query.OrderByDescending(item => item.CreatedAtUtc)
            .ThenByDescending(item => item.Id)
            .Take(limit)
            .ToListAsync(cancellationToken);

        return Ok(new NotificationInboxResponse(items.Select(ToResponse).ToArray(), unreadCount));
    }

    [HttpGet("preferences")]
    public async Task<ActionResult<NotificationPreferencesResponse>> GetPreferences(
        CancellationToken cancellationToken)
    {
        var userId = CurrentUserId();
        if (userId is null) return Unauthorized();

        var preference = await db.NotificationPreferences.AsNoTracking()
            .SingleOrDefaultAsync(item => item.UserId == userId.Value, cancellationToken);
        return Ok(preference is null
            ? new NotificationPreferencesResponse(true, true)
            : new NotificationPreferencesResponse(
                preference.TaskRemindersEnabled, preference.ExamRemindersEnabled));
    }

    [HttpPut("preferences")]
    public async Task<ActionResult<NotificationPreferencesResponse>> UpdatePreferences(
        UpdateNotificationPreferencesRequest request,
        CancellationToken cancellationToken)
    {
        var userId = CurrentUserId();
        if (userId is null) return Unauthorized();

        var preference = await db.NotificationPreferences
            .SingleOrDefaultAsync(item => item.UserId == userId.Value, cancellationToken);
        if (preference is null)
        {
            preference = new NotificationPreference { UserId = userId.Value };
            db.NotificationPreferences.Add(preference);
        }

        preference.TaskRemindersEnabled = request.TaskRemindersEnabled;
        preference.ExamRemindersEnabled = request.ExamRemindersEnabled;
        preference.UpdatedAtUtc = clock.GetUtcNow().UtcDateTime;
        await db.SaveChangesAsync(cancellationToken);

        return Ok(new NotificationPreferencesResponse(
            preference.TaskRemindersEnabled, preference.ExamRemindersEnabled));
    }

    [HttpPost("{id:guid}/read")]
    public async Task<IActionResult> MarkRead(Guid id, CancellationToken cancellationToken)
    {
        var userId = CurrentUserId();
        if (userId is null) return Unauthorized();

        var notification = await db.Notifications.SingleOrDefaultAsync(
            item => item.Id == id && item.UserId == userId.Value, cancellationToken);
        if (notification is null) return NotFound();

        notification.ReadAtUtc ??= clock.GetUtcNow().UtcDateTime;
        await db.SaveChangesAsync(cancellationToken);
        return NoContent();
    }

    [HttpPost("read-all")]
    public async Task<IActionResult> MarkAllRead(CancellationToken cancellationToken)
    {
        var userId = CurrentUserId();
        if (userId is null) return Unauthorized();

        var now = clock.GetUtcNow().UtcDateTime;
        await db.Notifications
            .Where(item => item.UserId == userId.Value && item.ReadAtUtc == null)
            .ExecuteUpdateAsync(update => update.SetProperty(item => item.ReadAtUtc, now), cancellationToken);
        return NoContent();
    }

    private Guid? CurrentUserId() =>
        Guid.TryParse(User.FindFirst("sub")?.Value, out var id) ? id : null;

    private static NotificationResponse ToResponse(Notification item) => new(
        item.Id,
        item.Title,
        item.Message,
        item.LinkUrl,
        new DateTimeOffset(DateTime.SpecifyKind(item.CreatedAtUtc, DateTimeKind.Utc)),
        item.ReadAtUtc is null
            ? null
            : new DateTimeOffset(DateTime.SpecifyKind(item.ReadAtUtc.Value, DateTimeKind.Utc)));
}
