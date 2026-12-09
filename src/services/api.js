const RAW_API_URL = import.meta.env.VITE_API_URL?.replace(/\/$/, '') || 'http://localhost:5000';
const API_URL = RAW_API_URL.endsWith('/api') ? RAW_API_URL : `${RAW_API_URL}/api`;
export const BACKEND_BASE_URL = API_URL.replace(/\/api$/, '');

export function getToken() {
  return localStorage.getItem('agam_mustika_staff_token');
}

export async function apiFetch(endpoint, options = {}) {
  const token = getToken();
  const isFormData = options.body instanceof FormData;

  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));
  if (response.status === 401 && token && !endpoint.startsWith('/auth/login')) {
    // Session expired or invalidated (e.g. server restarted): sign in again.
    localStorage.removeItem('agam_mustika_staff_token');
    localStorage.removeItem('agam_mustika_staff_user');
    if (window.location.pathname.startsWith('/staff') && window.location.pathname !== '/staff/login') {
      window.location.assign('/staff/login');
    }
  }
  if (!response.ok) {
    throw new Error(data.message || `Request failed (${response.status})`);
  }
  return data;
}
