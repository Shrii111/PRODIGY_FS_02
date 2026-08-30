import type { Admin, Employee, EmployeePage, EmployeeStats } from './types'

const BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8000'
const TOKEN_KEY = 'employee-admin.token'

export class ApiError extends Error {
  status: number
  fieldErrors: Record<string, string>

  constructor(status: number, message: string, fieldErrors: Record<string, string> = {}) {
    super(message)
    this.status = status
    this.fieldErrors = fieldErrors
  }
}

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
}

type Detail = { loc?: (string | number)[]; msg?: string }

function parseError(status: number, body: unknown): ApiError {
  if (body && typeof body === 'object' && 'detail' in body) {
    const detail = (body as { detail: unknown }).detail
    if (typeof detail === 'string') return new ApiError(status, detail)
    if (Array.isArray(detail)) {
      const fieldErrors: Record<string, string> = {}
      for (const item of detail as Detail[]) {
        const field = item.loc?.filter((part) => part !== 'body').join('.')
        if (field && item.msg) fieldErrors[field] = item.msg.replace(/^Value error, /, '')
      }
      return new ApiError(status, 'Please correct the highlighted fields.', fieldErrors)
    }
  }
  return new ApiError(status, `Request failed (${status})`)
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = tokenStore.get()
  const response = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init.headers ?? {}),
    },
  })

  if (response.status === 401 && !path.startsWith('/api/auth/login')) {
    tokenStore.clear()
    window.dispatchEvent(new CustomEvent('auth:expired'))
  }

  if (!response.ok) {
    const body = await response.json().catch(() => null)
    throw parseError(response.status, body)
  }
  if (response.status === 204) return undefined as T
  return (await response.json()) as T
}

export interface EmployeeQuery {
  search?: string
  department?: string
  status?: string
  sort_by?: string
  sort_dir?: 'asc' | 'desc'
  page?: number
  page_size?: number
}

export const api = {
  login: (email: string, password: string) =>
    request<{ access_token: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  me: () => request<Admin>('/api/auth/me'),
  listEmployees: (query: EmployeeQuery) => {
    const params = new URLSearchParams()
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') params.set(key, String(value))
    })
    return request<EmployeePage>(`/api/employees?${params.toString()}`)
  },
  stats: () => request<EmployeeStats>('/api/employees/stats'),
  createEmployee: (payload: Record<string, unknown>) =>
    request<Employee>('/api/employees', { method: 'POST', body: JSON.stringify(payload) }),
  updateEmployee: (id: number, payload: Record<string, unknown>) =>
    request<Employee>(`/api/employees/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteEmployee: (id: number) =>
    request<void>(`/api/employees/${id}`, { method: 'DELETE' }),
}
