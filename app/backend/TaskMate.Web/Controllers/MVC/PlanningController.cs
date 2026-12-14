using Microsoft.AspNetCore.Mvc;

namespace TaskMate.Web.Controllers;

public sealed class PlanningController : AuthenticatedMvcController
{
    [HttpGet]
    public IActionResult Calendar() => View();

    [HttpGet]
    public IActionResult Board() => View();

    [HttpGet]
    public IActionResult Planner() => View();
}
