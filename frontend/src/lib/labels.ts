import type { DocumentType, Role } from '../api/types'

// แปลงค่าจาก backend เป็นข้อความที่ผู้ใช้อ่านเข้าใจ ไว้ที่จุดเดียว (เหมือน errors.ts)

export const DOCUMENT_TYPE_LABELS: Record<DocumentType, string> = {
  receive: 'รับเข้า',
  issue: 'เบิกออก',
  transfer: 'โอนระหว่างคลัง',
  adjust: 'ปรับยอด',
  reversal: 'กลับรายการ',
}

// ประเภทที่ผู้ใช้เลือกทำได้ในหน้าทำรายการ (reversal ทำจากหน้าประวัติเท่านั้น)
export const TRANSACTION_TYPES = ['receive', 'issue', 'transfer', 'adjust'] as const

export const ROLE_LABELS: Record<Role, string> = {
  admin: 'ผู้ดูแลระบบ',
  staff: 'พนักงานคลัง',
}

export function roleLabel(role: string): string {
  return Object.hasOwn(ROLE_LABELS, role) ? ROLE_LABELS[role as Role] : 'ไม่ทราบบทบาท'
}

function isDocumentType(value: string): value is DocumentType {
  return Object.hasOwn(DOCUMENT_TYPE_LABELS, value)
}

// ถ้า backend ส่งประเภทที่ frontend ยังไม่รู้จักมา จะไม่แสดงค่าดิบให้ผู้ใช้เห็น
export function documentTypeLabel(type: string): string {
  return isDocumentType(type) ? DOCUMENT_TYPE_LABELS[type] : 'ไม่ทราบประเภท'
}

// ปรับยอดแล้วยอดเท่าเดิม: backend ตอบ 200 พร้อม message และไม่สร้างเอกสาร
// frontend ใช้ข้อความของตัวเองแทนการแสดง message จาก server
export const ADJUST_NO_CHANGE_MESSAGE =
  'ไม่มีการเปลี่ยนแปลงยอดสินค้า เนื่องจากยอดที่ตรวจนับตรงกับยอดในระบบ'
