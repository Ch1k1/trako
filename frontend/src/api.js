const API_BASE = '/api';

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
  });

  if (response.status === 204) return null;

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.error || 'Error en la solicitud');
    error.status = response.status;
    throw error;
  }
  return data;
}

export async function fetchCurrentUser() {
  const data = await request('/auth/me');
  return data.user;
}

export async function register(credentials) {
  const data = await request('/auth/register', {
    method: 'POST',
    body: JSON.stringify(credentials),
  });

  return data.user;
}

export async function login(credentials) {
  const data = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify(credentials),
  });

  return data.user;
}

export function logout() {
  return request('/auth/logout', { method: 'POST' });
}

export function fetchPortfolio() {
  return request('/portfolio');
}

export function createHolding(holding) {
  return request('/holdings', {
    method: 'POST',
    body: JSON.stringify(holding),
  });
}

export function updateHolding(id, holding) {
  return request(`/holdings/${id}`, {
    method: 'PUT',
    body: JSON.stringify(holding),
  });
}

export function sellHolding(id, data) {
  return request(`/holdings/${id}/sell`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export function deleteHolding(id) {
  return request(`/holdings/${id}`, { method: 'DELETE' });
}
