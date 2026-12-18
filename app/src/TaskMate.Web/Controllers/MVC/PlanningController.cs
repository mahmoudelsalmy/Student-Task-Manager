using Microsoft.AspNetCore.Mvc;

namespace TaskMate.Web.Controllers;

// Calendar, Kanban and Study Planner are views within the original SPA.
// Keep these routes as compatibility redirects rather than rendering a second UI.
public sealed class PlanningController : AuthenticatedMvcController
{
    [HttpGet]
    public IActionResult Calendar() => RedirectToAction("Index", "Home");

    [HttpGet]
    public IActionResult Board() => RedirectToAction("Index", "Home");

    [HttpGet]
    public IActionResult Planner() => RedirectToAction("Index", "Home");
}
