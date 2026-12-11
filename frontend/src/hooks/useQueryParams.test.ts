import { describe, expect, it } from 'vitest'
import { parsePositiveInt } from './useQueryParams'

// ค่าใน URL ผู้ใช้แก้เองได้ จึงต้องรับเฉพาะจำนวนเต็มบวกที่เขียนถูกรูปแบบ
describe('parsePositiveInt', () => {
  it('แปลงจำนวนเต็มบวกที่ถูกต้องเป็น number', () => {
    expect(parsePositiveInt('1')).toBe(1)
    expect(parsePositiveInt('25')).toBe(25)
  })

  it.each([
    ['null (ไม่มี parameter ใน URL)', null],
    ['ค่าว่าง', ''],
    ['ศูนย์', '0'],
    ['ติดลบ', '-1'],
    ['ทศนิยม', '1.5'],
    ['ตัวอักษร', 'abc'],
    ['มีเลข 0 นำหน้า', '01'],
    ['มีช่องว่าง', ' 2'],
  ])('คืน undefined เมื่อเป็น%s', (_label, raw) => {
    expect(parsePositiveInt(raw)).toBeUndefined()
  })

  it('คืน undefined เมื่อตัวเลขใหญ่เกินกว่าที่ JavaScript เก็บได้แม่นยำ', () => {
    expect(parsePositiveInt('99999999999999999999')).toBeUndefined()
  })
})
