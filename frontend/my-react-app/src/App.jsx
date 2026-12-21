import React, { useEffect, useMemo, useState } from "react";
import {
  getEvents, getEvent, getSeats, createBooking,
  loginAdmin, getAdminBookings, cancelBooking,
  createAdminEvent, updateAdminEvent, deleteAdminEvent,
  createAdminSession, updateAdminSession, deleteAdminSession,
} from "./api";

export default function App() {
  const [route, setRoute] = useState({ page: "list" });
  const [events, setEvents] = useState([]);
  const [filters, setFilters] = useState({ date: "", genre: "", ageRating: "" });
  const [loading, setLoading] = useState(false);

  const loadEvents = async (f = filters) => {
    setLoading(true);
    const data = await getEvents(f);
    setEvents(Array.isArray(data) ? data : []);
    setLoading(false);
  };

  useEffect(() => { loadEvents(); }, []);

  const genres = useMemo(
    () => [...new Set(events.map(e => e.genre))].filter(Boolean),
    [events]
  );

  return (
    <div className="container">
      <header className="topbar">
        <h1 className="logo">Афиша</h1>
        <nav className="topnav">
          <button className="navlink" onClick={() => setRoute({ page: "admin" })}>
            Админка
          </button>
        </nav>
      </header>

      {route.page === "list" && (
        <EventList
          events={events}
          loading={loading}
          filters={filters}
          setFilters={setFilters}
          genres={genres}
          onFilter={() => loadEvents(filters)}
          onOpen={(id) => setRoute({ page: "event", eventId: id })}
        />
      )}

      {route.page === "event" && (
        <EventDetails
          eventId={route.eventId}
          onBack={() => setRoute({ page: "list" })}
          onPickSession={(sessionId) => setRoute({ page: "hall", sessionId })}
        />
      )}

      {route.page === "hall" && (
        <Hall
          sessionId={route.sessionId}
          onBack={() => setRoute({ page: "list" })}
        />
      )}

      {route.page === "admin" && (
        <Admin onBack={() => setRoute({ page: "list" })} />
      )}
    </div>
  );
}

function formatDateTime(dateStr) {
  return new Date(dateStr).toLocaleString("ru-RU", {
    day: "2-digit", month: "2-digit", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
}

function Field({ label, children }) {
  return (
    <div>
      {label && <label>{label}</label>}
      {children}
    </div>
  );
}

function EventList({ events, loading, filters, setFilters, genres, onFilter, onOpen }) {
  return (
    <div>
      <div className="filters">
        <Field label="Дата">
          <input type="date" value={filters.date}
            onChange={e => setFilters({ ...filters, date: e.target.value })} />
        </Field>
        <Field label="Жанр">
          <select value={filters.genre}
            onChange={e => setFilters({ ...filters, genre: e.target.value })}>
            <option value="">Все</option>
            {genres.map(g => <option key={g} value={g}>{g}</option>)}
          </select>
        </Field>
        <Field label="Возраст">
          <select value={filters.ageRating}
            onChange={e => setFilters({ ...filters, ageRating: e.target.value })}>
            <option value="">Любой</option>
            {["0+","6+","12+","16+","18+"].map(a => <option key={a} value={a}>{a}</option>)}
          </select>
        </Field>
        <div className="filter-apply">
          <button className="primary" onClick={onFilter}>Применить</button>
        </div>
      </div>

      {loading && <p>Загрузка...</p>}
      {!loading && !events.length && <p>Мероприятий не найдено.</p>}

      {events.map(ev => (
        <div key={ev.id} className="card">
          <h3>{ev.title}</h3>
          <p>{ev.description}</p>
          <p><b>{ev.genre}</b> · {ev.ageRating} · {ev.durationMinutes} мин · {ev.venue}</p>
          <button className="primary" onClick={() => onOpen(ev.id)}>Выбрать сеанс</button>
        </div>
      ))}
    </div>
  );
}

function EventDetails({ eventId, onBack, onPickSession }) {
  const [ev, setEv] = useState(null);
  useEffect(() => { getEvent(eventId).then(setEv); }, [eventId]);
  if (!ev || !ev.title) return <p>Загрузка...</p>;

  const sessions = ev.sessions || ev.Sessions || [];
  return (
    <div>
      <button onClick={onBack}>← Назад к афише</button>
      <div className="card" style={{ marginTop: 12 }}>
        <h2>{ev.title}</h2>
        <p>{ev.description}</p>
        <p><b>Жанр:</b> {ev.genre} · <b>Рейтинг:</b> {ev.ageRating} · <b>Длительность:</b> {ev.durationMinutes} мин</p>
        <p><b>Площадка:</b> {ev.venue}</p>
        <h3>Сеансы</h3>
        {!sessions.length && <p>Сеансов пока нет.</p>}
        {sessions.map(s => (
          <div key={s.id} style={{ marginBottom: 8 }}>
            <button className="primary" onClick={() => onPickSession(s.id)}>
              {formatDateTime(s.startTime)} — {s.hallName}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

function Hall({ sessionId, onBack }) {
  const [data, setData] = useState(null);
  const [selected, setSelected] = useState([]);
  const [form, setForm] = useState({ customerName: "", email: "", phone: "" });
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => { getSeats(sessionId).then(setData); }, [sessionId]);
  if (!data || !data.seats) return <p>Загрузка...</p>;

  const rows = [...new Set(data.seats.map(s => s.rowNumber))].sort((a, b) => a - b);

  const toggleSeat = (seat) => {
    if (seat.isOccupied) return;
    setSelected(prev => {
      if (prev.includes(seat.id)) return prev.filter(x => x !== seat.id);
      if (prev.length >= 5) { alert("Максимум 5 мест"); return prev; }
      return [...prev, seat.id];
    });
  };

  const submit = async () => {
    setError(""); setResult(null);
    const resp = await createBooking({ sessionId: Number(sessionId), seatIds: selected, ...form });
    if (!resp.ok) {
      setError(resp.data.error || "Ошибка бронирования");
    } else {
      setResult(resp.data); setSelected([]);
    }
    setData(await getSeats(sessionId));
  };

  return (
    <div>
      <button onClick={onBack}>← Назад</button>
      <div className="card" style={{ marginTop: 12 }}>
        <h2>Зал: {data.hallName}</h2>
        <p>Сеанс: {formatDateTime(data.sessionStartTime)}</p>

        <div className="hall-scroll">
          {rows.map(r => (
            <div key={r} className="seat-row">
              <div className="row-label">{r}</div>
              {data.seats.filter(s => s.rowNumber === r).map(seat => {
                const cls = seat.isOccupied ? "seat occupied"
                  : selected.includes(seat.id) ? "seat selected" : "seat";
                return (
                  <div key={seat.id} className={cls} onClick={() => toggleSeat(seat)}>
                    {seat.seatNumber}
                  </div>
                );
              })}
            </div>
          ))}
        </div>

        <p>Выбрано мест: {selected.length} / 5</p>
        <div style={{ maxWidth: 400 }}>
          <input placeholder="Имя" value={form.customerName}
            onChange={e => setForm({ ...form, customerName: e.target.value })} />
          <input placeholder="Email" value={form.email}
            onChange={e => setForm({ ...form, email: e.target.value })} />
          <input placeholder="Телефон" value={form.phone}
            onChange={e => setForm({ ...form, phone: e.target.value })} />
          <button className="primary" disabled={!selected.length} onClick={submit}>
            Забронировать
          </button>
        </div>

        {error && <div className="error" style={{ marginTop: 12 }}>{error}</div>}
        {result && (
          <div className="success" style={{ marginTop: 12 }}>
            <h3>Бронирование оформлено!</h3>
            <p><b>Код брони:</b> {result.bookingCode}</p>
            <p><b>Имя:</b> {result.customerName}</p>
            <p><b>Email:</b> {result.email} · <b>Телефон:</b> {result.phone}</p>
            <p><b>Мест:</b> {result.seatIds.length}</p>
          </div>
        )}
      </div>
    </div>
  );
}

function Admin({ onBack }) {
  const [token, setToken] = useState(localStorage.getItem("adminToken") || "");
  const [loginForm, setLoginForm] = useState({ username: "", password: "" });
  const [loginError, setLoginError] = useState("");
  const [tab, setTab] = useState("bookings");

  const handleLogin = async () => {
    setLoginError("");
    const res = await loginAdmin(loginForm.username, loginForm.password);
    if (!res.ok) { setLoginError(res.data.error || "Ошибка входа"); return; }
    setToken(res.data.token);
    localStorage.setItem("adminToken", res.data.token);
  };

  const logout = () => {
    setToken("");
    localStorage.removeItem("adminToken");
  };

  if (!token) {
    return (
      <div className="card">
        <h2>Вход администратора</h2>
        <div style={{ maxWidth: 300 }}>
          <input placeholder="Логин" value={loginForm.username}
            onChange={e => setLoginForm({ ...loginForm, username: e.target.value })} />
          <input type="password" placeholder="Пароль" value={loginForm.password}
            onChange={e => setLoginForm({ ...loginForm, password: e.target.value })} />
          <button className="primary" onClick={handleLogin}>Войти</button>
        </div>
        {loginError && <div className="error" style={{ marginTop: 12 }}>{loginError}</div>}
        <button onClick={onBack} style={{ marginTop: 12 }}>← К афише</button>
      </div>
    );
  }

  return (
    <div>
      <button onClick={onBack}>← К афише</button>{" "}
      <button className="danger" onClick={logout}>Выйти</button>

      <div style={{ marginTop: 12, marginBottom: 12 }}>
        <button className={tab === "bookings" ? "primary" : ""} onClick={() => setTab("bookings")}>Бронирования</button>{" "}
        <button className={tab === "events" ? "primary" : ""} onClick={() => setTab("events")}>Мероприятия</button>
      </div>

      {tab === "bookings" && <AdminBookings token={token} />}
      {tab === "events" && <AdminEvents token={token} />}
    </div>
  );
}

function AdminBookings({ token }) {
  const [items, setItems] = useState([]);
  const [filters, setFilters] = useState({ eventId: "", sessionId: "", date: "" });

  const load = async (f = filters) => {
    const data = await getAdminBookings(f, token);
    setItems(Array.isArray(data) ? data : []);
  };

  useEffect(() => { load(); }, []);

  const cancel = async (id) => {
    if (!window.confirm("Отменить бронирование?")) return;
    await cancelBooking(id, token);
    await load();
  };

  return (
    <div>
      <div className="filters">
        <Field label="ID мероприятия">
          <input type="number" value={filters.eventId}
            onChange={e => setFilters({ ...filters, eventId: e.target.value })} />
        </Field>
        <Field label="ID сеанса">
          <input type="number" value={filters.sessionId}
            onChange={e => setFilters({ ...filters, sessionId: e.target.value })} />
        </Field>
        <Field label="Дата создания">
          <input type="date" value={filters.date}
            onChange={e => setFilters({ ...filters, date: e.target.value })} />
        </Field>
        <div className="filter-apply">
          <button className="primary" onClick={() => load(filters)}>Применить</button>
        </div>
      </div>

      {!items.length && <p>Бронирований не найдено.</p>}

      {items.map(b => (
        <div key={b.id} className="card">
          <div className="admin-row">
            <div>
              <b>{b.bookingCode}</b> · {b.eventTitle} · {b.hallName} · ряд {b.row}, место {b.seat}
              <div className="admin-meta">{b.customerName} · {b.email} · {b.phone}</div>
              <div className="admin-meta">
                Создано: {formatDateTime(b.createdAt)}{b.isCancelled ? " · ОТМЕНЕНО" : ""}
              </div>
            </div>
            <div>
              {!b.isCancelled && (
                <button className="danger" onClick={() => cancel(b.id)}>Отменить</button>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function AdminEvents({ token }) {
  const [events, setEvents] = useState([]);
  const [form, setForm] = useState({
    title: "", description: "", durationMinutes: 90,
    ageRating: "12+", genre: "", venue: "", posterUrl: ""
  });
  const [editingId, setEditingId] = useState(null);
  const [sessionForm, setSessionForm] = useState({ eventId: "", startTime: "", hallName: "Зал 1" });
  const [sessions, setSessions] = useState([]);
  const [msg, setMsg] = useState("");

  const loadEvents = async () => {
    const data = await getEvents();
    setEvents(Array.isArray(data) ? data : []);
  };

  const loadAllSessions = async () => {
    const list = Array.isArray(events) ? events : [];
    const result = [];
    for (const ev of list) {
      const full = await getEvent(ev.id);
      const ss = full.sessions || full.Sessions || [];
      ss.forEach(s => result.push({ ...s, eventTitle: ev.title }));
    }
    setSessions(result);
  };

  useEffect(() => { loadEvents(); }, []);

  useEffect(() => { if (events.length) loadAllSessions(); }, [events]);

  const saveEvent = async () => {
    if (editingId) {
      const res = await updateAdminEvent(editingId, form, token);
      setMsg(res.ok ? "Мероприятие изменено" : "Ошибка при изменении");
    } else {
      const res = await createAdminEvent(form, token);
      setMsg(res.ok ? "Мероприятие добавлено" : "Ошибка при добавлении");
    }
    setForm({ title: "", description: "", durationMinutes: 90, ageRating: "12+", genre: "", venue: "", posterUrl: "" });
    setEditingId(null);
    await loadEvents();
  };

  const editEvent = (ev) => {
    setEditingId(ev.id);
    setForm({
      title: ev.title, description: ev.description,
      durationMinutes: ev.durationMinutes, ageRating: ev.ageRating,
      genre: ev.genre, venue: ev.venue, posterUrl: ev.posterUrl || ""
    });
  };

  const removeEvent = async (id) => {
    if (!window.confirm("Удалить мероприятие?")) return;
    await deleteAdminEvent(id, token);
    await loadEvents();
  };

  const addSession = async () => {
    const res = await createAdminSession({
      eventId: Number(sessionForm.eventId),
      startTime: sessionForm.startTime,
      hallName: sessionForm.hallName,
    }, token);
    setMsg(res.ok ? "Сеанс добавлен" : "Ошибка при добавлении сеанса");
    if (res.ok) setSessionForm({ eventId: "", startTime: "", hallName: "Зал 1" });
    await loadAllSessions();
  };

  const removeSession = async (id) => {
    if (!window.confirm("Удалить сеанс?")) return;
    await deleteAdminSession(id, token);
    setMsg("Сеанс удалён");
    await loadAllSessions();
  };

  const editSessionTime = async (s) => {
    const newTime = prompt("Новое время (например, 2026-12-25 19:00):", s.startTime.slice(0, 16).replace("T", " "));
    if (!newTime) return;
    const res = await updateAdminSession(s.id, {
      eventId: s.eventId ?? s.eventId,
      startTime: newTime,
      hallName: s.hallName
    }, token);
    setMsg(res.ok ? "Сеанс изменён" : "Ошибка при изменении");
    await loadAllSessions();
  };

  return (
    <div>
      <div className="card">
        <h3>{editingId ? "Редактировать мероприятие" : "Добавить мероприятие"}</h3>
        <div style={{ maxWidth: 500 }}>
          <input placeholder="Название" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
          <input placeholder="Описание" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
          <input type="number" placeholder="Длительность (мин)" value={form.durationMinutes} onChange={e => setForm({ ...form, durationMinutes: Number(e.target.value) })} />
          <input placeholder="Возрастной рейтинг" value={form.ageRating} onChange={e => setForm({ ...form, ageRating: e.target.value })} />
          <input placeholder="Жанр" value={form.genre} onChange={e => setForm({ ...form, genre: e.target.value })} />
          <input placeholder="Площадка" value={form.venue} onChange={e => setForm({ ...form, venue: e.target.value })} />
          <button className="primary" onClick={saveEvent}>{editingId ? "Сохранить" : "Добавить"}</button>
          {editingId && (
            <button style={{ marginLeft: 8 }} onClick={() => { setEditingId(null); setForm({ title: "", description: "", durationMinutes: 90, ageRating: "12+", genre: "", venue: "", posterUrl: "" }); }}>Отмена</button>
          )}
        </div>
      </div>

      <div className="card">
        <h3>Добавить сеанс</h3>
        <div style={{ maxWidth: 500 }}>
          <input type="number" placeholder="ID мероприятия" value={sessionForm.eventId} onChange={e => setSessionForm({ ...sessionForm, eventId: e.target.value })} />
          <input type="datetime-local" value={sessionForm.startTime} onChange={e => setSessionForm({ ...sessionForm, startTime: e.target.value })} />
          <select value={sessionForm.hallName} onChange={e => setSessionForm({ ...sessionForm, hallName: e.target.value })}>
            <option value="Зал 1">Зал 1</option>
            <option value="Зал 2">Зал 2</option>
          </select>
          <button className="primary" onClick={addSession}>Добавить сеанс</button>
        </div>
      </div>

      {msg && <div className="success" style={{ marginBottom: 12 }}>{msg}</div>}

      <h3>Список мероприятий</h3>
      {events.map(ev => (
        <div key={ev.id} className="card">
          <div className="admin-row">
            <div><b>#{ev.id} {ev.title}</b> — {ev.genre}, {ev.ageRating}, {ev.durationMinutes} мин</div>
            <div>
              <button onClick={() => editEvent(ev)} style={{ marginRight: 8 }}>Редактировать</button>
              <button className="danger" onClick={() => removeEvent(ev.id)}>Удалить</button>
            </div>
          </div>
        </div>
      ))}

      <h3>Список сеансов</h3>
      {sessions.map(s => (
        <div key={s.id} className="card">
          <div className="admin-row">
            <div>
              <b>#{s.id}</b> — {s.eventTitle} · {formatDateTime(s.startTime)} · {s.hallName}
            </div>
            <div>
              <button onClick={() => editSessionTime(s)} style={{ marginRight: 8 }}>Изменить время</button>
              <button className="danger" onClick={() => removeSession(s.id)}>Удалить</button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}