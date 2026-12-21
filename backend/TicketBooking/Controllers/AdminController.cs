using System.Text;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace TicketBooking.Controllers;

[ApiController]
[Route("api/admin")]
public class AdminController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly IConfiguration _config;

    public AdminController(AppDbContext db, IConfiguration config)
    {
        _db = db;
        _config = config;
    }

    private bool IsAdmin()
    {
        var header = Request.Headers["Authorization"].FirstOrDefault();
        if (string.IsNullOrEmpty(header) || !header.StartsWith("Bearer ")) return false;

        var token = header["Bearer ".Length..].Trim();
        var expected = Convert.ToBase64String(Encoding.UTF8.GetBytes(
            $"{_config["Admin:Username"]}:{_config["Admin:PasswordHash"]}"));

        return token == expected;
    }

    private IActionResult? Guard()
    {
        return IsAdmin() ? null : Unauthorized(new { error = "Требуется вход администратора" });
    }

    [HttpGet("bookings")]
    public async Task<IActionResult> GetAll(
        [FromQuery] int? eventId,
        [FromQuery] int? sessionId,
        [FromQuery] DateTime? date)
    {
        if (Guard() is { } g) return g;

        var q = _db.Bookings.AsNoTracking()
            .Include(b => b.Session!).ThenInclude(s => s.Event)
            .Include(b => b.Seat)
            .AsQueryable();

        if (eventId.HasValue) q = q.Where(b => b.Session!.EventId == eventId.Value);
        if (sessionId.HasValue) q = q.Where(b => b.SessionId == sessionId.Value);
        if (date.HasValue) q = q.Where(b => b.CreatedAt.Date == date.Value.Date);

        var list = await q.OrderByDescending(b => b.CreatedAt)
            .Select(b => new
            {
                b.Id,
                b.BookingCode,
                b.CustomerName,
                b.Email,
                b.Phone,
                b.CreatedAt,
                b.IsCancelled,
                eventTitle = b.Session!.Event!.Title,
                sessionStartTime = b.Session.StartTime,
                hallName = b.Session.HallName,
                row = b.Seat!.RowNumber,
                seat = b.Seat.SeatNumber,
                b.SessionId,
                b.SeatId
            })
            .ToListAsync();

        return Ok(list);
    }

    [HttpDelete("bookings/{id}")]
    public async Task<IActionResult> Cancel(int id)
    {
        if (Guard() is { } g) return g;

        var booking = await _db.Bookings.FirstOrDefaultAsync(b => b.Id == id);
        if (booking == null) return NotFound();

        booking.IsCancelled = true;
        await _db.SaveChangesAsync();
        return NoContent();
    }

    public record EventDto(
        string Title, string Description, int DurationMinutes,
        string AgeRating, string Genre, string Venue, string PosterUrl);

    public record SessionDto(int EventId, DateTime StartTime, string HallName);

    [HttpPost("events")]
    public async Task<IActionResult> CreateEvent([FromBody] EventDto dto)
    {
        if (Guard() is { } g) return g;

        var ev = new Event
        {
            Title = dto.Title,
            Description = dto.Description,
            DurationMinutes = dto.DurationMinutes,
            AgeRating = dto.AgeRating,
            Genre = dto.Genre,
            Venue = dto.Venue,
            PosterUrl = dto.PosterUrl
        };
        _db.Events.Add(ev);
        await _db.SaveChangesAsync();
        return CreatedAtAction(nameof(CreateEvent), new { id = ev.Id }, new { ev.Id });
    }

    [HttpPut("events/{id}")]
    public async Task<IActionResult> UpdateEvent(int id, [FromBody] EventDto dto)
    {
        if (Guard() is { } g) return g;

        var ev = await _db.Events.FindAsync(id);
        if (ev == null) return NotFound();

        ev.Title = dto.Title;
        ev.Description = dto.Description;
        ev.DurationMinutes = dto.DurationMinutes;
        ev.AgeRating = dto.AgeRating;
        ev.Genre = dto.Genre;
        ev.Venue = dto.Venue;
        ev.PosterUrl = dto.PosterUrl;
        await _db.SaveChangesAsync();
        return NoContent();
    }

    [HttpDelete("events/{id}")]
    public async Task<IActionResult> DeleteEvent(int id)
    {
        if (Guard() is { } g) return g;

        var ev = await _db.Events.FindAsync(id);
        if (ev == null) return NotFound();

        _db.Events.Remove(ev);
        await _db.SaveChangesAsync();
        return NoContent();
    }

    [HttpPost("sessions")]
    public async Task<IActionResult> CreateSession([FromBody] SessionDto dto)
    {
        if (Guard() is { } g) return g;

        if (!await _db.Events.AnyAsync(e => e.Id == dto.EventId))
            return BadRequest(new { error = "Мероприятие не найдено" });

        var s = new Session
        {
            EventId = dto.EventId,
            StartTime = dto.StartTime,
            HallName = dto.HallName
        };
        _db.Sessions.Add(s);
        await _db.SaveChangesAsync();
        return CreatedAtAction(nameof(CreateSession), new { id = s.Id }, new { s.Id });
    }

    [HttpPut("sessions/{id}")]
    public async Task<IActionResult> UpdateSession(int id, [FromBody] SessionDto dto)
    {
        if (Guard() is { } g) return g;

        var s = await _db.Sessions.FindAsync(id);
        if (s == null) return NotFound();

        s.EventId = dto.EventId;
        s.StartTime = dto.StartTime;
        s.HallName = dto.HallName;
        await _db.SaveChangesAsync();
        return NoContent();
    }

    [HttpDelete("sessions/{id}")]
    public async Task<IActionResult> DeleteSession(int id)
    {
        if (Guard() is { } g) return g;

        var s = await _db.Sessions.FindAsync(id);
        if (s == null) return NotFound();

        _db.Sessions.Remove(s);
        await _db.SaveChangesAsync();
        return NoContent();
    }
}