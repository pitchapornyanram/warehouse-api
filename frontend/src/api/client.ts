
import { ApiError } from './errors'
import type { ErrorBody } from './types'

const BASE_URL: string = import.meta.env.VITE_API_BASE_URL ?? '/api/v1'

// เก็บ ID ของผู้ใช้ที่กำลังใช้งาน
let currentUserId: number | null = null

export function setCurrentUserId(id: number | null): void {
  currentUserId = id
}

type QueryValue = string | number | boolean | undefined | null
export type QueryParams = Record<string, QueryValue>

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT'
  query?: QueryParams
  body?: unknown
}

// สร้าง URL พร้อม Query Parameters
function buildUrl(path: string, query?: QueryParams): string {
  const params = new URLSearchParams()

  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== null && value !== '') {
      params.set(key, String(value))
    }
  }

  const qs = params.toString()
  return `${BASE_URL}${path}${qs ? `?${qs}` : ''}`
}

// แปลง Error Response จาก Backend
async function toApiError(res: Response): Promise<ApiError> {
  try {
    const body = (await res.json()) as Partial<ErrorBody>

    if (body.error?.code) {
      return new ApiError(
        res.status,
        body.error.code,
        body.error.message ?? ''
      )
    }
  } catch {
    // กรณี Response ไม่ใช่ JSON
  }

  return new ApiError(res.status, 'UNKNOWN_ERROR', res.statusText)
}

// ฟังก์ชันกลางสำหรับเรียก API
export async function request<T>(
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  const { method = 'GET', query, body } = options

  const headers: Record<string, string> = {}

  if (currentUserId !== null) {
    headers['X-User-ID'] = String(currentUserId)
  }

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }

  let res: Response

  try {
    res = await fetch(buildUrl(path, query), {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', 'network request failed')
  }

  if (!res.ok) {
    throw await toApiError(res)
  }

  return (await res.json()) as T
}
