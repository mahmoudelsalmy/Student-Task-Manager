using Microsoft.AspNetCore.Mvc;

namespace TaskMate.Web.Controllers;

public sealed class StudyPageController : AuthenticatedMvcController
{
    [HttpGet]
    public IActionResult Index() => View();
}
