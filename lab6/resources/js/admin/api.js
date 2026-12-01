export class ApiError extends Error {
    constructor(message, status, errors = {}) {
        super(message);
        this.name = 'ApiError';
        this.status = status;
        this.errors = errors;
    }
}

export async function requestJson(url, signal) {
    const response = await fetch(url, {
        headers: { Accept: 'application/json' },
        signal,
    });
    if (!response.ok) {
        throw new Error(`Сервер повернув статус ${response.status}.`);
    }
    return response.json();
}

export async function mutateJson(url, { method = 'POST', body, signal } = {}) {
    const headers = { Accept: 'application/json' };
    if (body !== undefined) {
        headers['Content-Type'] = 'application/json';
    }

    const response = await fetch(url, {
        method,
        headers,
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
