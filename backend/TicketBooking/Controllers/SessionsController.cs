using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace TicketBooking.Controllers;

[ApiController]
[Route("api/sessions")]
public class SessionsController : ControllerBase
{
    private readonly AppDbContext _db;
    public SessionsController(AppDbContext db) => _db = db;

    [HttpGet("{id}/seats")]
    public async Task<IActionResult> GetSeats(int id)
    {
        var session = await _db.Sessions.AsNoTracking().FirstOrDefaultAsync(s => s.Id == id);
        if (session == null) return NotFound();

        var seats = await _db.Seats.AsNoTracking()
            .Where(s => s.HallName == session.HallName)
            .OrderBy(s => s.RowNumber).ThenBy(s => s.SeatNumber)
            .ToListAsync();

        var bookedSeatIds = await _db.Bookings
            .Where(b => b.SessionId == id && !b.IsCancelled)
            .Select(b => b.SeatId)
            .ToListAsync();

        return Ok(new
        {
            sessionId = session.Id,
            sessionStartTime = session.StartTime,
            hallName = session.HallName,
            seats = seats.Select(s => new
            {
                s.Id,
                s.RowNumber,
                s.SeatNumber,
                isOccupied = bookedSeatIds.Contains(s.Id)
            })
        });
    }
}