import { afterEach, describe, expect, it, vi } from 'vitest'
import { apiRequest, setCsrfToken } from './apiClient'
import { logout } from './authApi'

describe('logout', () => {
    afterEach(() => {
        vi.restoreAllMocks()
        setCsrfToken(null)
    })

    it('completes when the server ends the session and discards the old CSRF token', async () => {
        setCsrfToken('session-token')
        const fetch = vi.spyOn(globalThis, 'fetch')
            .mockResolvedValueOnce(new Response(null, { status: 204 }))
            .mockRejectedValueOnce(new Error('offline'))

        await logout()
        expect(fetch).toHaveBeenCalledTimes(1)
        expect(fetch.mock.calls[0][1].headers.get('X-XSRF-TOKEN')).toBe('session-token')
        await expect(apiRequest('/entries', { method: 'POST' })).rejects.toThrow()
        expect(fetch.mock.calls[1][1].headers.has('X-XSRF-TOKEN')).toBe(false)
    })
})
