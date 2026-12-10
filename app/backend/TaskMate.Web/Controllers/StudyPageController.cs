using Microsoft.AspNetCore.Mvc;

namespace TaskMate.Web.Controllers;

public sealed class StudyPageController : Controller
{
    [HttpGet]
    public IActionResult Index() => View();
}
