using Microsoft.AspNetCore.Mvc;

namespace TaskMate.Web.Controllers;

// Courses are managed inside the original TaskMate application shell.
public sealed class CoursesController : AuthenticatedMvcController
{
    [HttpGet]
    public IActionResult Index() => RedirectToAction("Index", "Home");
}
