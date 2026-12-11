// รูปแบบวันเวลาที่แสดงในตาราง: ภาษาไทย แต่ใช้ปี ค.ศ. (u-ca-gregory)
// ให้ตรงกับช่องเลือกวันที่ของเบราว์เซอร์และค่า from/to ที่ส่งให้ API ซึ่งเป็น ค.ศ.
const dateTimeFormatter = new Intl.DateTimeFormat('th-TH-u-ca-gregory', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
})

export function formatDateTime(isoString: string): string {
  const date = new Date(isoString)
  return Number.isNaN(date.getTime()) ? '—' : dateTimeFormatter.format(date)
}
