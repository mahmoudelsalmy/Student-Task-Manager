namespace TaskMate.Core.Entities;

public sealed class NotificationPreference
{
    public Guid UserId { get; set; }
    public bool TaskRemindersEnabled { get; set; } = true;
    public bool ExamRemindersEnabled { get; set; } = true;
    public DateTime UpdatedAtUtc { get; set; }
}
