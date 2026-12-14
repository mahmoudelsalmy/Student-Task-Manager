namespace TaskMate.Application.DTOs;

public sealed record ApplicationResult<T>(T? Value, string? Error = null, bool NotFound = false)
{
    public static ApplicationResult<T> Success(T value) => new(value);
    public static ApplicationResult<T> Missing() => new(default, NotFound: true);
    public static ApplicationResult<T> Invalid(string error) => new(default, error);
}
