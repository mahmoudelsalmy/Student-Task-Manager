using Microsoft.AspNetCore.Mvc;

namespace TaskMate.Web.Controllers;

// Notifications and reminder preferences live in the original TaskMate SPA.
public sealed class NotificationsController : AuthenticatedMvcController
{
    [HttpGet]
    public IActionResult Index() => RedirectToAction("Index", "Home");
}
