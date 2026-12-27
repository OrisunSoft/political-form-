const API_BASE = import.meta.env.VITE_API_URL || '';

export function getAdminToken() {
  return localStorage.getItem('ssf_admin_token') || '';
}

export function setAdminToken(token) {
  if (token) {
    localStorage.setItem('ssf_admin_token', token);
  } else {
    localStorage.removeItem('ssf_admin_token');
  }
}

export async function apiRequest(path, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (options.auth) {
    const token = getAdminToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error(
      'Backend API is not connected on this domain. Deploy the Node.js server or set VITE_API_URL.'
    );
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || 'Request failed');
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export async function downloadAdminExcel(queryParams = {}) {
  const token = getAdminToken();
  const params = new URLSearchParams();
  Object.entries(queryParams).forEach(([k, v]) => {
    if (v && v !== 'ALL') params.set(k, v);
  });

  const res = await fetch(`${API_BASE}/api/admin/export-excel?${params.toString()}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!res.ok) {
    throw new Error('Failed to export Excel file.');
  }

  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `swaraj-saarthi-registrations-${new Date().toISOString().slice(0, 10)}.xlsx`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
