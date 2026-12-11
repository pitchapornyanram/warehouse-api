import { parsePositiveInt } from '../hooks/useQueryParams'

// จำผู้ใช้ที่เลือกไว้ในเบราว์เซอร์ refresh หรือเปิดลิงก์ที่ส่งต่อมาแล้วไม่ต้องเลือกใหม่
// เก็บแค่ id (ไม่ใช่ข้อมูลลับ) และต้องตรวจกับรายชื่อจาก backend ทุกครั้งก่อนใช้
const STORAGE_KEY = 'warehouse.selectedUserId'

export function readSelectedUserId(): number | null {
  try {
    return parsePositiveInt(window.localStorage.getItem(STORAGE_KEY)) ?? null
  } catch {
    // บางเบราว์เซอร์/โหมดปิด storage: ถือว่ายังไม่ได้เลือกผู้ใช้
    return null
  }
}

export function writeSelectedUserId(id: number | null): void {
  try {
    if (id === null) {
      window.localStorage.removeItem(STORAGE_KEY)
    } else {
      window.localStorage.setItem(STORAGE_KEY, String(id))
    }
  } catch {
    // จำไม่ได้ก็ยังใช้งานต่อได้ แค่ต้องเลือกผู้ใช้ใหม่หลัง refresh
  }
}
