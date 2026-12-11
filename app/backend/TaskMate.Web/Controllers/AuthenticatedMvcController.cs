using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;

namespace TaskMate.Web.Controllers;

// MVC views are client-gated because the existing JWT is held in sessionStorage.
// All data operations remain protected by [Authorize] on the API endpoints.
public abstract class AuthenticatedMvcController : Controller
{
    public override void OnActionExecuting(ActionExecutingContext context)
    {
        ViewData["RequiresAuth"] = true;
        base.OnActionExecuting(context);
    }
}
