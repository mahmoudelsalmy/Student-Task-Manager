using Microsoft.AspNetCore.Mvc;

namespace TaskMate.Web.Controllers;

public sealed class AccountController : Controller
{
    [HttpGet]
    public IActionResult Login() => View();

    [HttpGet]
    public IActionResult Register() => View();

    [HttpGet]
    public IActionResult Logout() => RedirectToAction(nameof(Login));
}
