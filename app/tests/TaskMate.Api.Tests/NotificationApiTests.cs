using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.Extensions.DependencyInjection;
using TaskMate.Infrastructure.Data;
using TaskMate.Application.Interfaces;
using TaskMate.Infrastructure.Services;
using Xunit;

namespace TaskMate.Api.Tests;

public sealed class NotificationApiTests(TaskMateApiFactory factory) : IClassFixture<TaskMateApiFactory>
{
    [Fact]
    public async Task NotificationEndpoints_RequireAuthentication()
    {
        using var client = factory.CreateClient();
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync("/api/notifications")).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync("/api/notifications/preferences")).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.PutAsJsonAsync(
            "/api/notifications/preferences", new { taskRemindersEnabled = false, examRemindersEnabled = false })).StatusCode);
    }

    [Fact]
    public async Task Preferences_DefaultToEnabledAndRemainOwnerScoped()
    {
        using var owner = factory.CreateClient();
        owner.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue(
            "Bearer", await RegisterAndGetToken(owner, $"notification-owner-{Guid.NewGuid():N}@example.com"));

        var defaultsResponse = await owner.GetAsync("/api/notifications/preferences");
        Assert.Equal(HttpStatusCode.OK, defaultsResponse.StatusCode);
        using var defaults = JsonDocument.Parse(await defaultsResponse.Content.ReadAsStringAsync());
        Assert.True(defaults.RootElement.GetProperty("taskRemindersEnabled").GetBoolean());
        Assert.True(defaults.RootElement.GetProperty("examRemindersEnabled").GetBoolean());

        var update = await owner.PutAsJsonAsync("/api/notifications/preferences", new
        {
            taskRemindersEnabled = false,
            examRemindersEnabled = true
        });
        Assert.Equal(HttpStatusCode.OK, update.StatusCode);

        using var other = factory.CreateClient();
        other.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue(
            "Bearer", await RegisterAndGetToken(other, $"notification-other-{Guid.NewGuid():N}@example.com"));
        var otherResponse = await other.GetAsync("/api/notifications/preferences");
        using var otherPreferences = JsonDocument.Parse(await otherResponse.Content.ReadAsStringAsync());
        Assert.True(otherPreferences.RootElement.GetProperty("taskRemindersEnabled").GetBoolean());
        Assert.True(otherPreferences.RootElement.GetProperty("examRemindersEnabled").GetBoolean());
    }

    [Fact]
    public async Task ReminderProcessor_IsIdempotentSkipsCompletedTasksAndKeepsInboxOwnerScoped()
    {
        using var owner = factory.CreateClient();
        owner.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue(
            "Bearer", await RegisterAndGetToken(owner, $"reminder-owner-{Guid.NewGuid():N}@example.com"));

        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var activeTask = await owner.PostAsJsonAsync("/api/tasks", new
        {
            title = "Due today reminder",
            dueDate = today,
            status = "ToDo"
        });
        Assert.Equal(HttpStatusCode.Created, activeTask.StatusCode);

        var completedTask = await owner.PostAsJsonAsync("/api/tasks", new
        {
            title = "Completed task should not remind",
            dueDate = today,
            status = "Completed"
        });
        Assert.Equal(HttpStatusCode.Created, completedTask.StatusCode);

        var upcomingExam = DateTimeOffset.UtcNow.AddMinutes(30);
        var exam = await owner.PostAsJsonAsync("/api/exams", new
        {
            title = "Exam starting soon",
            scheduledAtUtc = upcomingExam,
            durationMinutes = 90
        });
        Assert.Equal(HttpStatusCode.Created, exam.StatusCode);

        using (var scope = factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<TaskMateDbContext>();
            var processor = new ReminderProcessor(db, TimeProvider.System);
            await processor.ProcessAsync(CancellationToken.None);
            await processor.ProcessAsync(CancellationToken.None);
        }

        var inboxResponse = await owner.GetAsync("/api/notifications?limit=100");
        Assert.Equal(HttpStatusCode.OK, inboxResponse.StatusCode);
        using var inbox = JsonDocument.Parse(await inboxResponse.Content.ReadAsStringAsync());
        var items = inbox.RootElement.GetProperty("items");
        Assert.Equal(2, items.GetArrayLength());
        Assert.Equal(2, inbox.RootElement.GetProperty("unreadCount").GetInt32());
        Assert.DoesNotContain(items.EnumerateArray(), item =>
            item.GetProperty("message").GetString()!.Contains("Completed task should not remind", StringComparison.Ordinal));

        var notificationId = items[0].GetProperty("id").GetGuid();
        Assert.Equal(HttpStatusCode.NotFound,
            (await owner.PostAsync($"/api/notifications/{Guid.NewGuid():D}/read", null)).StatusCode);

        using var other = factory.CreateClient();
        other.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue(
            "Bearer", await RegisterAndGetToken(other, $"reminder-other-{Guid.NewGuid():N}@example.com"));
        var otherInboxResponse = await other.GetAsync("/api/notifications");
        using var otherInbox = JsonDocument.Parse(await otherInboxResponse.Content.ReadAsStringAsync());
        Assert.Empty(otherInbox.RootElement.GetProperty("items").EnumerateArray());
        Assert.Equal(0, otherInbox.RootElement.GetProperty("unreadCount").GetInt32());
        Assert.Equal(HttpStatusCode.NotFound,
            (await other.PostAsync($"/api/notifications/{notificationId:D}/read", null)).StatusCode);

        Assert.Equal(HttpStatusCode.NoContent,
            (await owner.PostAsync($"/api/notifications/{notificationId:D}/read", null)).StatusCode);
        var unread = await owner.GetAsync("/api/notifications?unreadOnly=true");
        using var unreadBody = JsonDocument.Parse(await unread.Content.ReadAsStringAsync());
        Assert.Single(unreadBody.RootElement.GetProperty("items").EnumerateArray());
        Assert.Equal(1, unreadBody.RootElement.GetProperty("unreadCount").GetInt32());

        Assert.Equal(HttpStatusCode.NoContent, (await owner.PostAsync("/api/notifications/read-all", null)).StatusCode);
        var cleared = await owner.GetAsync("/api/notifications");
        using var clearedBody = JsonDocument.Parse(await cleared.Content.ReadAsStringAsync());
        Assert.Equal(0, clearedBody.RootElement.GetProperty("unreadCount").GetInt32());
    }

    [Fact]
    public async Task NotificationInbox_RejectsOutOfRangeLimit()
    {
        using var client = factory.CreateClient();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue(
            "Bearer", await RegisterAndGetToken(client, $"notification-limit-{Guid.NewGuid():N}@example.com"));
        Assert.Equal(HttpStatusCode.BadRequest, (await client.GetAsync("/api/notifications?limit=101")).StatusCode);
    }

    private static async Task<string> RegisterAndGetToken(HttpClient client, string email)
    {
        var response = await client.PostAsJsonAsync("/api/auth/register", new
        {
            name = "Notification Integration User",
            email,
            password = "Strong-password-123"
        });
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        using var body = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        return body.RootElement.GetProperty("accessToken").GetString()
            ?? throw new InvalidOperationException("Registration did not return an access token.");
    }
}
