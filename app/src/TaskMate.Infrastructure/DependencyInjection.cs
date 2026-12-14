using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using TaskMate.Application.Interfaces;
using TaskMate.Infrastructure.Data;
using TaskMate.Infrastructure.Repositories;
using TaskMate.Infrastructure.Services;

namespace TaskMate.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(
        this IServiceCollection services,
        string configuredConnectionString,
        string contentRootPath,
        JwtOptions jwt)
    {
        var sqlite = new Microsoft.Data.Sqlite.SqliteConnectionStringBuilder(configuredConnectionString);
        if (!string.IsNullOrWhiteSpace(sqlite.DataSource) && sqlite.DataSource != ":memory:")
        {
            var databasePath = Path.IsPathRooted(sqlite.DataSource)
                ? sqlite.DataSource
                : Path.GetFullPath(Path.Combine(contentRootPath, sqlite.DataSource));
            Directory.CreateDirectory(Path.GetDirectoryName(databasePath)!);
            sqlite.DataSource = databasePath;
        }
        var connectionString = sqlite.ToString();
        services.AddDbContext<TaskMateDbContext>(options =>
            options.UseSqlite(connectionString, sqlite => sqlite.MigrationsAssembly(typeof(TaskMateDbContext).Assembly.FullName)));
        services.AddScoped<IUserRepository, UserRepository>();
        services.AddScoped<ITaskRepository, TaskRepository>();
        services.AddScoped<ICourseService, CourseService>();
        services.AddScoped<IExamService, ExamService>();
        services.AddScoped<INotificationService, NotificationService>();
        services.AddScoped<IStudyGoalService, StudyGoalService>();
        services.AddScoped<IStudyPlanService, StudyPlanService>();
        services.AddScoped<IStudySessionService, StudySessionService>();
        services.AddScoped<IReminderProcessor, ReminderProcessor>();
        services.AddSingleton<IPasswordHasher, PasswordHasher>();
        services.AddSingleton<ITokenService>(new JwtTokenService(jwt));
        services.AddSingleton(TimeProvider.System);
        services.AddHostedService<ReminderBackgroundService>();
        return services;
    }

    public static async Task MigrateDatabaseAsync(this IServiceProvider services, CancellationToken cancellationToken = default)
    {
        await using var scope = services.CreateAsyncScope();
        var database = scope.ServiceProvider.GetRequiredService<TaskMateDbContext>();
        await database.Database.MigrateAsync(cancellationToken);
    }
}
