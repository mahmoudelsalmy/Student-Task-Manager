using TaskMate.Application.DTOs;

namespace TaskMate.Application.Interfaces;

public interface IStudyGoalService
{
    Task<IReadOnlyList<StudyGoalResponse>> GetGoalsAsync(Guid userId, CancellationToken cancellationToken);
    Task<ApplicationResult<StudyGoalResponse>> CreateGoalAsync(Guid userId, StudyGoalRequest request, CancellationToken cancellationToken);
    Task<ApplicationResult<StudyGoalResponse>> UpdateGoalAsync(Guid userId, Guid goalId, StudyGoalRequest request, CancellationToken cancellationToken);
    Task<bool> DeleteGoalAsync(Guid userId, Guid goalId, CancellationToken cancellationToken);
}
