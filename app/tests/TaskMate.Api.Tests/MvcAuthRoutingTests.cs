using System.Net;
using System.Net.Http.Json;
using System.Text.RegularExpressions;
using System.Text.Json;
using Microsoft.AspNetCore.Mvc.Testing;
using Xunit;

namespace TaskMate.Api.Tests;

public sealed class MvcAuthRoutingTests : IClassFixture<TaskMateApiFactory>
{
    private readonly HttpClient _client;
    private readonly TaskMateApiFactory _factory;

    public MvcAuthRoutingTests(TaskMateApiFactory factory)
    {
        _factory = factory;
        _client = factory.CreateClient(new WebApplicationFactoryClientOptions
        {
            AllowAutoRedirect = false,
            HandleCookies = true
        });
    }

    [Theory]
    [InlineData("/Account/Login", "Good to see you.")]
    [InlineData("/Account/Register", "Let’s get you organized.")]
    public async Task AccountPages_RenderMvcAuthenticationForms(string path, string expectedHeading)
    {
        var response = await _client.GetAsync(path);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Contains("text/html", response.Content.Headers.ContentType?.MediaType);
        var html = await response.Content.ReadAsStringAsync();
        Assert.Contains(expectedHeading, html);
        Assert.Contains("data-auth-form", html);
        Assert.Contains("/mvc-auth.js", html);
        Assert.Contains("__RequestVerificationToken", html);
    }

    [Theory]
    [InlineData("/Tasks")]
    [InlineData("/Courses")]
    [InlineData("/Exams")]
    [InlineData("/Planning/Calendar")]
    [InlineData("/Planning/Board")]
    [InlineData("/Planning/Planner")]
    [InlineData("/StudyPage")]
    public async Task ProtectedMvcPages_RedirectToLoginOnTheServer(string path)
    {
        var response = await _client.GetAsync(path);

        Assert.Equal(HttpStatusCode.Redirect, response.StatusCode);
        var location = new Uri(_client.BaseAddress!, response.Headers.Location!);
        Assert.Equal("/Account/Login", location.AbsolutePath);
        Assert.Contains("returnUrl=", location.Query);
    }

    [Fact]
    public async Task CookieLogin_ProtectsMvcPages_WhileApiStillRequiresBearerToken()
    {
        var email = $"mvc-cookie-{Guid.NewGuid():N}@example.com";
        const string password = "Strong-password-123";

        using var apiClient = _factory.CreateClient();
        var register = await apiClient.PostAsJsonAsync("/api/auth/register", new
        {
            name = "MVC Cookie User",
            email,
            password
        });
        Assert.Equal(HttpStatusCode.OK, register.StatusCode);

        var loginPage = await _client.GetAsync("/Account/Login");
        var loginHtml = await loginPage.Content.ReadAsStringAsync();
        var antiforgeryToken = ExtractAntiforgeryToken(loginHtml);

        var loginRequest = new HttpRequestMessage(HttpMethod.Post, "/Account/Login")
        {
            Content = new FormUrlEncodedContent(new Dictionary<string, string>
            {
                ["email"] = email,
                ["password"] = password,
                ["returnUrl"] = "/Tasks",
                ["__RequestVerificationToken"] = antiforgeryToken
            })
        };
        loginRequest.Headers.Add("RequestVerificationToken", antiforgeryToken);
        var login = await _client.SendAsync(loginRequest);

        var loginBodyText = await login.Content.ReadAsStringAsync();
        Assert.True(login.StatusCode == HttpStatusCode.OK,
            $"MVC login failed with {(int)login.StatusCode}: {loginBodyText}");
        Assert.Contains(login.Headers.Contains("Set-Cookie") ? login.Headers.GetValues("Set-Cookie") : [], value =>
            value.Contains(".AspNetCore.TaskMate.MvcAuth", StringComparison.Ordinal));
        using var loginJson = JsonDocument.Parse(await login.Content.ReadAsStringAsync());
        var jwtAccessToken = loginJson.RootElement.GetProperty("accessToken").GetString();
        Assert.False(string.IsNullOrWhiteSpace(jwtAccessToken));
        Assert.Contains("no-store", login.Headers.CacheControl?.ToString());
        Assert.Equal("/Tasks", loginJson.RootElement.GetProperty("returnUrl").GetString());

        var protectedPage = await _client.GetAsync("/Tasks");
        Assert.Equal(HttpStatusCode.Redirect, protectedPage.StatusCode);
        Assert.Equal("/", protectedPage.Headers.Location?.OriginalString);

        // Compatibility routes resolve into the single original application UI.
        var protectedDashboard = await _client.GetAsync("/");
        Assert.Equal(HttpStatusCode.OK, protectedDashboard.StatusCode);
        var protectedHtml = await protectedDashboard.Content.ReadAsStringAsync();
        Assert.Contains("id=\"auth-view\"", protectedHtml);
        Assert.Contains("id=\"app-view\"", protectedHtml);

        // The root serves the original token-based frontend; MVC cookie state
        // remains isolated to the compatibility routes.
        var dashboard = await _client.GetAsync("/");
        Assert.Equal(HttpStatusCode.OK, dashboard.StatusCode);
        var dashboardHtml = await dashboard.Content.ReadAsStringAsync();
        Assert.Contains("id=\"auth-view\"", dashboardHtml);
        Assert.Contains("id=\"app-view\"", dashboardHtml);

        var restoredTokenResponse = await _client.GetAsync("/Account/AccessToken");
        Assert.Equal(HttpStatusCode.OK, restoredTokenResponse.StatusCode);
        using var restoredTokenJson = JsonDocument.Parse(await restoredTokenResponse.Content.ReadAsStringAsync());
        Assert.Equal(jwtAccessToken, restoredTokenJson.RootElement.GetProperty("accessToken").GetString());
        Assert.Contains("no-store", restoredTokenResponse.Headers.CacheControl?.ToString());
        // Request a fresh anti-forgery token after authentication so it is
        // bound to the signed-in identity and the current cookie pair.
        var logoutTokenResponse = await _client.GetAsync("/Account/LogoutToken");
        Assert.Equal(HttpStatusCode.OK, logoutTokenResponse.StatusCode);
        using var logoutTokenJson = JsonDocument.Parse(await logoutTokenResponse.Content.ReadAsStringAsync());
        var logoutAntiforgeryToken = logoutTokenJson.RootElement.GetProperty("requestToken").GetString();
        Assert.False(string.IsNullOrWhiteSpace(logoutAntiforgeryToken));

        // The auth cookie is intentionally not a valid API credential.
        var apiWithoutBearer = await _client.GetAsync("/api/tasks");
        Assert.Equal(HttpStatusCode.Unauthorized, apiWithoutBearer.StatusCode);

        var logoutRequest = new HttpRequestMessage(HttpMethod.Post, "/Account/Logout")
        {
            Content = new FormUrlEncodedContent(new Dictionary<string, string>
            {
                ["__RequestVerificationToken"] = logoutAntiforgeryToken
            })
        };
        logoutRequest.Headers.Add("RequestVerificationToken", logoutAntiforgeryToken);
        var logout = await _client.SendAsync(logoutRequest);
        var logoutBody = await logout.Content.ReadAsStringAsync();
        Assert.True(logout.StatusCode == HttpStatusCode.OK,
            $"MVC logout failed with {(int)logout.StatusCode}: {logoutBody}");

        var afterLogout = await _client.GetAsync("/Tasks");
        Assert.Equal(HttpStatusCode.Redirect, afterLogout.StatusCode);
    }

    [Fact]
    public async Task MvcRegister_CreatesCookieSessionAndKeepsApiJwtAuthentication()
    {
        var email = $"mvc-register-{Guid.NewGuid():N}@example.com";
        const string password = "Strong-password-123";

        var registerPage = await _client.GetAsync("/Account/Register");
        Assert.Equal(HttpStatusCode.OK, registerPage.StatusCode);
        var antiforgeryToken = ExtractAntiforgeryToken(await registerPage.Content.ReadAsStringAsync());

        var request = new HttpRequestMessage(HttpMethod.Post, "/Account/Register")
        {
            Content = new FormUrlEncodedContent(new Dictionary<string, string>
            {
                ["name"] = "MVC Registered User",
                ["email"] = email,
                ["password"] = password,
                ["returnUrl"] = "/Courses",
                ["__RequestVerificationToken"] = antiforgeryToken
            })
        };
        request.Headers.Add("RequestVerificationToken", antiforgeryToken);
        var register = await _client.SendAsync(request);

        var responseBody = await register.Content.ReadAsStringAsync();
        Assert.True(register.StatusCode == HttpStatusCode.OK,
            $"MVC registration failed with {(int)register.StatusCode}: {responseBody}");
        Assert.Contains(register.Headers.Contains("Set-Cookie") ? register.Headers.GetValues("Set-Cookie") : [], value =>
            value.Contains(".AspNetCore.TaskMate.MvcAuth", StringComparison.Ordinal));

        using var payload = JsonDocument.Parse(responseBody);
        var jwt = payload.RootElement.GetProperty("accessToken").GetString();
        Assert.False(string.IsNullOrWhiteSpace(jwt));
        Assert.Equal("/Courses", payload.RootElement.GetProperty("returnUrl").GetString());

        var protectedPage = await _client.GetAsync("/Courses");
        Assert.Equal(HttpStatusCode.Redirect, protectedPage.StatusCode);
        Assert.Equal("/", protectedPage.Headers.Location?.OriginalString);

        var accessToken = await _client.GetAsync("/Account/AccessToken");
        Assert.Equal(HttpStatusCode.OK, accessToken.StatusCode);
        using var tokenPayload = JsonDocument.Parse(await accessToken.Content.ReadAsStringAsync());
        Assert.Equal(jwt, tokenPayload.RootElement.GetProperty("accessToken").GetString());

        // The cookie authenticates MVC routes, but it must not authenticate API routes.
        var apiWithoutBearer = await _client.GetAsync("/api/tasks");
        Assert.Equal(HttpStatusCode.Unauthorized, apiWithoutBearer.StatusCode);
    }

    [Fact]
    public async Task Login_RejectsExternalReturnUrl()
    {
        var email = $"mvc-safe-return-{Guid.NewGuid():N}@example.com";
        const string password = "Strong-password-123";
        using var apiClient = _factory.CreateClient();
        var register = await apiClient.PostAsJsonAsync("/api/auth/register", new { name = "Safe Return User", email, password });
        Assert.Equal(HttpStatusCode.OK, register.StatusCode);

        var loginPage = await _client.GetAsync("/Account/Login?returnUrl=https://evil.example");
        var antiforgeryToken = ExtractAntiforgeryToken(await loginPage.Content.ReadAsStringAsync());
        var login = await _client.PostAsync("/Account/Login", new FormUrlEncodedContent(new Dictionary<string, string>
        {
            ["email"] = email,
            ["password"] = password,
            ["returnUrl"] = "https://evil.example",
            ["__RequestVerificationToken"] = antiforgeryToken
        }));
        Assert.Equal(HttpStatusCode.OK, login.StatusCode);
        using var payload = JsonDocument.Parse(await login.Content.ReadAsStringAsync());
        Assert.Equal("/", payload.RootElement.GetProperty("returnUrl").GetString());
    }

    [Fact]
    public async Task PublicMvcHomePage_DoesNotRequireLogin()
    {
        var response = await _client.GetAsync("/");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var html = await response.Content.ReadAsStringAsync();
        Assert.Contains("data-requires-auth=\"false\"", html);
    }

    private static string ExtractAntiforgeryToken(string html)
    {
        var match = Regex.Match(html,
            "<input[^>]*name=\"__RequestVerificationToken\"[^>]*value=\"([^\"]+)\"",
            RegexOptions.IgnoreCase);
        Assert.True(match.Success, "The MVC page did not render an antiforgery request token.");
        return WebUtility.HtmlDecode(match.Groups[1].Value);
    }
}
