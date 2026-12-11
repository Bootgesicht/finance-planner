import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiRequest } from './apiClient'
import { getDescriptionSuggestions } from './entryApi'

vi.mock('./apiClient', () => ({ apiRequest: vi.fn() }))

describe('description suggestion API', () => {
    beforeEach(() => vi.clearAllMocks())

    it('encodes the trimmed query and passes the cancellation signal to the existing client', async () => {
        const controller = new AbortController()
        apiRequest.mockResolvedValue([])

        await getDescriptionSuggestions(' Re & % ', { signal: controller.signal })

        expect(apiRequest).toHaveBeenCalledExactlyOnceWith('/entries/description-suggestions?q=Re+%26+%25', {
            signal: controller.signal
        })
    })
})
