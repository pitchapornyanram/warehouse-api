import '@testing-library/jest-dom/vitest'
import { afterEach } from 'vitest'
import { cleanup } from '@testing-library/react'

// ล้าง DOM ที่ render ไว้หลังจบแต่ละ test เพื่อไม่ให้ test หนึ่งกระทบอีก test
afterEach(() => {
  cleanup()
})

// jsdom ไม่มี scrollIntoView (ไม่มีการจัด layout จริง) จึงใส่ฟังก์ชันว่างไว้ให้ component เรียกได้
Element.prototype.scrollIntoView = () => {}
