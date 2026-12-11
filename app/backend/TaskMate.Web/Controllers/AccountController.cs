using Microsoft.AspNetCore.Mvc;

namespace TaskMate.Web.Controllers;

public sealed class AccountController : Controller
{
    [HttpGet]
    public IActionResult Login(string? returnUrl)
    {
        ViewData["ReturnUrl"] = SafeReturnUrl(returnUrl);
        return View();
    }

    [HttpGet]
    public IActionResult Register(string? returnUrl)
    {
        ViewData["ReturnUrl"] = SafeReturnUrl(returnUrl);
        return View();
    }

    [HttpGet]
    public IActionResult Logout() => RedirectToAction(nameof(Login));

    private string SafeReturnUrl(string? returnUrl) =>
        Url.IsLocalUrl(returnUrl) ? returnUrl! : Url.Action("Index", "Home")!;
}
