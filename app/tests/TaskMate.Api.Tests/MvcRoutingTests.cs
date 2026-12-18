using System.Net;
using Microsoft.AspNetCore.Mvc.Testing;
using Xunit;

namespace TaskMate.Api.Tests;

public sealed class SpaRoutingTests : IClassFixture<TaskMateApiFactory>
{
    private readonly HttpClient _client;

    public SpaRoutingTests(TaskMateApiFactory factory)
    {
        _client = factory.CreateClient();
    }

    [Fact]
    public async Task RootRoute_ServesOriginalFullApplicationSpa()
    {
        var response = await _client.GetAsync("/");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Contains("text/html", response.Content.Headers.ContentType?.MediaType);
        var html = await response.Content.ReadAsStringAsync();
        Assert.Contains("auth-view", html);
        Assert.Contains("app-view", html);
        Assert.Contains("/app.js", html);
    }

    [Fact]
    public async Task RemovedMvcAndLegacyRoutes_AreNotServed()
    {
        foreach (var path in new[] { "/Account/Login", "/Tasks", "/Courses", "/Exams", "/Planning/Calendar", "/legacy" })
        {
            var response = await _client.GetAsync(path);
            Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        }
    }

    [Fact]
    public async Task HealthEndpoint_RemainsAvailable()
    {
        var response = await _client.GetAsync("/api/health");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }
}
