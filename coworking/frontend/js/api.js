// ============================================
// API SERVICE - Gọi backend từ frontend
// ============================================

const API_BASE = `${window.location.origin}/api`;

const api = {
  // ---- Spaces ----
  async getSpaces(filters = {}) {
    const params = new URLSearchParams(filters).toString();
    const res = await fetch(`${API_BASE}/spaces${params ? '?' + params : ''}`);
    return res.json();
  },
  async getSpace(id) {
    const res = await fetch(`${API_BASE}/spaces/${id}`);
    return res.json();
  },
  async createSpace(data) {
    const res = await fetch(`${API_BASE}/spaces`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return res.json();
  },
  async updateSpace(id, data) {
    const res = await fetch(`${API_BASE}/spaces/${id}`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return res.json();
  },
  async deleteSpace(id) {
    const res = await fetch(`${API_BASE}/spaces/${id}`, { method: 'DELETE' });
    return res.json();
  },

  // ---- Bookings ----
  async getBookings(email = null) {
    const url = email ? `${API_BASE}/bookings?email=${encodeURIComponent(email)}` : `${API_BASE}/bookings`;
    const res = await fetch(url);
    return res.json();
  },
  async createBooking(data) {
    const res = await fetch(`${API_BASE}/bookings`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return res.json();
  },
  async cancelBooking(id) {
    const res = await fetch(`${API_BASE}/bookings/${id}/cancel`, { method: 'PUT' });
    return res.json();
  },
  async submitReview(id, data) {
    const res = await fetch(`${API_BASE}/bookings/${id}/review`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return res.json();
  },
  async deleteBooking(id) {
    const res = await fetch(`${API_BASE}/bookings/${id}`, { method: 'DELETE' });
    return res.json();
  },

  // ---- Auth ----
  async login(email, password) {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    return res.json();
  },
  async register(data) {
    const res = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return res.json();
  },

  // ---- Users (Admin only) ----
  async getUsers() {
    const res = await fetch(`${API_BASE}/users`);
    return res.json();
  },
  async updateUser(id, data) {
    const res = await fetch(`${API_BASE}/users/${id}`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return res.json();
  },
  async deleteUser(id) {
    const res = await fetch(`${API_BASE}/users/${id}`, { method: 'DELETE' });
    return res.json();
  }
};
