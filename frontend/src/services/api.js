const API_BASE_URL = (
    import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api'
).replace(/\/$/, '');

async function request(endpoint, options = {}) {
    const path = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
    const url = `${API_BASE_URL}${path}`;
    const isFormData = options.body instanceof FormData;
    const headers = {
        ...(!isFormData && { 'Content-Type': 'application/json' }),
        ...(options.headers || {}),
    }
    const config = {
        ...options,
        headers,
        credentials: 'include',
    };

    if (config.body && !isFormData && typeof config.body !== 'string') {
        config.body = JSON.stringify(config.body);
    }

    let response;
    try {
        response = await fetch(url, config);
    } catch {
        throw{
            status: 0,
            message: 'Gagal terhubung ke server. Periksa koneksi atau pastikan backend PHP menyala.',
            errors: null
        };
    }

    const contentType = response.headers.get('Content-Type') || '';
    const data = contentType.includes('application/json') ? await response.json() : null;

    if (!response.ok || (data && data.status && data.status === false)) {
        throw {
            status: response.status,
            message: data?.message || 'Terjadi kesalahan (HTTP ${response.status})',
            errors: data?.errors || null,
        };
    }

    return data;
}

export const api = {
    get: (endpoint, options) => request(endpoint, { method: 'GET' }),
    post: (endpoint, body) => request(endpoint, { method: 'POST', body }),
    put: (endpoint, body) => request(endpoint, { method: 'PUT', body }),
    delete: (endpoint) => request(endpoint, { method: 'DELETE' }),
};

export default api;