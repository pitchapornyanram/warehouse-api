# Frontend ระบบคลังสินค้าหลายคลัง (ระบบ C)

## 1. ภาพรวม

TODO: อธิบาย 2–3 ประโยค

## 2. สิ่งที่ต้องติดตั้งก่อน

TODO: ระบุพร้อมเวอร์ชัน (Node.js, package manager)

## 3. วิธีรัน

TODO: คำสั่งทีละบรรทัด ตั้งแต่เปิด backend จนเปิดหน้าเว็บได้

## 4. วิธีรัน test

test ไม่เรียก API จริง จึงไม่ต้องเปิด backend หรือฐานข้อมูล
ต้องติดตั้ง dependency ก่อน (`npm install` ในโฟลเดอร์ `frontend/`)

| คำสั่ง | ใช้ทำอะไร |
|---|---|
| `npm test` | รัน test ทั้งหมดครั้งเดียวแล้วจบ (ใช้ตอนตรวจงาน) |
| `npm run test:watch` | โหมด watch รันใหม่อัตโนมัติทุกครั้งที่บันทึกไฟล์ (ใช้ตอนเขียนโค้ด) |
| `npx vitest run src/api/errors.test.ts` | รันเฉพาะไฟล์เดียว |

ผลที่ควรได้: `Test Files 13 passed`, `Tests 70 passed`

เครื่องมือ: Vitest + React Testing Library บน jsdom
(ตั้งค่าใน `vitest.config.ts` และ `src/test/setup.ts`)

### test ที่มี

| ไฟล์ | ประเภท | ตรวจอะไร |
|---|---|---|
| `src/hooks/useQueryParams.test.ts` | logic | อ่านเลขหน้า/id จาก URL รับเฉพาะจำนวนเต็มบวก |
| `src/schemas/productSchema.test.ts` | logic | กฎ validate ฟอร์มสินค้าด้วย zod และข้อความภาษาไทย |
| `src/lib/formErrors.test.ts` | logic | แปลง error ของ zod เป็น error รายช่อง (ทั้งแบบชื่อ field และแบบ path เต็มของรายการใน array) |
| `src/schemas/transactionSchema.test.ts` | logic | กฎ validate ฟอร์มทำรายการทั้ง 4 ประเภทด้วย zod: แปลงเป็น request ตาม API spec, คลังต้นทาง/ปลายทางซ้ำ, สินค้าซ้ำ, ขอบเขตจำนวน |
| `src/lib/labels.test.ts` | logic | แปลงประเภทเอกสารจาก backend เป็นภาษาไทย และไม่แสดงค่าดิบเมื่อเจอประเภทที่ไม่รู้จัก |
| `src/lib/stock.test.ts` | logic | หายอดของสินค้าในคลัง (ไม่มีแถว = 0), lookup สินค้าต่ำกว่าจุดสั่งซื้อ และคำนวณจำนวนที่ขาด |
| `src/api/errors.test.ts` | logic | แปล error code จาก backend เป็นข้อความที่ผู้ใช้อ่านเข้าใจ ไม่แสดง code ดิบ |
| `src/components/QueryState.test.tsx` | component | 4 สถานะ: โหลด, error (พร้อมปุ่มลองใหม่), ว่าง, มีข้อมูล |
| `src/components/ProductForm.test.tsx` | component | validate ก่อนส่ง, SKU ซ้ำแสดงที่ช่อง SKU, ปุ่มถูกปิดระหว่างส่ง |
| `src/components/AvailableStock.test.tsx` | component | แสดงยอดคงเหลือขณะกรอกเบิก/โอน, เตือนเมื่อกรอกเกินยอด, สถานะโหลดและ error |
| `src/pages/BalancesPage.test.tsx` | component | ไฮไลต์แถวตามยอดรวมทุกคลังจาก low-stock และแจ้งเตือนเมื่อตรวจสอบไม่สำเร็จ |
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

TODO: อธิบายหน้าที่ของแต่ละโฟลเดอร์ใน `src/`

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

TODO: เลือกวิธีจัดการ CSS เพราะอะไร และ library ที่เพิ่มนอกเหนือจากที่กำหนด ใช้ทำอะไร ทำไมไม่เขียนเอง

## 10. สิ่งที่ยังไม่เสร็จหรือข้อจำกัดที่รู้อยู่

- จุดสั่งซื้อเทียบกับยอดรวมทุกคลัง (ดูเหตุผลใน `docs/screens.md` หัวข้อ "เกณฑ์สินค้าต่ำกว่าจุดสั่งซื้อ") ระบบจึงไม่เตือนกรณีคลังใดคลังหนึ่งเหลือน้อยแต่ยอดรวมยังพอ และจำนวนที่ขาดในรายงานคิดจากยอดรวม ไม่ได้บอกว่าควรเติมคลังไหนเท่าไหร่
- จุดสั่งซื้อเป็นค่าเดียวของสินค้า ยังกำหนดแยกตามคลังไม่ได้
- รายงานสินค้าต่ำกว่าจุดสั่งซื้อเรียก `GET /stock-balances/` 1 ครั้งต่อสินค้าเพื่อแสดงยอดแยกคลัง ถ้าสินค้าในรายงานมีจำนวนมากควรให้ `GET /low-stock/` ส่งยอดแยกคลังมาด้วยในครั้งเดียว

TODO: เพิ่มข้อจำกัดอื่น (ถ้ามี) แล้วลบบรรทัดนี้

## 11. การใช้ AI

TODO:
- เครื่องมือที่ใช้
- ใช้กับส่วนไหนบ้าง และส่วนไหนเขียนเองทั้งหมด
- อย่างน้อย 2 ตัวอย่างที่ AI เสนอมาแล้วไม่ใช้หรือแก้ไข พร้อมเหตุผล
