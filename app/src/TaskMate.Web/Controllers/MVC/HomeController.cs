using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Hosting;

namespace TaskMate.Web.Controllers;

public sealed class HomeController(IWebHostEnvironment environment) : Controller
{
    [HttpGet]
    public async Task<IActionResult> Index()
    {
        var index = environment.WebRootFileProvider.GetFileInfo("index.html");
        if (!index.Exists)
        {
            return Problem("The TaskMate frontend was not found.", statusCode: StatusCodes.Status500InternalServerError);
        }

        await using var stream = index.CreateReadStream();
        using var reader = new StreamReader(stream);
        return View("Original", await reader.ReadToEndAsync());
    }
}
