import { useEffect, useId, useRef } from 'react'
import type { MouseEvent, SyntheticEvent } from 'react'

export interface ConfirmDialogProps {
  open: boolean
  title: string
  message: string
  confirmLabel?: string
  cancelLabel?: string
  isSubmitting?: boolean
  onConfirm: () => void
  onCancel: () => void
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'ยืนยัน',
  cancelLabel = 'ยกเลิก',
  isSubmitting = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  // sync ค่า open (state ของ React) เข้ากับสถานะของ <dialog> (DOM)
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    else if (!open && dialog.open) dialog.close()
  }, [open])

  // กด Esc: ไม่ให้เบราว์เซอร์ปิดเอง ให้ parent เป็นคนปิดผ่าน open
  const handleCancel = (event: SyntheticEvent<HTMLDialogElement>) => {
    event.preventDefault()
    if (!isSubmitting) onCancel()
  }

  // คลิกที่พื้นหลัง: target จะเป็นตัว <dialog> เอง (เนื้อหาอยู่ใน div ด้านใน)
  const handleBackdropClick = (event: MouseEvent<HTMLDialogElement>) => {
    if (event.target === event.currentTarget && !isSubmitting) onCancel()
  }

  return (
    <dialog
      ref={dialogRef}
      className="confirm-dialog"
      aria-labelledby={titleId}
      onCancel={handleCancel}
      onClick={handleBackdropClick}
    >
      <div className="confirm-dialog__body">
        <h2 id={titleId}>{title}</h2>
        <p>{message}</p>
        <div className="confirm-dialog__actions">
          <button type="button" onClick={onCancel} disabled={isSubmitting} autoFocus>
            {cancelLabel}
          </button>
          <button type="button" onClick={onConfirm} disabled={isSubmitting}>
            {isSubmitting ? 'กำลังดำเนินการ...' : confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  )
}