using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.Configuration;
using Xunit;

namespace TaskMate.Api.Tests;

public sealed class PersistenceAcrossRestartTests
{
    [Fact]
    public async Task CreatedTask_RemainsAvailableAfterApplicationHostRestart()
    {
        var databasePath = Path.Combine(Path.GetTempPath(), $"taskmate-restart-{Guid.NewGuid():N}.db");
        const string signingKey = "persistence-test-signing-key-at-least-32-bytes-long";
        try
        {
            string token;
            Guid taskId;
            using (var firstHost = new RestartableTaskMateFactory(databasePath, signingKey))
            using (var firstClient = firstHost.CreateClient())
            {
                var registration = await firstClient.PostAsJsonAsync("/api/auth/register", new
                {
                    name = "Persistence Test",
                    email = $"restart-{Guid.NewGuid():N}@example.com",
                    password = "Strong-password-123"
                });
                Assert.Equal(HttpStatusCode.OK, registration.StatusCode);
                using var registrationJson = JsonDocument.Parse(await registration.Content.ReadAsStringAsync());
                token = registrationJson.RootElement.GetProperty("accessToken").GetString()
                    ?? throw new InvalidOperationException("Registration did not return an access token.");
                firstClient.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);

                var create = await firstClient.PostAsJsonAsync("/api/tasks", new
                {
                    title = "Must survive application restart",
                    description = "Persistence regression test",
                    priority = "High",
                    status = "ToDo",
                    category = "Assignment"
                });
                Assert.Equal(HttpStatusCode.Created, create.StatusCode);
                using var createdJson = JsonDocument.Parse(await create.Content.ReadAsStringAsync());
                taskId = createdJson.RootElement.GetProperty("id").GetGuid();
            }

            // A fresh host and DbContext use the same on-disk SQLite database.
            using (var restartedHost = new RestartableTaskMateFactory(databasePath, signingKey))
            using (var restartedClient = restartedHost.CreateClient())
            {
                restartedClient.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);
                var afterRestart = await restartedClient.GetAsync($"/api/tasks/{taskId}");
                Assert.Equal(HttpStatusCode.OK, afterRestart.StatusCode);
                using var persistedJson = JsonDocument.Parse(await afterRestart.Content.ReadAsStringAsync());
                Assert.Equal("Must survive application restart", persistedJson.RootElement.GetProperty("title").GetString());
                Assert.Equal("High", persistedJson.RootElement.GetProperty("priority").GetString());
            }
        }
        finally
        {
            foreach (var suffix in new[] { "", "-shm", "-wal" })
            {
                var path = databasePath + suffix;
                if (File.Exists(path)) File.Delete(path);
            }
        }
    }

    private sealed class RestartableTaskMateFactory(string databasePath, string signingKey)
        : WebApplicationFactory<Program>
    {
        protected override void ConfigureWebHost(IWebHostBuilder builder)
        {
            builder.UseEnvironment("Testing");
            builder.ConfigureAppConfiguration((_, configuration) =>
            {
                configuration.AddInMemoryCollection(new Dictionary<string, string?>
                {
                    ["ConnectionStrings:DefaultConnection"] = $"Data Source={databasePath};Cache=Shared;Foreign Keys=True",
                    ["Authentication:Jwt:Issuer"] = "TaskMate.Restart.Tests",
                    ["Authentication:Jwt:Audience"] = "TaskMate.Restart.Tests",
                    ["Authentication:Jwt:SigningKey"] = signingKey
                });
            });
        }
    }
}
