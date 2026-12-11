import { useCallback } from 'react'
import { useSearchParams } from 'react-router'

type ParamValue = string | number | undefined

interface SetParamsOptions {
  // ใช้ replace เมื่อพิมพ์ในช่องค้นหา จะได้ไม่เพิ่มประวัติปุ่ม Back ทุกตัวอักษร
  replace?: boolean
}

// export ไว้เพื่อเขียน test (เป็น pure function)
export function parsePositiveInt(raw: string | null): number | undefined {
  if (raw === null || !/^[1-9]\d*$/.test(raw)) return undefined
  const value = Number(raw)
  return Number.isSafeInteger(value) ? value : undefined
}

export function useQueryParams() {
  const [searchParams, setSearchParams] = useSearchParams()

  const getString = (key: string): string => searchParams.get(key) ?? ''

  const getOptionalPositiveInt = (key: string): number | undefined =>
    parsePositiveInt(searchParams.get(key))

  const getPositiveInt = (key: string, fallback: number): number =>
    getOptionalPositiveInt(key) ?? fallback

  const setParams = useCallback(
    (updates: Record<string, ParamValue>, options: SetParamsOptions = {}) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          for (const [key, value] of Object.entries(updates)) {
            if (value === undefined || value === '') next.delete(key)
            else next.set(key, String(value))
          }
          // เปลี่ยนตัวกรองแล้วกลับไปหน้า 1 (ยกเว้นผู้เรียกระบุ page เอง)
          if (!('page' in updates)) next.delete('page')
          return next
        },
        { replace: options.replace },
      )
    },
    [setSearchParams],
  )

  const setPage = useCallback(
    (page: number) => setParams({ page: page <= 1 ? undefined : page }),
    [setParams],
  )

  return { getString, getPositiveInt, getOptionalPositiveInt, setParams, setPage }
}