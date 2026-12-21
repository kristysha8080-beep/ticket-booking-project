const API = "http://localhost:5026/api";

export async function getEvents(filters = {}) {
  const p = new URLSearchParams();
  if (filters.date) p.append("date", filters.date);
  if (filters.genre) p.append("genre", filters.genre);
  if (filters.ageRating) p.append("ageRating", filters.ageRating);
  const res = await fetch(`${API}/events?${p.toString()}`);
  return res.json();
}

export async function getEvent(id) {
  const res = await fetch(`${API}/events/${id}`);
  return res.json();
}

export async function getSeats(sessionId) {
  const res = await fetch(`${API}/sessions/${sessionId}/seats`);
  return res.json();
}

export async function createBooking(body) {
  const res = await fetch(`${API}/bookings`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}

export async function loginAdmin(username, password) {
  const res = await fetch(`${API}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, data };
}

export async function getAdminBookings(filters = {}, token = "") {
  const p = new URLSearchParams();
  if (filters.eventId) p.append("eventId", filters.eventId);
  if (filters.sessionId) p.append("sessionId", filters.sessionId);
  if (filters.date) p.append("date", filters.date);
  const res = await fetch(`${API}/admin/bookings?${p.toString()}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return res.json();
}

export async function cancelBooking(id, token) {
  await fetch(`${API}/admin/bookings/${id}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function createAdminEvent(body, token) {
  const res = await fetch(`${API}/admin/events`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  });
  return { ok: res.ok, data: await res.json().catch(() => ({})) };
}

export async function updateAdminEvent(id, body, token) {
  const res = await fetch(`${API}/admin/events/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  });
  return { ok: res.ok };
}

export async function deleteAdminEvent(id, token) {
  await fetch(`${API}/admin/events/${id}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function createAdminSession(body, token) {
  const res = await fetch(`${API}/admin/sessions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  });
  return { ok: res.ok, data: await res.json().catch(() => ({})) };
}

export async function updateAdminSession(id, body, token) {
  const res = await fetch(`${API}/admin/sessions/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  });
  return { ok: res.ok };
}

export async function deleteAdminSession(id, token) {
  await fetch(`${API}/admin/sessions/${id}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
}