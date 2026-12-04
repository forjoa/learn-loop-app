import { ReactNode } from 'react'
import { act, renderHook, waitFor } from '@testing-library/react-native'
import * as SecureStore from 'expo-secure-store'
import { AuthProvider, useAuth } from './useAuth'

jest.mock('expo-secure-store', () => {
    const store = new Map<string, string>()
    return {
        __store: store,
        getItemAsync: jest.fn(async (key: string) => store.get(key) ?? null),
        setItemAsync: jest.fn(async (key: string, value: string) => void store.set(key, value)),
        deleteItemAsync: jest.fn(async (key: string) => void store.delete(key)),
    }
})

const store = (SecureStore as unknown as { __store: Map<string, string> }).__store
const user = { id: 'u1', name: 'Ada', email: 'ada@example.com' }
const wrapper = ({ children }: { children: ReactNode }) => <AuthProvider>{children}</AuthProvider>

function respond(status: number, body: unknown, json = true) {
    return {
        ok: status >= 200 && status < 300,
        status,
        json: json ? async () => body : async () => { throw new SyntaxError('Unexpected token <') },
    } as unknown as Response
}

async function renderAuth() {
    const hook = await renderHook(() => useAuth(), { wrapper })
    await waitFor(() => expect(hook.result.current.loading).toBe(false))
    return hook
}

beforeEach(() => {
    store.clear()
    globalThis.fetch = jest.fn()
})

describe('restoring the session on launch', () => {
    it('stays logged out without a stored token', async () => {
        const { result } = await renderAuth()

        expect(result.current.user).toBeNull()
        expect(globalThis.fetch).not.toHaveBeenCalled()
    })

    it('restores the user from /auth/me and refreshes the cache', async () => {
        store.set('authToken', 't1')
        ;(globalThis.fetch as jest.Mock).mockResolvedValue(respond(200, { success: true, data: { exists: true, user } }))

        const { result } = await renderAuth()

        expect(result.current.user).toEqual(user)
        expect(JSON.parse(store.get('authUser')!)).toEqual(user)
    })

    it('ends the session when the server rejects the token', async () => {
        store.set('authToken', 'expired')
        store.set('authUser', JSON.stringify(user))
        ;(globalThis.fetch as jest.Mock).mockResolvedValue(respond(401, { success: false, message: 'Invalid token' }))

        const { result } = await renderAuth()

        expect(result.current.user).toBeNull()
        expect(store.has('authToken')).toBe(false)
        expect(store.has('authUser')).toBe(false)
    })

    it('keeps the session when the backend is still waking up (non-JSON 502)', async () => {
        store.set('authToken', 't1')
        store.set('authUser', JSON.stringify(user))
        ;(globalThis.fetch as jest.Mock).mockResolvedValue(respond(502, null, false))

        const { result } = await renderAuth()

        expect(result.current.user).toEqual(user)
        expect(store.get('authToken')).toBe('t1')
    })

    it('keeps the session when offline', async () => {
        store.set('authToken', 't1')
        store.set('authUser', JSON.stringify(user))
        ;(globalThis.fetch as jest.Mock).mockRejectedValue(new TypeError('Network request failed'))

        const { result } = await renderAuth()

        expect(result.current.user).toEqual(user)
        expect(store.get('authToken')).toBe('t1')
    })
})

describe('login and logout', () => {
    it('stores the token and user on login', async () => {
        const { result } = await renderAuth()
        ;(globalThis.fetch as jest.Mock).mockResolvedValue(respond(200, { token: 't2', user }))

        let outcome: Awaited<ReturnType<typeof result.current.login>> | undefined
        await act(async () => {
            outcome = await result.current.login('ada@example.com', 'pw')
        })

        expect(outcome).toEqual({ success: true })
        expect(result.current.user).toEqual(user)
        expect(store.get('authToken')).toBe('t2')
    })

    it('shows the server message for a rejected login', async () => {
        const { result } = await renderAuth()
        ;(globalThis.fetch as jest.Mock).mockResolvedValue(respond(401, { message: 'Wrong password' }))

        let outcome: Awaited<ReturnType<typeof result.current.login>> | undefined
        await act(async () => {
            outcome = await result.current.login('ada@example.com', 'bad')
        })

        expect(outcome).toEqual({ success: false, error: 'Wrong password' })
    })

    it('explains a cold start instead of showing a JSON parse error', async () => {
        const { result } = await renderAuth()
        ;(globalThis.fetch as jest.Mock).mockResolvedValue(respond(503, null, false))

        let outcome: Awaited<ReturnType<typeof result.current.login>> | undefined
        await act(async () => {
            outcome = await result.current.login('ada@example.com', 'pw')
        })

        expect(outcome?.error).toMatch(/starting up/)
    })

    it('clears the token and the cached user on logout', async () => {
        store.set('authToken', 't1')
        ;(globalThis.fetch as jest.Mock).mockResolvedValue(respond(200, { data: { user } }))
        const { result } = await renderAuth()

        await act(async () => {
            await result.current.logout()
        })

        expect(result.current.user).toBeNull()
        expect(store.size).toBe(0)
    })
})
