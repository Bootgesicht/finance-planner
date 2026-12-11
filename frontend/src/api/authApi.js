import { apiRequest, setCsrfToken } from './apiClient'

async function refreshCsrfToken() {
    const csrf = await apiRequest('/auth/csrf', { skipUnauthorizedEvent: true })
    setCsrfToken(csrf.token, csrf.headerName)
}

export async function login(username, password) {
    await refreshCsrfToken()
    const user = await apiRequest('/auth/login', {
        method: 'POST',
        json: { username, password },
        skipUnauthorizedEvent: true
    })
    await refreshCsrfToken()
    return user
}

export async function logout() {
    await apiRequest('/auth/logout', { method: 'POST' })
    setCsrfToken(null)
}

export async function bootstrapAuthentication() {
    await refreshCsrfToken()
    try {
        return await apiRequest('/auth/me', { skipUnauthorizedEvent: true })
    } catch (error) {
        if (error.status === 401) return null
        throw error
    }
}
