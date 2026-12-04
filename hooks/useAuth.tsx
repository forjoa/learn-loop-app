import { createContext, ReactNode, useContext, useEffect, useState } from 'react'
import * as SecureStore from 'expo-secure-store'
import { API_URL } from '@/constants/config'
import { User } from '@/lib/interfaces'

interface AuthContextValue {
    user: User | null
    loading: boolean
    error: string | null
    login: (email: string, password: string) => Promise<{ success: boolean, error?: string }>
    register: (name: string, email: string, password: string, role: string, photo: string) => Promise<{ success: boolean, error?: string }>
    logout: () => Promise<void>
    updateUser: (patch: Partial<User>) => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

async function readCachedUser(): Promise<User | null> {
    try {
        const raw = await SecureStore.getItemAsync('authUser')
        return raw ? (JSON.parse(raw) as User) : null
    } catch {
        return null
    }
}

/** Error responses are not always JSON (a gateway page while the server starts) */
async function errorMessage(response: Response, fallback: string): Promise<string> {
    try {
        const body = await response.json()
        return body?.message || fallback
    } catch {
        return response.status >= 500
            ? 'The server is starting up. Please try again in a minute.'
            : `${fallback} (HTTP ${response.status})`
    }
}

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<User | null>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    const clearSession = async () => {
        await SecureStore.deleteItemAsync('authToken')
        await SecureStore.deleteItemAsync('authUser')
        setUser(null)
    }

    useEffect(() => {
        const loadUser = async () => {
            const token = await SecureStore.getItemAsync('authToken').catch(() => null)
            if (!token) {
                setLoading(false)
                return
            }
            try {
                const response = await fetch(`${API_URL}/auth/me/${token}`)
                // Only the server saying "this token is not valid" ends the session
                if (response.status === 401 || response.status === 403) {
                    await clearSession()
                    return
                }
                const data = response.ok ? await response.json() : null
                const freshUser: User | undefined = data?.['data']?.['user']
                if (freshUser) {
                    setUser(freshUser)
                    await SecureStore.setItemAsync('authUser', JSON.stringify(freshUser))
                    return
                }
                throw new Error(`Unexpected /auth/me response (HTTP ${response.status})`)
            } catch {
                // Offline, or the backend is still waking up (Render's free plan takes ~1 min):
                // keep the session and show the last known user instead of logging out
                setUser(await readCachedUser())
            } finally {
                setLoading(false)
            }
        }

        loadUser()
    }, [])

    const login = async (email: string, password: string) => {
        try {
            setLoading(true)
            const response = await fetch(`${API_URL}/auth/login`, {
                method: 'POST',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify({email, password}),
            })

            if (!response.ok) {
                throw new Error(await errorMessage(response, 'Login failed'))
            }

            const data = await response.json()
            await SecureStore.setItemAsync('authToken', data.token)
            await SecureStore.setItemAsync('authUser', JSON.stringify(data.user))
            setUser(data.user)

            return {success: true}
        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : 'Error desconocido'
            setError(errorMessage)
            return {success: false, error: errorMessage}
        } finally {
            setLoading(false)
        }
    }

    const register = async (name: string, email: string, password: string, role: string, photo: string) => {
        try {
            setLoading(true)
            setError(null)

            const response = await fetch(`${API_URL}/auth/register`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({name, email, password, role, photo}),
            })

            if (!response.ok) {
                throw new Error(await errorMessage(response, 'Registration failed'))
            }

            await response.json()
            return {success: true}
        } catch (err) {
            console.error(err)
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred'
            setError(errorMessage)
            return {success: false, error: errorMessage}
        } finally {
            setLoading(false)
        }
    }

    const logout = clearSession

    const updateUser = (patch: Partial<User>) => {
        setUser((prev) => prev ? { ...prev, ...patch } : prev)
    }

    return (
        <AuthContext.Provider value={{user, login, register, logout, updateUser, loading, error}}>
            {children}
        </AuthContext.Provider>
    )
}

export function useAuth() {
    const context = useContext(AuthContext)
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider')
    }
    return context
}
