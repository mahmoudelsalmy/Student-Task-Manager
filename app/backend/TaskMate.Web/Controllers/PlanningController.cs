using Microsoft.AspNetCore.Mvc;

namespace TaskMate.Web.Controllers;

public sealed class PlanningController : Controller
{
    [HttpGet]
    public IActionResult Calendar() => View();
    
    [HttpGet]
    public IActionResult Planner() => View();
}
