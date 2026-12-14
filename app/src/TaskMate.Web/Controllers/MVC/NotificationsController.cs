using Microsoft.AspNetCore.Mvc;

namespace TaskMate.Web.Controllers;

public sealed class NotificationsController : AuthenticatedMvcController
{
    [HttpGet]
    public IActionResult Index() => View();
}
