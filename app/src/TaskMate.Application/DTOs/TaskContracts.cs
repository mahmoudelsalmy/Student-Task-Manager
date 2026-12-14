using System.ComponentModel.DataAnnotations;
using TaskMate.Core.Entities;
using TaskMate.Core.Enums;

namespace TaskMate.Application.DTOs;

public sealed record CreateTaskRequest(
    [param: Required, StringLength(120, MinimumLength = 1), RegularExpression(@".*\S.*")] string Title,
    [param: StringLength(5000)] string? Description = null,
    DateOnly? DueDate = null,
    [param: EnumDataType(typeof(TaskPriority))] TaskPriority Priority = TaskPriority.Medium,
    [param: EnumDataType(typeof(TaskState))] TaskState Status = TaskState.ToDo,
    [param: EnumDataType(typeof(TaskCategory))] TaskCategory Category = TaskCategory.Assignment,
    Guid? CourseId = null);

public sealed record UpdateTaskRequest(
    [param: Required, StringLength(120, MinimumLength = 1), RegularExpression(@".*\S.*")] string Title,
    [param: StringLength(5000)] string? Description,
    DateOnly? DueDate,
    [param: EnumDataType(typeof(TaskPriority))] TaskPriority Priority,
    [param: EnumDataType(typeof(TaskState))] TaskState Status,
    [param: EnumDataType(typeof(TaskCategory))] TaskCategory Category,
    Guid? CourseId = null);

public sealed record TaskQuery(
    TaskState? Status,
    TaskCategory? Category,
    TaskPriority? Priority,
    string? Search,
    DateOnly? DueFrom = null,
    DateOnly? DueThrough = null,
    bool ExcludeCompleted = false,
    int Page = 1,
    int PageSize = 20);

public sealed record TaskResponse(
    Guid Id,
    string Title,
    string? Description,
    DateOnly? DueDate,
    TaskPriority Priority,
    TaskState Status,
    TaskCategory Category,
    Guid? CourseId,
    DateTime CreatedAtUtc,
    DateTime UpdatedAtUtc);

public sealed record PagedResult<T>(
    IReadOnlyList<T> Items,
    int Page,
    int PageSize,
    int TotalCount,
    int TotalPages);

public sealed record DashboardResponse(
    DateOnly Today,
    int TotalTasks,
    int CompletedTasks,
    int UpcomingDeadlines,
    int OverdueTasks,
    double CompletionPercent);
