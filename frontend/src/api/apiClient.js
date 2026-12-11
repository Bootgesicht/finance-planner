const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080'

let csrfToken = null
let csrfHeaderName = 'X-XSRF-TOKEN'

export function setCsrfToken(token, headerName = 'X-XSRF-TOKEN') {
    csrfToken = token
    csrfHeaderName = headerName
}

export async function apiRequest(path, options = {}) {
    const { skipUnauthorizedEvent = false, json, ...fetchOptions } = options
    const method = (fetchOptions.method || 'GET').toUpperCase()
    const isMutation = !['GET', 'HEAD', 'OPTIONS'].includes(method)
    const headers = new Headers(fetchOptions.headers || {})

    if (json !== undefined) {
        headers.set('Content-Type', 'application/json')
        fetchOptions.body = JSON.stringify(json)
    }

    if (isMutation && csrfToken) {
        headers.set(csrfHeaderName, csrfToken)
    }

    let response
    try {
        response = await fetch(`${API_BASE_URL}${path}`, {
            ...fetchOptions,
            headers,
            credentials: 'include'
        })
    } catch (cause) {
        if (cause.name === 'AbortError') throw cause
        throw new Error(isMutation ? 'Keine Bestätigung vom Backend erhalten.' : 'Das Backend ist nicht erreichbar.', { cause })
    }

    if (!response.ok) {
        let message = 'Die Anfrage ist fehlgeschlagen.'
        try {
            const error = await response.json()
            message = error.detail || error.message || message
        } catch {
            // Keep the fallback for responses without a JSON body.
        }

        if (response.status === 401 && !skipUnauthorizedEvent) {
            window.dispatchEvent(new Event('financeplanner:unauthorized'))
        }

        const requestError = new Error(message)
        requestError.status = response.status
        throw requestError
    }

    if (response.status === 204) return undefined
    try {
        const responseText = await response.text()
        return responseText ? JSON.parse(responseText) : undefined
    } catch (cause) {
        if (cause.name === 'AbortError') throw cause
        throw new Error('Die Antwort des Backends konnte nicht gelesen werden.', { cause })
    }
}
