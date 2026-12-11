### 2. เอกสารฐานข้อมูล (`docs/database.md`)
1. หน้าที่ของแต่ละตาราง

1.1 users

ใช้จัดเก็บข้อมูลผู้ใช้งานระบบ ได้แก่ ชื่อผู้ใช้ Email และบทบาท (role) เพื่อใช้ระบุตัวผู้ใช้งานและตรวจสอบสิทธิ์ในการเข้าถึงและดำเนินการต่าง ๆ ภายในระบบ

1.2 products

ใช้จัดเก็บข้อมูลสินค้า เช่น SKU ชื่อสินค้า หน่วยนับ และจุดสั่งซื้อขั้นต่ำ (reorder_point) เพื่อใช้เป็นข้อมูลหลักสำหรับการจัดการสินค้าคงคลัง

1.3 warehouses

ใช้จัดเก็บข้อมูลคลังสินค้า ได้แก่ รหัสคลัง (code) ชื่อคลัง และสถานะการใช้งาน (is_active) เพื่อแยกการจัดเก็บและติดตามจำนวนสินค้าของแต่ละคลัง

1.4 stock_balances

ใช้จัดเก็บจำนวนสินค้าคงเหลือของสินค้าแต่ละรายการในแต่ละคลัง เพื่อให้ระบบสามารถตรวจสอบยอดคงเหลือได้โดยไม่ต้องคำนวณจากประวัติการเคลื่อนไหวสินค้าทุกครั้ง

1.5 stock_documents

ใช้จัดเก็บข้อมูลเอกสารที่เกี่ยวข้องกับการเคลื่อนไหวสินค้า เช่น การรับเข้า การเบิกออก การโอน การปรับยอด และการย้อนรายการ เพื่อใช้เป็นข้อมูลอ้างอิงในการตรวจสอบธุรกรรม

1.6 stock_movements

ใช้จัดเก็บประวัติการเปลี่ยนแปลงจำนวนสินค้าในแต่ละคลัง โดยบันทึกจำนวนที่เพิ่มขึ้นหรือลดลง พร้อมอ้างอิงเอกสารที่เกี่ยวข้องผ่าน document_id เพื่อให้สามารถตรวจสอบประวัติการเคลื่อนไหวสินค้าและเชื่อมโยงไปยังผู้ดำเนินการผ่านเอกสารได้



## 2. Constraints และเหตุผล

**2.1 Unique Constraints**
- users.email: ป้องกันไม่ให้ผู้ใช้งานหลายคนใช้ Email ซ้ำกัน
- products.sku: ป้องกันไม่ให้สินค้าหลายรายการมี SKU ซ้ำกัน
- warehouses.code: ป้องกันไม่ให้คลังหลายแห่งมีรหัสซ้ำกัน
- stock_documents.doc_no: ป้องกันไม่ให้เอกสารหลายฉบับมีเลขที่เอกสารซ้ำกัน
- stock_documents.reverses_id: ป้องกันไม่ให้เอกสารใบเดียวถูกย้อนรายการมากกว่าหนึ่งครั้ง
- stock_balances(product_id, warehouse_id): ป้องกันการมีข้อมูลยอดคงเหลือของสินค้าเดียวกันในคลังเดียวกันซ้ำหลายแถว

**2.2 Check Constraints**

- users.role: กำหนดให้บทบาทผู้ใช้งานเป็น admin หรือ staff เท่านั้น เพื่อป้องกันการกำหนดบทบาทที่ระบบไม่รองรับ

- products.reorder_point >= 0: ป้องกันการกำหนดจุดสั่งซื้อขั้นต่ำเป็นค่าติดลบ

- stock_balances.quantity >= 0: ป้องกันยอดสินค้าคงเหลือติดลบ

- stock_movements.quantity_change <> 0: ป้องกันการบันทึกรายการเคลื่อนไหวที่ไม่มีการเปลี่ยนแปลงจำนวนสินค้า

- stock_documents.type: กำหนดให้ประเภทเอกสารเป็นค่าที่ระบบรองรับเท่านั้น

**2.3 Foreign Key Constraints**
Foreign Key ทุกตัวกำหนด ON UPDATE CASCADE และ ON DELETE RESTRICT โดยมีเหตุผลดังนี้

- ON UPDATE CASCADE: เมื่อมีการเปลี่ยนค่า Primary Key ของข้อมูลต้นทาง ระบบจะปรับค่า Foreign Key ที่อ้างอิงให้สอดคล้องกัน
- ON DELETE RESTRICT: ป้องกันการลบข้อมูลต้นทางที่ยังมีข้อมูลอื่นอ้างอิงอยู่ เพื่อรักษาความถูกต้องของข้อมูลและประวัติธุรกรรม

- stock_balances.product_id อ้างอิง products.id เพื่อป้องกันการสร้างยอดคงเหลือให้กับสินค้าที่ไม่มีอยู่

- stock_balances.warehouse_id อ้างอิง warehouses.id เพื่อป้องกันการสร้างยอดคงเหลือให้กับคลังที่ไม่มีอยู่

- stock_documents.created_by อ้างอิง users.id เพื่อให้ตรวจสอบผู้สร้างเอกสารได้

- stock_documents.reverses_id อ้างอิง stock_documents.id เพื่อให้เอกสาร Reversal เชื่อมโยงกับเอกสารต้นฉบับได้

- stock_movements.document_id อ้างอิง stock_documents.id เพื่อให้รายการเคลื่อนไหวสินค้าเชื่อมโยงกับเอกสารที่เกี่ยวข้องได้

- stock_movements.product_id อ้างอิง products.id เพื่อป้องกันการบันทึกการเคลื่อนไหวของสินค้าที่ไม่มีอยู่

- stock_movements.warehouse_id อ้างอิง warehouses.id เพื่อป้องกันการบันทึกการเคลื่อนไหวของคลังที่ไม่มีอยู่

## 3. Indexes
Index คือโครงสร้างที่ช่วยให้ฐานข้อมูลค้นหาข้อมูลได้รวดเร็วขึ้น โดยแบ่งออกเป็น 2 ประเภท ได้แก่ Unique Index และ Regular Index

### 3.1 Unique Index

Unique Index ใช้ป้องกันไม่ให้ข้อมูลใน Column ที่กำหนดมีค่าซ้ำกัน และยังช่วยเพิ่มประสิทธิภาพในการค้นหาข้อมูลด้วย

#### 1. `ux_users_email`

- **Table:** `users`
- **Columns:** `email`
- **Purpose:** ป้องกันอีเมลของผู้ใช้ซ้ำกัน
- **รองรับ Endpoint:** ไม่มี endpoint ที่ค้นหาด้วย email โดยตรง เพราะระบบยังไม่มี API สร้างหรือแก้ไขผู้ใช้ ใช้ตอน Seed เพื่อค้นหาผู้ใช้จาก email และกันผู้ใช้ซ้ำ

#### 2. `ux_products_sku`

- **Table:** `products`
- **Columns:** `sku`
- **Purpose:** ป้องกัน SKU ของสินค้าซ้ำกัน
- **รองรับ Endpoint:** `POST /api/v1/products` และ `PUT /api/v1/products/:id` ถ้า SKU ซ้ำ ฐานข้อมูลจะปฏิเสธ แล้ว API ตอบ `SKU_ALREADY_EXISTS`

#### 3. `ux_warehouses_code`

- **Table:** `warehouses`
- **Columns:** `code`
- **Purpose:** ป้องกันรหัสคลังสินค้าซ้ำกัน
- **รองรับ Endpoint:** `POST /api/v1/warehouses` และ `PUT /api/v1/warehouses/:id` ถ้ารหัสคลังซ้ำ ฐานข้อมูลจะปฏิเสธการบันทึก

#### 4. `ux_balances_product_wh`

- **Table:** `stock_balances`
- **Columns:** `product_id`, `warehouse_id`
- **Purpose:** ป้องกันสินค้ารายการเดียวกันมี Stock Balance ซ้ำในคลังเดียวกัน
- **รองรับ Endpoint:** `POST /api/v1/transactions/receive`, `/issue`, `/transfer`, `/adjust`, `/:id/reversal` (ค้นหาและล็อกยอดด้วย `product_id` + `warehouse_id`), `GET /api/v1/stock-balances?product_id=` และ `GET /api/v1/low-stock` (JOIN ยอดคงเหลือด้วย `product_id`)

#### 5. `ux_documents_doc_no`

- **Table:** `stock_documents`
- **Columns:** `doc_no`
- **Purpose:** ป้องกันเลขที่เอกสารซ้ำกัน
- **รองรับ Endpoint:** `POST /api/v1/transactions/receive`, `/issue`, `/transfer`, `/adjust`, `/:id/reversal` (รับประกันว่าเลขเอกสารที่สร้างไม่ซ้ำ)

#### 6. `ux_documents_reverses_id`

- **Table:** `stock_documents`
- **Columns:** `reverses_id`
- **Purpose:** ป้องกันเอกสารต้นฉบับถูก Reversal มากกว่าหนึ่งครั้ง
- **รองรับ Endpoint:** `POST /api/v1/transactions/:id/reversal` (ตรวจว่าเอกสารถูกกลับรายการแล้วหรือยัง → `ALREADY_REVERSED`) และ `GET /api/v1/movements` (คำนวณ `is_reversed`)

**หมายเหตุ:** `ux_documents_reverses_id` อนุญาตให้มีค่า `NULL` ได้หลายรายการ เนื่องจากเอกสารทั่วไปไม่ได้เป็นเอกสาร Reversal แต่เอกสารต้นฉบับหนึ่งรายการจะถูกอ้างอิงเพื่อ Reversal ได้เพียงครั้งเดียว

### 3.2 Regular Index

Regular Index ใช้ช่วยเพิ่มประสิทธิภาพในการค้นหาข้อมูล โดยไม่ได้บังคับให้ค่าของ Column ต้องไม่ซ้ำกัน

#### 1. `idx_balances_warehouse`

- **Table:** `stock_balances`
- **Columns:** `warehouse_id`
- **Purpose:** ช่วยค้นหายอดสินค้าตามคลังสินค้า
- **รองรับ Endpoint:** `GET /api/v1/stock-balances?warehouse_id=`

#### 2. `idx_movements_document`

- **Table:** `stock_movements`
- **Columns:** `document_id`
- **Purpose:** ช่วยค้นหารายการเคลื่อนไหวของสินค้าตามเอกสาร
- **รองรับ Endpoint:** `POST /api/v1/transactions/:id/reversal` (ดึง Movement ทั้งหมดของเอกสารต้นฉบับมาสร้างรายการกลับ)

#### 3. `idx_movements_product_created`

- **Table:** `stock_movements`
- **Columns:** `product_id`, `created_at`
- **Purpose:** รองรับการค้นหารายการเคลื่อนไหวตามสินค้าและช่วงเวลา
- **รองรับ Endpoint:** `GET /api/v1/movements?product_id=&from=&to=`

#### 4. `idx_movements_warehouse_created`

- **Table:** `stock_movements`
- **Columns:** `warehouse_id`, `created_at`
- **Purpose:** ช่วยค้นหารายการเคลื่อนไหวตามคลังสินค้าและช่วงเวลา
- **รองรับ Endpoint:** `GET /api/v1/movements?warehouse_id=&from=&to=`

**หมายเหตุ:** Index ของ `stock_movements` ที่มี `created_at` เป็น Column ที่สอง ช่วยทั้งการกรองช่วงเวลา (`from`, `to`) และการเรียงลำดับล่าสุดก่อน

### 3.3 Index Summary

- **Unique Index:** 6 รายการ
- **Regular Index:** 4 รายการ
- **Total:** 10 รายการ

หมายเหตุ: Primary Key ของแต่ละตารางมี Index ที่ PostgreSQL สร้างให้อัตโนมัติ ซึ่งไม่นับรวมในรายการข้างต้น



## 4. Concurrency Control

ระบบอาจเกิดปัญหาข้อมูลไม่ถูกต้องเมื่อมีหลาย Request เข้ามาแก้ไข Stock Balance ของสินค้าเดียวกันในเวลาเดียวกัน เช่น สินค้าในคลังมีจำนวน 10 ชิ้น แต่มี Request สองรายการส่งคำสั่งเบิกสินค้า 7 ชิ้นและ 6 ชิ้นเข้ามาพร้อมกัน หากทั้งสอง Request อ่านยอดคงเหลือก่อนที่อีก Request จะเปลี่ยนแปลงข้อมูล อาจทำให้มีการเบิกสินค้าเกินจำนวนที่มีอยู่จริง

ระบบจึงใช้วิธีป้องกันปัญหาดังนี้

1. **Database Transaction:** ใช้ Transaction ครอบคลุมการสร้าง Stock Document การเปลี่ยนแปลง Stock Balance และการบันทึก Stock Movement หากขั้นตอนใดเกิดข้อผิดพลาด ระบบจะ Rollback การเปลี่ยนแปลงทั้งหมด

2. **Row-Level Lock:** ใช้ `SELECT ... FOR UPDATE` ผ่าน `GetBalanceForUpdate()` เพื่อล็อกแถว Stock Balance ที่กำลังแก้ไข ทำให้ Request อื่นต้องรอจนกว่า Transaction ปัจจุบันจะเสร็จสิ้น

3. **Atomic Update:** ใช้คำสั่ง UPDATE เพื่อเปลี่ยนแปลงจำนวนสินค้าภายใน Database โดยตรง พร้อมเงื่อนไข `quantity + change >= 0` เพื่อป้องกันจำนวนสินค้าติดลบ

4. **Database Constraint:** กำหนด `CHECK (quantity >= 0)` ในตาราง `stock_balances` เพื่อป้องกันการบันทึกจำนวนสินค้าติดลบ และใช้ Unique Index ที่ `stock_documents.reverses_id` เพื่อป้องกันการ Reversal เอกสารต้นฉบับซ้ำ

5. **Consistent Lock Order:** กรณีต้องล็อก Stock Balance หลายรายการ ระบบจะเรียงลำดับตาม Product ID และ Warehouse ID ก่อนล็อก เพื่อลดโอกาสเกิด Deadlock

วิธีเหล่านี้ช่วยให้การเปลี่ยนแปลง Stock Balance และ Stock Movement มีความสอดคล้องกัน แม้มีหลาย Request เข้ามาทำงานพร้อมกัน

## 5. Design Alternatives

### 5.1 ใช้ VARCHAR ร่วมกับ CHECK Constraint แทน PostgreSQL ENUM
ระบบเลือกจัดเก็บประเภทเอกสารใน Column `type` ของตาราง `stock_documents` โดยใช้ `VARCHAR(50)` ร่วมกับ `CHECK Constraint` เพื่อกำหนดประเภทเอกสารที่อนุญาต ได้แก่ `receive`, `issue`, `transfer`, `adjust` และ `reversal`

เหตุผลที่ไม่เลือกใช้ PostgreSQL ENUM คือ การใช้ VARCHAR ร่วมกับ CHECK Constraint ทำให้สามารถกำหนดและปรับเปลี่ยนรายการประเภทเอกสารที่อนุญาตได้ผ่าน Constraint โดยไม่ต้องจัดการชนิด ENUM แยกต่างหาก

### 5.2 เก็บ Stock Balance แยกจาก Stock Movement แทนการคำนวณทุกครั้ง
ระบบเลือกจัดเก็บยอดสินค้าคงเหลือปัจจุบันไว้ในตาราง `stock_balances` และบันทึกประวัติการเปลี่ยนแปลงไว้ในตาราง `stock_movements`

ทางเลือกที่ไม่ได้เลือกคือ การคำนวณยอดสินค้าคงเหลือจากรายการ Stock Movement ทุกครั้งที่มีการเรียกดูข้อมูล

เหตุผลที่เลือกจัดเก็บ Stock Balance แยกต่างหาก คือ ช่วยให้เรียกดูยอดสินค้าคงเหลือได้รวดเร็วขึ้น และยังสามารถใช้ Stock Movement ตรวจสอบประวัติการเปลี่ยนแปลงของสินค้าได้ โดยระบบใช้ Transaction เพื่อควบคุมให้ข้อมูลทั้งสองตารางสอดคล้องกัน
