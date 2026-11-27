// One small helper for every call to the backend.

// Empty in development (the Vite proxy forwards /api). Set VITE_API_URL when the API is hosted elsewhere.
// A slash at the end of the address is removed, so "https://api.example.com/" also works.
export const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

// The login token is kept in localStorage so the user stays logged in after a page refresh.
export function getToken() {
  return localStorage.getItem('token');
}
export function setToken(token) {
  if (token) localStorage.setItem('token', token);
  else localStorage.removeItem('token');
}

// api('/shipments')                                  -> GET
// api('/shipments', { method: 'POST', body: {...} }) -> POST with JSON
// Returns the JSON response, or throws an Error with the server's message.
export async function api(path, { method = 'GET', body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(`${API_URL}/api${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error('Cannot reach the server. Please check that it is running.');
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const error = new Error(data.error || 'Something went wrong');
    error.status = res.status;
    throw error;
  }
  return data;
}
