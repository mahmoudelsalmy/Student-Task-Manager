using TaskMate.Application.DTOs;

namespace TaskMate.Application.Interfaces;

public interface IStudyPlanService
{
    Task<IReadOnlyList<StudyPlanBlockResponse>> GetBlocksAsync(Guid userId, DateTimeOffset fromUtc, DateTimeOffset throughUtc, CancellationToken cancellationToken);
    Task<ApplicationResult<StudyPlanBlockResponse>> CreateBlockAsync(Guid userId, StudyPlanBlockRequest request, CancellationToken cancellationToken);
    Task<ApplicationResult<StudyPlanBlockResponse>> UpdateBlockAsync(Guid userId, Guid blockId, StudyPlanBlockRequest request, CancellationToken cancellationToken);
    Task<bool> DeleteBlockAsync(Guid userId, Guid blockId, CancellationToken cancellationToken);
}
