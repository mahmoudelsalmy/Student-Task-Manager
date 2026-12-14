using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Mvc;

namespace TaskMate.Web.Controllers;

public sealed class HomeController : Controller
{
    [HttpGet]
    public async Task<IActionResult> Index()
    {
        // The dashboard remains public, but hydrate an optional MVC cookie
        // principal so layout anti-forgery tokens match the signed-in user.
        var cookie = await HttpContext.AuthenticateAsync(MvcAuthDefaults.CookieScheme);
        if (cookie.Succeeded && cookie.Principal is not null)
        {
            HttpContext.User = cookie.Principal;
        }

        return View();
    }
}
