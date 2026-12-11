import { describe, expect, it } from 'vitest'
import { documentTypeLabel, roleLabel } from './labels'

describe('documentTypeLabel', () => {
  it.each([
    ['receive', 'รับเข้า'],
    ['issue', 'เบิกออก'],
    ['transfer', 'โอนระหว่างคลัง'],
    ['adjust', 'ปรับยอด'],
    ['reversal', 'กลับรายการ'],
  ])('แปลง %s เป็น %s', (type, label) => {
    expect(documentTypeLabel(type)).toBe(label)
  })

  it('ประเภทที่ไม่รู้จักไม่แสดงค่าดิบจาก backend', () => {
    expect(documentTypeLabel('something_new')).toBe('ไม่ทราบประเภท')
    // ชื่อ property ของ object ทั่วไปต้องไม่ถูกนับว่าเป็นประเภทเอกสาร
    expect(documentTypeLabel('toString')).toBe('ไม่ทราบประเภท')
  })
})

describe('roleLabel', () => {
  it('แปลง role จาก backend เป็นภาษาไทย', () => {
    expect(roleLabel('admin')).toBe('ผู้ดูแลระบบ')
    expect(roleLabel('staff')).toBe('พนักงานคลัง')
  })

  it('role ที่ไม่รู้จักไม่แสดงค่าดิบ', () => {
    expect(roleLabel('superuser')).toBe('ไม่ทราบบทบาท')
  })
})
