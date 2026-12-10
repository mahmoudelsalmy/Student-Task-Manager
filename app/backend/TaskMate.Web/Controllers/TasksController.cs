using Microsoft.AspNetCore.Mvc;

namespace TaskMate.Web.Controllers;

public sealed class TasksController : Controller
{
    [HttpGet]
    public IActionResult Index() => View();
}
