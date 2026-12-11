using Microsoft.AspNetCore.Mvc;

namespace TaskMate.Web.Controllers;

public sealed class CoursesController : AuthenticatedMvcController
{
    [HttpGet]
    public IActionResult Index() => View();
}
