import type { ZodError } from 'zod'

export function toFieldErrors(error: ZodError): Record<string, string> {
  const errors: Record<string, string> = {}
  for (const issue of error.issues) {
    const key = issue.path[0]
    if (typeof key === 'string' && !(key in errors)) {
      errors[key] = issue.message
    }
  }
  return errors
}

// เหมือน toFieldErrors แต่ใช้ path เต็มเป็น key (เช่น 'lines.1.quantity')
// ใช้กับฟอร์มที่มีข้อมูลซ้อนใน array ซึ่ง path[0] อย่างเดียวแยกไม่ได้ว่าเป็นบรรทัดไหน
export function toPathErrors(error: ZodError): Record<string, string> {
  const errors: Record<string, string> = {}
  for (const issue of error.issues) {
    const key = issue.path.map(String).join('.')
    if (!(key in errors)) {
      errors[key] = issue.message
    }
  }
  return errors
}
