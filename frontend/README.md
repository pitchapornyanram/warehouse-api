# Frontend ระบบคลังสินค้าหลายคลัง (ระบบ C)

## 1. ภาพรวม

Frontend ของระบบคลังสินค้าหลายคลัง (ระบบ C) สร้างด้วย React + TypeScript + Vite เรียกใช้ API จาก backend ในโฟลเดอร์หลักของ repository นี้
ผู้ใช้เลือกตัวตนจากตัวเลือกผู้ใช้ที่ส่วนหัวแทนการ login แล้วจัดการสินค้า ดูยอดคงเหลือแยกสินค้าและคลัง ทำรายการรับเข้า เบิกออก โอน ปรับยอด ดูประวัติพร้อมกลับรายการ และดูรายงานสินค้าต่ำกว่าจุดสั่งซื้อ
หน้าจอเปลี่ยนตามสิทธิ์ของผู้ใช้ (admin / staff) ทันที โดย backend เป็นผู้ตัดสินสิทธิ์จริง

## 2. สิ่งที่ต้องติดตั้งก่อน

| เครื่องมือ | เวอร์ชัน | หมายเหตุ |
|---|---|---|
| Node.js | 22.12 ขึ้นไป (พัฒนาด้วย 22.16.0) | Vitest 5 รองรับ `^22.12.0 \|\| ^24.0.0 \|\| >=26.0.0` |
| npm | 10 ขึ้นไป (พัฒนาด้วย 10.9.2) | มากับ Node.js |
| Backend และเครื่องมือของ backend | ตาม README หลักของ repository | Go, Docker, Docker Compose |

## 3. วิธีรัน

**1) เปิด backend** (รายละเอียดอยู่ใน README หลักของ repository) จากโฟลเดอร์หลักของ repository:

```
copy .env.example .env
docker compose up -d
go run ./cmd/api
```

backend จะทำงานที่ `http://localhost:8080` และสร้างตารางพร้อมข้อมูลตัวอย่าง (seed) ให้เองตอนเริ่ม

**2) เปิด frontend** ในอีกหน้าต่าง terminal:

```
cd frontend
npm install
npm run dev
```

**3) เปิดเว็บ** ที่ `http://localhost:5173` แล้วเลือกผู้ใช้จากตัวเลือกด้านบน (Admin 1, Admin 2, Staff 1, Staff 2)

ไม่ต้องสร้างไฟล์ `.env` ของ frontend ถ้าใช้ค่า default (ดูหัวข้อ 5)
คำสั่ง `copy` ใช้บน Windows ถ้าใช้ macOS หรือ Linux ให้ใช้ `cp` แทน

## 4. วิธีรัน test

test ไม่เรียก API จริง จึงไม่ต้องเปิด backend หรือฐานข้อมูล
ต้องติดตั้ง dependency ก่อน (`npm install` ในโฟลเดอร์ `frontend/`)

| คำสั่ง | ใช้ทำอะไร |
|---|---|
| `npm test` | รัน test ทั้งหมดครั้งเดียวแล้วจบ (ใช้ตอนตรวจงาน) |
| `npm run test:watch` | โหมด watch รันใหม่อัตโนมัติทุกครั้งที่บันทึกไฟล์ (ใช้ตอนเขียนโค้ด) |
| `npx vitest run src/api/errors.test.ts` | รันเฉพาะไฟล์เดียว |

ผลที่ควรได้: `Test Files 17 passed`, `Tests 84 passed`

เครื่องมือ: Vitest + React Testing Library บน jsdom
(ตั้งค่าใน `vitest.config.ts` และ `src/test/setup.ts`)

### test ที่มี

| ไฟล์ | ประเภท | ตรวจอะไร |
|---|---|---|
| `src/hooks/useQueryParams.test.ts` | logic | อ่านเลขหน้า/id จาก URL รับเฉพาะจำนวนเต็มบวก |
| `src/schemas/productSchema.test.ts` | logic | กฎ validate ฟอร์มสินค้าด้วย zod และข้อความภาษาไทย |
| `src/lib/formErrors.test.ts` | logic | แปลง error ของ zod เป็น error รายช่อง (ทั้งแบบชื่อ field และแบบ path เต็มของรายการใน array) |
| `src/schemas/transactionSchema.test.ts` | logic | กฎ validate ฟอร์มทำรายการทั้ง 4 ประเภทด้วย zod: แปลงเป็น request ตาม API spec, คลังต้นทาง/ปลายทางซ้ำ, สินค้าซ้ำ, ขอบเขตจำนวน |
| `src/lib/selectedUserStorage.test.ts` | logic | จำ id ผู้ใช้ที่เลือกไว้ใน localStorage, ลบเมื่อไม่เลือก, ค่าเสียถือว่าไม่ได้เลือก |
| `src/lib/format.test.ts` | logic | แสดงวันเวลาเป็นปี ค.ศ. ให้ตรงกับช่องกรองวันที่ และค่าเสียไม่แสดง Invalid Date |
| `src/lib/labels.test.ts` | logic | แปลงประเภทเอกสารและ role จาก backend เป็นภาษาไทย และไม่แสดงค่าดิบเมื่อเจอค่าที่ไม่รู้จัก |
| `src/lib/stock.test.ts` | logic | หายอดของสินค้าในคลัง (ไม่มีแถว = 0), lookup สินค้าต่ำกว่าจุดสั่งซื้อ และคำนวณจำนวนที่ขาด |
| `src/api/errors.test.ts` | logic | แปล error code จาก backend เป็นข้อความที่ผู้ใช้อ่านเข้าใจ ไม่แสดง code ดิบ |
| `src/contexts/UserContext.test.tsx` | component | refresh แล้วเลือกผู้ใช้ที่จำไว้ให้อัตโนมัติ, ผู้ใช้ที่จำไว้ไม่มีแล้วต้องเลือกใหม่, เลือกผู้ใช้แล้วจำไว้ |
| `src/components/QueryState.test.tsx` | component | 4 สถานะ: โหลด, error (พร้อมปุ่มลองใหม่), ว่าง, มีข้อมูล |
| `src/components/ProductForm.test.tsx` | component | validate ก่อนส่ง, SKU ซ้ำแสดงที่ช่อง SKU, ปุ่มถูกปิดระหว่างส่ง |
| `src/components/AvailableStock.test.tsx` | component | แสดงยอดคงเหลือขณะกรอกเบิก/โอน, เตือนเมื่อกรอกเกินยอด, สถานะโหลดและ error |
| `src/pages/BalancesPage.test.tsx` | component | ไฮไลต์แถวตามยอดรวมทุกคลังจาก low-stock และแจ้งเตือนเมื่อตรวจสอบไม่สำเร็จ |
| `src/pages/ProductsPage.test.tsx` | component | กดแก้ไขสินค้าตัวอื่นขณะฟอร์มเปิดอยู่แล้วได้ค่าของตัวใหม่, เปิดฟอร์มแล้ว focus ช่องแรก, staff ไม่เห็นปุ่มเพิ่ม/แก้ไข |
| `src/pages/NewTransactionPage.test.tsx` | component | error แสดงที่ช่องและไม่เรียก API เมื่อข้อมูลไม่ครบหรือสินค้าซ้ำ, ข้อมูลถูกต้องส่ง request ตาม API spec |
| `src/pages/LowStockPage.test.tsx` | component | รายงานแยกยอดตามคลัง ยอดรวม จุดสั่งซื้อ จำนวนที่ขาด, สินค้าที่ยังไม่เข้าคลังใด และสถานะว่าง |

## 5. Environment variables

ค่าตัวอย่างอยู่ใน `.env.example` ถ้าไม่สร้างไฟล์ `.env` ระบบจะใช้ค่า default ในตารางนี้ (กำหนดไว้ใน `src/api/client.ts`)

| ชื่อ | ความหมาย | ค่า default |
|---|---|---|
| `VITE_API_BASE_URL` | path นำหน้าของทุก API ที่ frontend เรียก | `/api/v1` |

ชื่อต้องขึ้นต้นด้วย `VITE_` เพราะ Vite จะส่งเฉพาะตัวแปรที่ขึ้นต้นแบบนี้เข้าไปในโค้ดฝั่งเบราว์เซอร์
ส่วนที่อยู่ของ backend (`http://localhost:8080`) กำหนดใน proxy ของ `vite.config.ts` ไม่ได้อยู่ใน env

## 6. โครงสร้างโปรเจกต์

```
src/
  api/         ชั้นเรียก API ทั้งหมด: client กลาง (ใส่ X-User-ID, แปลง error), ฟังก์ชันแต่ละ endpoint, type ของ request/response และการแปล error code เป็นข้อความ
  components/  component ที่ใช้ซ้ำหลายหน้า เช่น Layout, ตัวเลือกผู้ใช้, ฟอร์มสินค้า, หน้าต่างยืนยัน, pagination, 4 สถานะของการโหลดข้อมูล, ยอดคงเหลือในฟอร์มทำรายการ, ตารางที่เลื่อนแนวนอนได้บนจอเล็ก
  contexts/    ข้อมูลผู้ใช้ที่เลือกอยู่ (React Context) แยกเป็น context object, Provider และ hook useUser
  hooks/       custom hook เช่น useQueryParams สำหรับอ่าน/เขียนตัวกรองและเลขหน้าใน URL
  lib/         ฟังก์ชันช่วยที่ไม่ผูกกับ component: query key, QueryClient, สิทธิ์ตาม role, แปลง error ของ zod, คำนวณยอด, ข้อความภาษาไทยของค่าจาก backend
  pages/       หน้าจอแต่ละหน้าตาม route (สินค้า, ยอดคงเหลือ, ทำรายการ, ประวัติ, รายงาน, ไม่พบหน้า)
  schemas/     กฎ validate ฟอร์มด้วย zod (ฟอร์มสินค้า และฟอร์มทำรายการ)
  test/        ไฟล์ตั้งค่าที่รันก่อน test ทุกไฟล์
```

ไฟล์ test (`*.test.ts`, `*.test.tsx`) วางไว้ข้างไฟล์ที่ทดสอบ
`App.tsx` กำหนด route ทั้งหมด และ `main.tsx` ครอบแอปด้วย QueryClientProvider, BrowserRouter และ UserProvider

## 7. การจัดการ CORS

เลือกใช้ **proxy ของ Vite** (`vite.config.ts`) โดยส่งต่อทุก request ที่ขึ้นต้นด้วย `/api` ไปที่ `http://localhost:8080`

- เบราว์เซอร์เรียก API ที่ origin เดียวกับหน้าเว็บ (dev server ของ Vite) จึงไม่เกิดปัญหา CORS
- ไม่ต้องแก้ backend และไม่ต้องเปิด CORS ให้ origin อื่นเรียก backend ได้
- frontend เรียก API ด้วย path แบบ relative (`/api/v1`) จึงไม่ต้องรู้ที่อยู่จริงของ backend

ข้อจำกัด: proxy นี้ทำงานเฉพาะ `npm run dev` และ `npm run preview` ถ้า deploy จริงต้องใช้ reverse proxy (เช่น nginx) หรือเปิด CORS ที่ backend แทน

## 8. การเปลี่ยนแปลง API

แก้ทั้ง backend และ `docs/api-spec.md` ให้ตรงกัน

| การเปลี่ยนแปลง | เหตุผล |
|---|---|
| เพิ่ม `GET /api/v1/users` แบบไม่ต้องส่ง `X-User-ID` | ตัวเลือกผู้ใช้ต้องแสดงรายชื่อก่อนจะเลือกผู้ใช้ได้ จึงยังไม่มี ID ให้ส่ง |
| เพิ่ม query `q` ใน `GET /products/` | โจทย์ให้ค้นหาสินค้าด้วย SKU หรือชื่อ |
| เพิ่ม query `product_id` และ field `is_reversed` ใน `GET /movements/` | โจทย์ให้กรองประวัติตามสินค้า และแสดงว่ารายการไหนถูกกลับแล้ว |
| เพิ่ม field `unit` และ `reorder_point` ใน `GET /stock-balances/` | หน้ายอดคงเหลือต้องแสดงหน่วยและจุดสั่งซื้อ |
| ให้ `PUT /products/:id` แก้ `sku` และ `PUT /warehouses/:id` แก้ `code` ได้ | ฟอร์มแก้ไขสินค้าต้องแก้ SKU ได้ |
| เพิ่ม `SKU_ALREADY_EXISTS` ในตาราง error ของ API spec | ให้ตรงกับที่ endpoint สินค้าตอบจริง และ frontend ใช้แสดง error ที่ช่อง SKU |

ตัวอย่าง request ของ query ที่เพิ่ม (`?q=`, `?product_id=`) อยู่ใน `docs/requests.http` แล้ว

## 9. วิธีจัดการ CSS และ library ที่เพิ่มเอง

**CSS:** ใช้ CSS ธรรมดา (`src/index.css` และ `src/App.css`) ไม่ใช้ UI library
- สีหลักกำหนดเป็น CSS variables (เช่น `--danger`, `--text-muted`) ใน `index.css` และรองรับ dark mode ด้วย `prefers-color-scheme`
- รองรับมือถือด้วย media query และให้ตารางเลื่อนแนวนอนได้บนจอแคบ
- เหตุผล: หน้าจอของระบบเป็นฟอร์มและตารางไม่ซับซ้อน CSS ธรรมดาพอ ไม่ต้องเพิ่ม dependency และอธิบายได้ทุกบรรทัด

**Library ที่เพิ่มนอกเหนือจากที่โจทย์กำหนด:** ทั้งหมดเป็นเครื่องมือช่วย test

| Library | ใช้ทำอะไร | ทำไมไม่เขียนเอง |
|---|---|---|
| `jsdom` | จำลอง DOM ของเบราว์เซอร์ให้ Vitest render component ได้ใน Node | การจำลอง DOM ทั้งระบบเขียนเองไม่ได้ในเวลาที่มี และเป็นมาตรฐานที่ Vitest รองรับ |
| `@testing-library/user-event` | จำลองการพิมพ์ คลิก และเลือก option แบบผู้ใช้จริง (รวม focus และ event ต่อเนื่อง) | `fireEvent` ยิง event ทีละตัว ไม่เหมือนการใช้งานจริง |
| `@testing-library/jest-dom` | matcher ที่อ่านง่าย เช่น `toBeDisabled()`, `toHaveAccessibleDescription()` | เขียนเองได้แต่ยาวและซ้ำ ตัวนี้เป็นของคู่กับ React Testing Library |

## 10. สิ่งที่ยังไม่เสร็จหรือข้อจำกัดที่รู้อยู่

- จุดสั่งซื้อเทียบกับยอดรวมทุกคลัง (ดูเหตุผลใน `docs/screens.md` หัวข้อ "เกณฑ์สินค้าต่ำกว่าจุดสั่งซื้อ") ระบบจึงไม่เตือนกรณีคลังใดคลังหนึ่งเหลือน้อยแต่ยอดรวมยังพอ และจำนวนที่ขาดในรายงานคิดจากยอดรวม ไม่ได้บอกว่าควรเติมคลังไหนเท่าไหร่
- จุดสั่งซื้อเป็นค่าเดียวของสินค้า ยังกำหนดแยกตามคลังไม่ได้
- รายงานสินค้าต่ำกว่าจุดสั่งซื้อเรียก `GET /stock-balances/` 1 ครั้งต่อสินค้าเพื่อแสดงยอดแยกคลัง ถ้าสินค้าในรายงานมีจำนวนมากควรให้ `GET /low-stock/` ส่งยอดแยกคลังมาด้วยในครั้งเดียว
- ไม่มีหน้าจัดการคลังสินค้า (แสดง เพิ่ม แก้ไข ปิดใช้งาน) เพราะโจทย์ frontend ไม่ได้กำหนดหน้านี้ การเพิ่มหรือแก้ไขคลังทำผ่าน API (`POST /warehouses/`, `PUT /warehouses/:id`) ซึ่งมีตัวอย่างใน `docs/requests.http` และ backend ไม่มีการลบคลัง ใช้การปิดใช้งาน (`is_active`) แทน
- ตัวเลือกสินค้าและคลังในตัวกรองและฟอร์มทำรายการดึงมาครั้งละไม่เกิน 100 รายการ (เพดาน `page_size` ของ backend) ถ้าสินค้าหรือคลังมีเกิน 100 รายการ รายการที่เกินจะไม่อยู่ในตัวเลือก

TODO: เพิ่มข้อจำกัดอื่น (ถ้ามี) แล้วลบบรรทัดนี้

## 11. การใช้ AI

TODO:
- เครื่องมือที่ใช้
- ใช้กับส่วนไหนบ้าง และส่วนไหนเขียนเองทั้งหมด
- อย่างน้อย 2 ตัวอย่างที่ AI เสนอมาแล้วไม่ใช้หรือแก้ไข พร้อมเหตุผล
