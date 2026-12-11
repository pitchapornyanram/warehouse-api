import { describe, expect, it } from 'vitest'
import { formatDateTime } from './format'

describe('formatDateTime', () => {
  it('แสดงปี ค.ศ. ให้ตรงกับช่องกรองวันที่ ไม่ใช่ พ.ศ.', () => {
    // เวลาเที่ยงวัน UTC: ไม่ว่าเครื่องอยู่ timezone ไหน วันที่ยังเป็นวันเดียวกัน
    const text = formatDateTime('2026-12-11T12:00:00Z')
    expect(text).toContain('2026')
    expect(text).not.toContain('2569')
    expect(text).toMatch(/^11\/12\/2026/)
  })

  it('ค่าที่ไม่ใช่วันที่แสดงเป็นขีด ไม่แสดง Invalid Date', () => {
    expect(formatDateTime('not-a-date')).toBe('—')
  })
})
