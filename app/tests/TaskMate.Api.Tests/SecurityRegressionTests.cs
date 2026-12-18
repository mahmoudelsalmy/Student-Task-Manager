using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using Xunit;

namespace TaskMate.Api.Tests;

public sealed class SecurityRegressionTests : IClassFixture<TaskMateApiFactory>
{
    private readonly TaskMateApiFactory _factory;

    public SecurityRegressionTests(TaskMateApiFactory factory) => _factory = factory;

    [Fact]
    public async Task SecurityHeaders_ArePresentOnFrontendAndApiResponses()
    {
        using var client = _factory.CreateClient();

        var frontend = await client.GetAsync("/");
        Assert.Equal(HttpStatusCode.OK, frontend.StatusCode);
        Assert.Equal("nosniff", frontend.Headers.GetValues("X-Content-Type-Options").Single());
        Assert.Equal("DENY", frontend.Headers.GetValues("X-Frame-Options").Single());
        Assert.Equal("strict-origin-when-cross-origin", frontend.Headers.GetValues("Referrer-Policy").Single());
        Assert.Contains("default-src 'self'", frontend.Headers.GetValues("Content-Security-Policy").Single());
        Assert.Contains("frame-ancestors 'none'", frontend.Headers.GetValues("Content-Security-Policy").Single());
        Assert.Contains("geolocation=()", frontend.Headers.GetValues("Permissions-Policy").Single());

        var api = await client.GetAsync("/api/health");
        Assert.Equal(HttpStatusCode.OK, api.StatusCode);
        Assert.Equal("nosniff", api.Headers.GetValues("X-Content-Type-Options").Single());
        Assert.Equal("DENY", api.Headers.GetValues("X-Frame-Options").Single());
    }

    [Fact]
    public async Task TaskQuery_RejectsOutOfRangePaginationAndInvalidDateRange()
    {
        using var client = _factory.CreateClient();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue(
            "Bearer", await RegisterAndGetToken(client, $"query-validation-{Guid.NewGuid():N}@example.com"));

        var excessivePageSize = await client.GetAsync("/api/tasks?page=1&pageSize=101");
        Assert.Equal(HttpStatusCode.BadRequest, excessivePageSize.StatusCode);

        var invalidPage = await client.GetAsync("/api/tasks?page=0");
        Assert.Equal(HttpStatusCode.BadRequest, invalidPage.StatusCode);

        var reversedDates = await client.GetAsync("/api/tasks?dueFrom=2026-12-20&dueThrough=2026-12-01");
        Assert.Equal(HttpStatusCode.BadRequest, reversedDates.StatusCode);
    }

    [Fact]
    public async Task UserCannotDeleteAnotherUsersTask()
    {
        using var owner = _factory.CreateClient();
        owner.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue(
            "Bearer", await RegisterAndGetToken(owner, $"delete-owner-{Guid.NewGuid():N}@example.com"));

        var create = await owner.PostAsJsonAsync("/api/tasks", new
        {
            title = "Owner-only task",
            priority = "Normal",
            status = "ToDo",
            category = "Assignment"
        });
        Assert.Equal(HttpStatusCode.Created, create.StatusCode);
        using var created = JsonDocument.Parse(await create.Content.ReadAsStringAsync());
        var taskId = created.RootElement.GetProperty("id").GetGuid();

        using var other = _factory.CreateClient();
        other.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue(
            "Bearer", await RegisterAndGetToken(other, $"delete-other-{Guid.NewGuid():N}@example.com"));

        Assert.Equal(HttpStatusCode.NotFound, (await other.DeleteAsync($"/api/tasks/{taskId}")).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await owner.GetAsync($"/api/tasks/{taskId}")).StatusCode);
    }

    private static async Task<string> RegisterAndGetToken(HttpClient client, string email)
    {
        var response = await client.PostAsJsonAsync("/api/auth/register", new
        {
            name = "Security Regression User",
            email,
            password = "Strong-password-123"
        });
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        using var body = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        return body.RootElement.GetProperty("accessToken").GetString()
            ?? throw new InvalidOperationException("Registration did not return an access token.");
    }
}
