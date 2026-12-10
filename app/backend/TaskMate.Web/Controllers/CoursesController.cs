using Microsoft.AspNetCore.Mvc;

namespace TaskMate.Web.Controllers;

public sealed class CoursesController : Controller
{
    [HttpGet]
    public IActionResult Index() => View();
}
