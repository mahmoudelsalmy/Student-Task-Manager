namespace TaskMate.Api.Services;

public interface IReminderProcessor
{
    Task ProcessAsync(CancellationToken cancellationToken);
}
