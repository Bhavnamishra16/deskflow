/**
 * DeskFlow API client
 * All requests go through this module.
 */

const BASE_URL = import.meta.env.VITE_API_URL || '/api';

async function request(path, options = {}) {
  const url = `${BASE_URL}${path}`;
  const config = {
    headers: { 
      'Content-Type': 'application/json',
      'Bypass-Tunnel-Reminder': 'true'
    },
    ...options,
  };

  let res;
  try {
    res = await fetch(url, config);
  } catch (err) {
    throw new Error('Network error — is the backend server running?');
  }

  const text = await res.text();
  let data = {};
  
  try {
    if (text) data = JSON.parse(text);
  } catch (parseErr) {
    // Not JSON (could be a Vite 504 gateway timeout HTML page)
  }

  if (!res.ok) {
    // Normalise error shape
    let fallbackMsg = `HTTP ${res.status} — The backend might be offline.`;
    if (text && text.length < 100) fallbackMsg = text;

    const msg =
      data?.errors?.join(', ') ||
      data?.error ||
      data?.message ||
      fallbackMsg;
      
    const err = new Error(msg);
    err.status = res.status;
    err.data = data;
    throw err;
  }

  return data;
}

// ── Tickets ───────────────────────────────────────────────────────────────────

export async function fetchTickets(filters = {}) {
  const params = new URLSearchParams();
  if (filters.status)  params.set('status',   filters.status);
  if (filters.priority) params.set('priority', filters.priority);
  if (filters.breached) params.set('breached', 'true');
  const qs = params.toString() ? `?${params}` : '';
  const data = await request(`/tickets${qs}`);
  return data.data;
}

export async function createTicket(payload) {
  const data = await request('/tickets', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return data.data;
}

export async function updateTicket(id, payload) {
  const data = await request(`/tickets/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  return data.data;
}

export async function deleteTicket(id) {
  const data = await request(`/tickets/${id}`, { method: 'DELETE' });
  return data.data;
}

export async function fetchStats() {
  const data = await request('/tickets/stats');
  return data.data;
}
