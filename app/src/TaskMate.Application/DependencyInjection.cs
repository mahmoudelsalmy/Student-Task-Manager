using Microsoft.Extensions.DependencyInjection;
using TaskMate.Application.Interfaces;
using TaskMate.Application.Services;

namespace TaskMate.Application;

public static class DependencyInjection
{
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        services.AddScoped<IAuthService, AuthService>();
        services.AddScoped<ITaskService, TaskService>();
        return services;
    }
}
