using TaskMate.Application.DTOs;

namespace TaskMate.Application.Interfaces;

public interface IExamService
{
    Task<IReadOnlyList<ExamResponse>> GetExamsAsync(Guid userId, CancellationToken cancellationToken);
    Task<ExamResponse?> GetExamAsync(Guid userId, Guid examId, CancellationToken cancellationToken);
    Task<ApplicationResult<ExamResponse>> CreateExamAsync(Guid userId, ExamRequest request, CancellationToken cancellationToken);
    Task<ApplicationResult<ExamResponse>> UpdateExamAsync(Guid userId, Guid examId, ExamRequest request, CancellationToken cancellationToken);
    Task<bool> DeleteExamAsync(Guid userId, Guid examId, CancellationToken cancellationToken);
}
