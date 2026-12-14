export class ApiError extends Error {
    constructor(message, status, errors = {}) {
        super(message);
        this.name = 'ApiError';
        this.status = status;
        this.errors = errors;
    }
}

function getCsrfToken() {
    const meta = document.querySelector('meta[name="csrf-token"]');
    return meta ? meta.getAttribute('content') : '';
}

export async function requestJson(url, signal) {
    const response = await fetch(url, {
        headers: { Accept: 'application/json' },
        credentials: 'same-origin',
        signal,
    });
    if (!response.ok) {
        let payload = null;
        try {
            payload = await response.json();
        } catch {
            payload = null;
        }
        const message = payload?.message || `Сервер повернув статус ${response.status}.`;
        const errors = payload?.errors && typeof payload.errors === 'object' ? payload.errors : {};
        throw new ApiError(message, response.status, errors);
    }
    return response.json();
}

export async function mutateJson(url, { method = 'POST', body, signal } = {}) {
    const headers = { Accept: 'application/json' };
    if (body !== undefined) {
        headers['Content-Type'] = 'application/json';
    }
    const csrfToken = getCsrfToken();
    if (csrfToken) {
        headers['X-CSRF-TOKEN'] = csrfToken;
    }

    const response = await fetch(url, {
        method,
        headers,
        credentials: 'same-origin',
        body: body !== undefined ? JSON.stringify(body) : undefined,
        signal,
    });

    if (response.status === 204) {
        return null;
    }

    let payload = null;
    try {
        payload = await response.json();
    } catch {
        payload = null;
    }

    if (!response.ok) {
        const message = payload?.message || `Сервер повернув статус ${response.status}.`;
        const errors = payload?.errors && typeof payload.errors === 'object' ? payload.errors : {};
        throw new ApiError(message, response.status, errors);
    }

    return payload;
}