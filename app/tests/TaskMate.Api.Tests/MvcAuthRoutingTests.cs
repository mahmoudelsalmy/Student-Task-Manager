using System.Net;
using Xunit;

namespace TaskMate.Api.Tests;

public sealed class MvcAuthRoutingTests : IClassFixture<TaskMateApiFactory>
{
    private readonly HttpClient _client;

    public MvcAuthRoutingTests(TaskMateApiFactory factory)
    {
        _client = factory.CreateClient();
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
    }

    [Theory]
    [InlineData("/Tasks")]
    [InlineData("/Courses")]
    [InlineData("/Exams")]
    [InlineData("/Planning/Calendar")]
    [InlineData("/Planning/Planner")]
    [InlineData("/StudyPage")]
    public async Task ProtectedMvcPages_AreMarkedForLoginGuard(string path)
    {
        var response = await _client.GetAsync(path);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var html = await response.Content.ReadAsStringAsync();
        Assert.Contains("data-requires-auth=\"true\"", html);
    }

    [Fact]
    public async Task PublicMvcHomePage_DoesNotRequireLogin()
    {
        var response = await _client.GetAsync("/");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var html = await response.Content.ReadAsStringAsync();
        Assert.Contains("data-requires-auth=\"false\"", html);
    }
}
