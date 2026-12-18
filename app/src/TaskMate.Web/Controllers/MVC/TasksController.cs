using Microsoft.AspNetCore.Mvc;

namespace TaskMate.Web.Controllers;

// Keep old deep links working, but send users to the single original TaskMate UI.
// The SPA already contains the Tasks workspace and its API-backed interactions.
public sealed class TasksController : AuthenticatedMvcController
{
    [HttpGet]
    public IActionResult Index() => RedirectToAction("Index", "Home");
}
