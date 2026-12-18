using System.Security.Claims;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Antiforgery;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using TaskMate.Application.DTOs;
using TaskMate.Application.Interfaces;

namespace TaskMate.Web.Controllers;

public sealed class AccountController(IAuthService authService, IAntiforgery antiforgery) : Controller
{
    [AllowAnonymous]
    [HttpGet]
    public IActionResult Login(string? returnUrl)
    {
        ViewData["ReturnUrl"] = SafeReturnUrl(returnUrl);
        return View();
    }

    [AllowAnonymous]
    [HttpPost]
    [EnableRateLimiting("auth")]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Login(
        [FromForm] LoginRequest request,
        [FromForm] string? returnUrl,
        CancellationToken cancellationToken)
    {
        if (!ModelState.IsValid)
        {
            return ValidationProblem(ModelState);
        }

        var result = await authService.LoginAsync(request, cancellationToken);
        if (result.Response is null)
        {
            return Unauthorized(new ProblemDetails
            {
                Title = "Email or password is incorrect. Please try again.",
                Status = StatusCodes.Status401Unauthorized
            });
        }

        return await CompleteSignInAsync(result.Response, returnUrl);
    }

    [AllowAnonymous]
    [HttpGet]
    public IActionResult Register(string? returnUrl)
    {
        ViewData["ReturnUrl"] = SafeReturnUrl(returnUrl);
        return View();
    }

    [AllowAnonymous]
    [HttpPost]
    [EnableRateLimiting("auth")]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Register(
        [FromForm] RegisterRequest request,
        [FromForm] string? returnUrl,
        CancellationToken cancellationToken)
    {
        if (!ModelState.IsValid)
        {
            return ValidationProblem(ModelState);
        }

        var result = await authService.RegisterAsync(request, cancellationToken);
        if (result is null)
        {
            return Conflict(new ProblemDetails
            {
                Title = "An account already exists for this email address.",
                Status = StatusCodes.Status409Conflict
            });
        }

        return await CompleteSignInAsync(result, returnUrl);
    }

    [Authorize(AuthenticationSchemes = MvcAuthDefaults.CookieScheme)]
    [HttpGet]
    public IActionResult AccessToken()
    {
        var accessToken = User.FindFirstValue(MvcAuthDefaults.AccessTokenClaim);
        if (string.IsNullOrWhiteSpace(accessToken))
        {
            return Unauthorized();
        }

        Response.Headers.CacheControl = "no-store";
        Response.Headers.Pragma = "no-cache";
        return Ok(new { accessToken });
    }

    [Authorize(AuthenticationSchemes = MvcAuthDefaults.CookieScheme)]
    [HttpGet]
    public IActionResult LogoutToken()
    {
        Response.Headers.CacheControl = "no-store";
        Response.Headers.Pragma = "no-cache";
        var tokens = antiforgery.GetAndStoreTokens(HttpContext);
        return Ok(new { requestToken = tokens.RequestToken });
    }

    [Authorize(AuthenticationSchemes = MvcAuthDefaults.CookieScheme)]
    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Logout()
    {
        await HttpContext.SignOutAsync(MvcAuthDefaults.CookieScheme);
        return Ok(new { signedOut = true });
    }

    private async Task<IActionResult> CompleteSignInAsync(AuthResponse response, string? returnUrl)
    {
        var claims = new List<Claim>
        {
            new("sub", response.User.Id.ToString()),
            new("name", response.User.Name),
            new("email", response.User.Email),
            new(MvcAuthDefaults.AccessTokenClaim, response.AccessToken)
        };
        var identity = new ClaimsIdentity(
            claims,
            MvcAuthDefaults.CookieScheme,
            "name",
            "role");
        var principal = new ClaimsPrincipal(identity);

        var expiresAtUtc = new DateTimeOffset(
            DateTime.SpecifyKind(response.ExpiresAtUtc, DateTimeKind.Utc));
        await HttpContext.SignInAsync(
            MvcAuthDefaults.CookieScheme,
            principal,
            new AuthenticationProperties
            {
                IsPersistent = false,
                ExpiresUtc = expiresAtUtc,
                AllowRefresh = false
            });

        Response.Headers.CacheControl = "no-store";
        Response.Headers.Pragma = "no-cache";
        return Ok(new
        {
            response.AccessToken,
            response.TokenType,
            response.ExpiresAtUtc,
            response.User,
            returnUrl = SafeReturnUrl(returnUrl)
        });
    }

    private string SafeReturnUrl(string? returnUrl) =>
        Url.IsLocalUrl(returnUrl) ? returnUrl! : Url.Action("Index", "Home")!;
}
