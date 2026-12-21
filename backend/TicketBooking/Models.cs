namespace TicketBooking;

public class Event
{
    public int Id { get; set; }
    public string Title { get; set; } = "";
    public string Description { get; set; } = "";
    public int DurationMinutes { get; set; }
    public string AgeRating { get; set; } = "";
    public string Genre { get; set; } = "";
    public string Venue { get; set; } = "";
    public string PosterUrl { get; set; } = "";
    public List<Session> Sessions { get; set; } = new();
}

public class Session
{
    public int Id { get; set; }
    public int EventId { get; set; }
    public DateTime StartTime { get; set; }
    public string HallName { get; set; } = "";
    public Event? Event { get; set; }
}

public class Seat
{
    public int Id { get; set; }
    public string HallName { get; set; } = "";
    public int RowNumber { get; set; }
    public int SeatNumber { get; set; }
}

public class Booking
{
    public int Id { get; set; }
    public int SessionId { get; set; }
    public int SeatId { get; set; }
    public string CustomerName { get; set; } = "";
    public string Email { get; set; } = "";
    public string Phone { get; set; } = "";
    public string BookingCode { get; set; } = "";
    public DateTime CreatedAt { get; set; }
    public bool IsCancelled { get; set; }
    public Session? Session { get; set; }
    public Seat? Seat { get; set; }
}