using Microsoft.AspNetCore.Mvc;

namespace TaskMate.Web.Controllers;

public sealed class ExamsController : AuthenticatedMvcController
{
    [HttpGet]
    public IActionResult Index() => View();
}
