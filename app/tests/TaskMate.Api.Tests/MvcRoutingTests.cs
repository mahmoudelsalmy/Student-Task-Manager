using System.Net;
using Microsoft.AspNetCore.Mvc.Testing;
using Xunit;

namespace TaskMate.Api.Tests;

public sealed class MvcRoutingTests : IClassFixture<TaskMateApiFactory>
{
    private readonly HttpClient _client;

    public MvcRoutingTests(TaskMateApiFactory factory)
    {
        _client = factory.CreateClient(new WebApplicationFactoryClientOptions
        {
            AllowAutoRedirect = false,
            HandleCookies = true
        });
    }

    [Fact]
    public async Task RootRoute_RendersOriginalTaskMateFrontend()
    {
        var response = await _client.GetAsync("/");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Contains("text/html", response.Content.Headers.ContentType?.MediaType);
        var html = await response.Content.ReadAsStringAsync();
        Assert.Contains("TaskMate", html);
        Assert.Contains("task-course", html);
        Assert.Contains("auth-view", html);
    }

    [Theory]
    [InlineData("/Tasks")]
    [InlineData("/Courses")]
    [InlineData("/Exams")]
    [InlineData("/Planning/Calendar")]
    [InlineData("/Planning/Board")]
    [InlineData("/Planning/Planner")]
    [InlineData("/StudyPage")]
    public async Task MigratedMvcPages_RequireAuthentication(string path)
    {
        var response = await _client.GetAsync(path);

        Assert.Equal(HttpStatusCode.Redirect, response.StatusCode);
        var location = new Uri(_client.BaseAddress!, response.Headers.Location!);
        Assert.Equal("/Account/Login", location.AbsolutePath);
        Assert.Contains("returnUrl=", location.Query);
    }

    [Fact]
    public async Task LegacyFrontend_RemainsAvailableDuringMigration()
    {
        var response = await _client.GetAsync("/legacy");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Contains("text/html", response.Content.Headers.ContentType?.MediaType);
        var html = await response.Content.ReadAsStringAsync();
        Assert.Contains("auth-view", html);
    }
}
