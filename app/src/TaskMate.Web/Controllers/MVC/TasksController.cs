using Microsoft.AspNetCore.Mvc;

namespace TaskMate.Web.Controllers;

public sealed class TasksController : AuthenticatedMvcController
{
    [HttpGet]
    public IActionResult Index() => View();
}
