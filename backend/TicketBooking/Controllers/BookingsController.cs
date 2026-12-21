using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace TicketBooking.Controllers;

public record BookingRequest(
    int SessionId,
    List<int> SeatIds,
    string CustomerName,
    string Email,
    string Phone);

[ApiController]
[Route("api/bookings")]
public class BookingsController : ControllerBase
{
    private readonly AppDbContext _db;
    public BookingsController(AppDbContext db) => _db = db;

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] BookingRequest req)
    {
        if (req.SeatIds == null || req.SeatIds.Count == 0)
            return BadRequest(new { error = "Нужно выбрать хотя бы одно место" });

        if (req.SeatIds.Count > 5)
            return BadRequest(new { error = "Нельзя бронировать больше 5 мест за раз" });

        if (string.IsNullOrWhiteSpace(req.CustomerName) ||
            string.IsNullOrWhiteSpace(req.Email) ||
            string.IsNullOrWhiteSpace(req.Phone))
            return BadRequest(new { error = "Заполните имя, email и телефон" });

        var session = await _db.Sessions.FirstOrDefaultAsync(s => s.Id == req.SessionId);
        if (session == null) return NotFound(new { error = "Сеанс не найден" });

        var alreadyBooked = await _db.Bookings
            .Where(b => b.SessionId == req.SessionId && !b.IsCancelled && req.SeatIds.Contains(b.SeatId))
            .Select(b => b.SeatId)
            .ToListAsync();

        if (alreadyBooked.Any())
            return Conflict(new { error = "Часть мест уже занята", occupiedSeatIds = alreadyBooked });

        var bookingCode = Guid.NewGuid().ToString("N")[..10].ToUpper();
        var bookings = req.SeatIds.Select(seatId => new Booking
        {
            SessionId = req.SessionId,
            SeatId = seatId,
            CustomerName = req.CustomerName.Trim(),
            Email = req.Email.Trim(),
            Phone = req.Phone.Trim(),
            BookingCode = bookingCode,
            IsCancelled = false
        }).ToList();

        _db.Bookings.AddRange(bookings);
        try
        {
            await _db.SaveChangesAsync();
        }
        catch (DbUpdateException)
        {
            return Conflict(new { error = "Место только что заняли" });
        }

        return CreatedAtAction(nameof(GetByCode), new { code = bookingCode }, new
        {
            bookingCode,
            sessionId = req.SessionId,
            seatIds = req.SeatIds,
            customerName = req.CustomerName,
            email = req.Email,
            phone = req.Phone,
            createdAt = DateTime.Now
        });
    }

    [HttpGet("code/{code}")]
    public async Task<IActionResult> GetByCode(string code)
    {
        var items = await _db.Bookings.AsNoTracking()
            .Include(b => b.Session!).ThenInclude(s => s.Event)
            .Include(b => b.Seat)
            .Where(b => b.BookingCode == code && !b.IsCancelled)
            .ToListAsync();

        if (!items.Any()) return NotFound();

        return Ok(new
        {
            code,
            eventTitle = items[0].Session?.Event?.Title,
            sessionStartTime = items[0].Session?.StartTime,
            hallName = items[0].Session?.HallName,
            customerName = items[0].CustomerName,
            email = items[0].Email,
            phone = items[0].Phone,
            seats = items.Select(i => new { i.Seat!.RowNumber, i.Seat.SeatNumber })
        });
    }
}