using Microsoft.AspNetCore.Mvc;

namespace TaskMate.Web.Controllers;

public sealed class ExamsController : Controller
{
    [HttpGet]
    public IActionResult Index() => View();
}
