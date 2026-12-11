import { describe, expect, it } from 'vitest'
import { documentTypeLabel } from './labels'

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
