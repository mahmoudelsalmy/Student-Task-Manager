using Microsoft.AspNetCore.Mvc;

namespace TaskMate.Web.Controllers;

// Exams are managed inside the original TaskMate application shell.
public sealed class ExamsController : AuthenticatedMvcController
{
    [HttpGet]
    public IActionResult Index() => RedirectToAction("Index", "Home");
}
