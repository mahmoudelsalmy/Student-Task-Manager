using TaskMate.Application.DTOs;

namespace TaskMate.Application.Interfaces;

public interface INotificationService
{
    Task<NotificationInboxResponse> GetInboxAsync(Guid userId, bool unreadOnly, int limit, CancellationToken cancellationToken);
    Task<NotificationPreferencesResponse> GetPreferencesAsync(Guid userId, CancellationToken cancellationToken);
    Task<NotificationPreferencesResponse> UpdatePreferencesAsync(Guid userId, UpdateNotificationPreferencesRequest request, CancellationToken cancellationToken);
    Task<bool> MarkReadAsync(Guid userId, Guid notificationId, CancellationToken cancellationToken);
    Task MarkAllReadAsync(Guid userId, CancellationToken cancellationToken);
}
