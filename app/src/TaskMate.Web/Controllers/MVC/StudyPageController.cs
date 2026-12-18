using Microsoft.AspNetCore.Mvc;

namespace TaskMate.Web.Controllers;

// Focus timer and study history are part of the original TaskMate SPA.
public sealed class StudyPageController : AuthenticatedMvcController
{
    [HttpGet]
    public IActionResult Index() => RedirectToAction("Index", "Home");
}
