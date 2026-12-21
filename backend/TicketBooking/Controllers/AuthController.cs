using System.Security.Cryptography;
using System.Text;
using Microsoft.AspNetCore.Mvc;

namespace TicketBooking.Controllers;

public record LoginRequest(string Username, string Password);

[ApiController]
[Route("api/auth")]
public class AuthController : ControllerBase
{
    private readonly IConfiguration _config;
    public AuthController(IConfiguration config) => _config = config;

    [HttpPost("login")]
    public IActionResult Login([FromBody] LoginRequest req)
    {
        var adminUser = _config["Admin:Username"];
        var adminHash = _config["Admin:PasswordHash"];

        if (string.IsNullOrEmpty(adminUser) || string.IsNullOrEmpty(adminHash))
            return StatusCode(500, new { error = "Администратор не настроен" });

        if (req.Username != adminUser)
            return Unauthorized(new { error = "Неверный логин или пароль" });

        var inputHash = Convert.ToBase64String(
            SHA256.HashData(Encoding.UTF8.GetBytes(req.Password))
        );

        if (inputHash != adminHash)
            return Unauthorized(new { error = "Неверный логин или пароль" });

        var token = Convert.ToBase64String(Encoding.UTF8.GetBytes($"{adminUser}:{adminHash}"));
        return Ok(new { token, username = adminUser });
    }
}