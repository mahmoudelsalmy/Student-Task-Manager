using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;

namespace TaskMate.Web.Controllers;

// MVC routes require the server-validated cookie principal. API routes continue
// to use the app's default JWT bearer scheme.
[Authorize(AuthenticationSchemes = MvcAuthDefaults.CookieScheme)]
public abstract class AuthenticatedMvcController : Controller
{
    public override void OnActionExecuting(ActionExecutingContext context)
    {
        ViewData["RequiresAuth"] = true;
        base.OnActionExecuting(context);
    }
}
