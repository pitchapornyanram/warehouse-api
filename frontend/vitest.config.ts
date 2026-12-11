import { defineConfig, mergeConfig } from 'vitest/config'
import viteConfig from './vite.config.ts'

// ใช้ config เดิมของ Vite (เช่น plugin react) แล้วเพิ่มเฉพาะส่วนของการ test
export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      // จำลอง DOM ของเบราว์เซอร์ เพื่อให้ render component ได้ใน Node
      environment: 'jsdom',
      // ไฟล์ที่รันก่อน test ทุกไฟล์
      setupFiles: ['./src/test/setup.ts'],
    },
  }),
)
