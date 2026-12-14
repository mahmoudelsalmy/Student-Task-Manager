using Microsoft.EntityFrameworkCore;
using TaskMate.Infrastructure.Data;
using TaskMate.Core.Entities;
using TaskMate.Application.Interfaces;

namespace TaskMate.Infrastructure.Repositories;

public sealed class UserRepository(TaskMateDbContext dbContext) : IUserRepository
{
    public Task<User?> FindByNormalizedEmailAsync(string normalizedEmail, CancellationToken cancellationToken) =>
        dbContext.Users.SingleOrDefaultAsync(user => user.NormalizedEmail == normalizedEmail, cancellationToken);

    public async Task<bool> TryAddAsync(User user, CancellationToken cancellationToken)
    {
        dbContext.Users.Add(user);
        try
        {
            await dbContext.SaveChangesAsync(cancellationToken);
            return true;
        }
        catch (DbUpdateException)
        {
            dbContext.Entry(user).State = EntityState.Detached;
            if (await FindByNormalizedEmailAsync(user.NormalizedEmail, cancellationToken) is not null)
            {
                return false;
            }
            throw;
        }
    }
}
