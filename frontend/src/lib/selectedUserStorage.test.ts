import { afterEach, describe, expect, it } from 'vitest'
import { readSelectedUserId, writeSelectedUserId } from './selectedUserStorage'

describe('selectedUserStorage', () => {
  afterEach(() => {
    window.localStorage.clear()
  })

  it('ยังไม่เคยเลือกผู้ใช้: คืน null', () => {
    expect(readSelectedUserId()).toBeNull()
  })

  it('จำ id ที่เลือกไว้ แล้วอ่านกลับได้', () => {
    writeSelectedUserId(3)
    expect(readSelectedUserId()).toBe(3)
  })

  it('เลือก "ไม่มีผู้ใช้" แล้วลบค่าที่จำไว้', () => {
    writeSelectedUserId(3)
    writeSelectedUserId(null)
    expect(readSelectedUserId()).toBeNull()
  })

  it('ค่าที่ไม่ใช่จำนวนเต็มบวก (เช่นถูกแก้ใน DevTools) ถือว่าไม่ได้เลือก', () => {
    window.localStorage.setItem('warehouse.selectedUserId', 'abc')
    expect(readSelectedUserId()).toBeNull()
  })
})
