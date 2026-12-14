using TaskMate.Application.DTOs;
using TaskMate.Core.Entities;
using TaskMate.Application.Interfaces;

namespace TaskMate.Application.Services;

public sealed class AuthService(
    IUserRepository users,
    IPasswordHasher passwordHasher,
    ITokenService tokenService,
    TimeProvider timeProvider) : IAuthService
{
    private const string DummyHash = "v1.600000.AAAAAAAAAAAAAAAAAAAAAA==.AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";

    public async Task<AuthResponse?> RegisterAsync(RegisterRequest request, CancellationToken cancellationToken)
    {
        var normalizedEmail = NormalizeEmail(request.Email);
        if (await users.FindByNormalizedEmailAsync(normalizedEmail, cancellationToken) is not null)
        {
            return null;
        }

        var user = new User
        {
            Name = request.Name.Trim(),
            Email = request.Email.Trim(),
            NormalizedEmail = normalizedEmail,
            PasswordHash = passwordHasher.Hash(request.Password),
            CreatedAtUtc = timeProvider.GetUtcNow().UtcDateTime
        };

        if (!await users.TryAddAsync(user, cancellationToken))
        {
            return null;
        }

        return CreateResponse(user);
    }

    public async Task<LoginResult> LoginAsync(LoginRequest request, CancellationToken cancellationToken)
    {
        var user = await users.FindByNormalizedEmailAsync(NormalizeEmail(request.Email), cancellationToken);
        if (user is null)
        {
            // Keep password-hash work similar for unknown emails while returning
            // a clearer message to the user-facing application.
            _ = passwordHasher.Verify(request.Password, DummyHash);
            return new LoginResult(null, LoginFailureReason.AccountNotFound);
        }

        if (!passwordHasher.Verify(request.Password, user.PasswordHash))
        {
            return new LoginResult(null, LoginFailureReason.IncorrectPassword);
        }

        return new LoginResult(CreateResponse(user), null);
    }

    private AuthResponse CreateResponse(User user)
    {
        var (token, expiresAtUtc) = tokenService.CreateAccessToken(user);
        return new AuthResponse(token, "Bearer", expiresAtUtc, new UserSummary(user.Id, user.Name, user.Email));
    }

    private static string NormalizeEmail(string email) => email.Trim().ToUpperInvariant();
}
