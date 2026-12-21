using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace TicketBooking.Controllers;

[ApiController]
[Route("api/events")]
public class EventsController : ControllerBase
{
    private readonly AppDbContext _db;
    public EventsController(AppDbContext db) => _db = db;

    [HttpGet]
    public async Task<IActionResult> GetAll(
        [FromQuery] DateTime? date,
        [FromQuery] string? genre,
        [FromQuery] string? ageRating)
    {
        var query = _db.Events.AsNoTracking().AsQueryable();

        if (!string.IsNullOrWhiteSpace(genre))
            query = query.Where(e => e.Genre == genre);

        if (!string.IsNullOrWhiteSpace(ageRating))
            query = query.Where(e => e.AgeRating == ageRating);

        if (date.HasValue)
            query = query.Where(e => e.Sessions.Any(s => s.StartTime.Date == date.Value.Date));

        var events = await query
            .OrderBy(e => e.Title)
            .Select(e => new
            {
                e.Id,
                e.Title,
                e.Description,
                e.DurationMinutes,
                e.AgeRating,
                e.Genre,
                e.Venue,
                e.PosterUrl
            })
            .ToListAsync();

        return Ok(events);
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(int id)
    {
        var ev = await _db.Events.AsNoTracking()
            .Include(e => e.Sessions)
            .FirstOrDefaultAsync(e => e.Id == id);

        if (ev == null) return NotFound();

        return Ok(new
        {
            ev.Id,
            ev.Title,
            ev.Description,
            ev.DurationMinutes,
            ev.AgeRating,
            ev.Genre,
            ev.Venue,
            ev.PosterUrl,
            Sessions = ev.Sessions.OrderBy(s => s.StartTime).Select(s => new
            {
                s.Id,
                s.StartTime,
                s.HallName
            })
        });
    }
}