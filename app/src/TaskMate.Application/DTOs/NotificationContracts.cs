namespace TaskMate.Application.DTOs;

public sealed record UpdateNotificationPreferencesRequest(
    bool TaskRemindersEnabled,
    bool ExamRemindersEnabled);

public sealed record NotificationPreferencesResponse(
    bool TaskRemindersEnabled,
    bool ExamRemindersEnabled);

public sealed record NotificationResponse(
    Guid Id,
    string Title,
    string Message,
    string LinkUrl,
    DateTimeOffset CreatedAtUtc,
    DateTimeOffset? ReadAtUtc);

public sealed record NotificationInboxResponse(
    IReadOnlyList<NotificationResponse> Items,
    int UnreadCount);
