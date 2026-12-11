### 4. API spec
## 4.1 ข้อตกลงร่วม (Common API Conventions)
**Base Path**
API หลักของระบบใช้ Base Path ดังนี้  /api/v1

**Authentication**
API ภายใต้ /api/v1 ต้องส่ง Header X-User-ID เพื่อระบุผู้ใช้งานที่กำลังเรียก API โดยระบบจะตรวจสอบว่ามีผู้ใช้ ID ดังกล่าวอยู่ในฐานข้อมูลหรือไม่ และตรวจสอบสิทธิ์ตาม Role ของผู้ใช้

ตัวอย่าง:

    X-User-ID: 1

หมายเหตุ: GET /health เป็น Endpoint สำหรับตรวจสอบสถานะระบบ ไม่ต้องส่ง X-User-ID

**Content-Type**
สำหรับ Request ที่ส่งข้อมูล JSON ให้กำหนด Header ดังนี้
    Content-Type: application/json

**Date and Time Format**

ข้อมูลวันที่และเวลาที่มี Timezone ให้ใช้รูปแบบ ISO 8601 โดยระบุ Timezone หรือ UTC Offset ให้ชัดเจน เช่น

2026-12-08T09:30:00+07:00
2026-12-08T02:30:00Z

**Pagination**
Endpoint ที่รองรับการแบ่งหน้าจะใช้ Query Parameters ดังนี้

- page
    - Type: Integer
    - Default: 1
    - หมายถึงหมายเลขหน้าที่ต้องการ โดยเริ่มต้นจากหน้า 1

- page_size
    - Type: Integer
    - Default: 20
    - หมายถึงจำนวนรายการต่อหน้า
    - ค่าสูงสุดที่อนุญาตคือ 100

ตัวอย่าง Request:
GET /api/v1/products/?page=1&page_size=20

ตัวอย่าง Response:
{
  "data": [],
  "page": 1,
  "page_size": 20,
  "total": 135
}

คำอธิบาย Response:
- data คือรายการข้อมูลของหน้าปัจจุบัน
- page คือหมายเลขหน้าปัจจุบัน
- page_size คือจำนวนรายการต่อหน้า
- total คือจำนวนรายการทั้งหมดที่ตรงกับเงื่อนไขการค้นหา ก่อนแบ่งหน้า

## 4.2 ตาราง Error Codes ทั้งหมดของระบบ

ระบบใช้ Error Response รูปแบบเดียวกันสำหรับข้อผิดพลาดทุกประเภท ดังนี้

```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "ข้อความอธิบายข้อผิดพลาด"
  }
}
```

**รายการ Error Codes**

| Error Code | HTTP Status | Description |
|---|---:|---|
| `VALIDATION_ERROR` | 400 | ข้อมูล Request ไม่ถูกต้อง เช่น JSON ไม่ถูกต้อง, ID ไม่ถูกต้อง หรือค่าที่ส่งมาไม่ผ่าน Validation |
| `UNAUTHENTICATED` | 401 | ไม่ได้ส่ง `X-User-ID` หรือไม่พบผู้ใช้ในระบบ |
| `FORBIDDEN` | 403 | ผู้ใช้ไม่มีสิทธิ์ดำเนินการตาม Role ที่กำหนด |
| `PRODUCT_NOT_FOUND` | 404 | ไม่พบสินค้าที่ระบุ |
| `WAREHOUSE_NOT_FOUND` | 404 | ไม่พบคลังสินค้าที่ระบุ |
| `DOCUMENT_NOT_FOUND` | 404 | ไม่พบเอกสารที่ระบุ |
| `NOT_FOUND` | 404 | ไม่พบ API Endpoint ที่เรียก |
| `METHOD_NOT_ALLOWED` | 405 | ไม่รองรับ HTTP Method ที่เรียก |
| `WAREHOUSE_CODE_TAKEN` | 409 | รหัสคลังสินค้าซ้ำ |
| `INSUFFICIENT_STOCK` | 409 | จำนวนสินค้าในคลังไม่เพียงพอสำหรับการดำเนินรายการ |
| `DOC_NO_TAKEN` | 409 | เลขที่เอกสารซ้ำ |
| `PRODUCT_INACTIVE` | 409 | สินค้าถูกปิดใช้งาน |
| `WAREHOUSE_INACTIVE` | 409 | คลังสินค้าถูกปิดใช้งาน |
| `SKU_ALREADY_EXISTS` | 409 | รหัสสินค้าซ้ำ |
| `ALREADY_REVERSED` | 409 | เอกสารถูกทำ Reversal ไปแล้ว หรือไม่สามารถทำ Reversal ซ้ำได้ |
| `BAD_REQUEST` | ตาม Fiber Error | ข้อผิดพลาดจาก Fiber ที่ไม่ได้กำหนด Error Code เฉพาะไว้ โดยใช้ HTTP Status Code จาก Fiber Error โดยตรง |
| `INTERNAL_ERROR` | 500 | เกิดข้อผิดพลาดภายในระบบที่ไม่คาดคิด |

**หมายเหตุ**

- `AppError` จะถูกแปลงเป็น Response โดยใช้ HTTP Status, Error Code และ Message ที่กำหนดไว้
- Fiber Error จะถูกแปลงเป็น Error Code ตามประเภทของข้อผิดพลาด
- ข้อผิดพลาดที่ไม่คาดคิดจะถูกบันทึกรายละเอียดไว้ใน Server Log และส่งข้อความทั่วไปกลับไปยัง Client เพื่อไม่เปิดเผยรายละเอียดภายในระบบ
- Error Response ทุกประเภทใช้โครงสร้าง JSON เดียวกัน

## 4.3 รายการ Endpoint

### 4.3.1 Health Check
**Method:** GET
**Path:** `/health`
**Description:** ตรวจสอบว่า API ยังทำงานอยู่หรือไม่
**Role:** ไม่ต้องยืนยันตัวตน (Public Endpoint)
**Headers:**
- ไม่มี
**Path Parameters:**
- ไม่มี
**Query Parameters:**
- ไม่มี
**Request Body:**
- ไม่มี
**Success Response: 200 OK**
```json
{
  "status": "ok"
}
```
**Errors:**
- `500 INTERNAL_ERROR` — เกิดข้อผิดพลาดภายในระบบ

### 4.3.2 Get Current User Profile
**Method:** GET
**Path:** `/api/v1/profile`
**Description:** ดึงข้อมูลโปรไฟล์ของผู้ใช้ที่กำลังเข้าสู่ระบบ โดยใช้ข้อมูลผู้ใช้จาก Authentication Middleware
**Role:** admin, staff
**Headers:**
- `X-User-ID`: integer, required, ต้องเป็น ID ของผู้ใช้ที่มีอยู่ในระบบ
**Path Parameters:**
- ไม่มี
**Query Parameters:**
- ไม่มี
**Request Body:**
- ไม่มี
**Success Response: 200 OK**
```json
{
  "id": 1,
  "name": "Admin User",
  "email": "admin@example.com",
  "role": "admin"
}
```
**Errors:**
- `401 UNAUTHENTICATED` — ไม่มี X-User-ID, รูปแบบ ID ไม่ถูกต้อง, ไม่พบผู้ใช้ หรือไม่พบข้อมูลผู้ใช้ใน Context
- `500 INTERNAL_ERROR` — เกิดข้อผิดพลาดภายในระบบ

### 4.3.3 List Products
**Method:** GET
**Path:** `/api/v1/products/`
**Description:** ดึงรายการสินค้าทั้งหมดในระบบ โดยรองรับการค้นหาจาก SKU หรือชื่อสินค้า (ไม่แยกตัวพิมพ์เล็กและตัวพิมพ์ใหญ่) และรองรับ Pagination รวมถึงแสดงทั้งสินค้าที่ Active และ Inactive
**Role:** admin, staff
**Headers:**
- `X-User-ID`: integer, required, ต้องเป็น ID ของผู้ใช้ที่มีอยู่ในระบบ
**Path Parameters:**
- ไม่มี
**Query Parameters:**
- `q`: string, optional, คำค้นหาจาก SKU หรือชื่อสินค้า หากไม่ส่งจะแสดงสินค้าทั้งหมด
- `page`: integer, optional, default 1, ต้องมีค่าตั้งแต่ 1 ขึ้นไป
- `page_size`: integer, optional, default 20, ต้องมีค่าระหว่าง 1–100
**Request Body:**
- ไม่มี
**Success Response: 200 OK**
```json
{
  "data": [
    {
      "id": 1,
      "sku": "P1001",
      "name": "Product A",
      "unit": "piece",
      "reorder_point": 10,
      "is_active": true
    }
  ],
  "page": 1,
  "page_size": 20,
  "total": 10
}
```
**Errors:**
- `400 VALIDATION_ERROR` — ค่า page หรือ page_size ไม่ถูกต้อง
- `401 UNAUTHENTICATED` — ไม่มี X-User-ID, รูปแบบ ID ไม่ถูกต้อง หรือไม่พบผู้ใช้
- `403 FORBIDDEN` — ผู้ใช้ไม่มี Role ที่ได้รับอนุญาต (admin หรือ staff)
- `500 INTERNAL_ERROR` — เกิดข้อผิดพลาดภายในระบบระหว่างดึงข้อมูลสินค้า

### 4.3.4 Get Product by ID
**Method:** GET
**Path:** `/api/v1/products/:id`
**Description:** ดึงรายละเอียดสินค้าตาม Product ID
**Role:** admin, staff
**Headers:**
- `X-User-ID`: integer, required, ต้องเป็น ID ของผู้ใช้ที่มีอยู่ในระบบ
**Path Parameters:**
- `id`: integer, required, ต้องเป็นจำนวนเต็มมากกว่า 0
**Query Parameters:**
- ไม่มี
**Request Body:**
- ไม่มี
**Success Response: 200 OK**
```json
{
  "id": 1,
  "sku": "P001",
  "name": "สินค้า A",
  "unit": "ชิ้น",
  "reorder_point": 10,
  "is_active": true
}
```
**Errors:**
- `400 VALIDATION_ERROR` — id ไม่ถูกต้องหรือมีค่าเป็น 0
- `401 UNAUTHENTICATED` — ไม่มี X-User-ID, รูปแบบ ID ไม่ถูกต้อง หรือไม่พบผู้ใช้
- `403 FORBIDDEN` — ผู้ใช้ไม่มี Role ที่ได้รับอนุญาต (admin หรือ staff)
- `404 PRODUCT_NOT_FOUND` — ไม่พบสินค้าตาม ID ที่ระบุ
- `500 INTERNAL_ERROR` — เกิดข้อผิดพลาดภายในระบบระหว่างค้นหาสินค้า

### 4.3.5 POST Products
**Method:** POST
**Path:** `/api/v1/products/`
**Description:** สร้างสินค้าใหม่ โดยผู้ใช้ต้องระบุ SKU ด้วยตนเอง และระบบกำหนด ID กับสถานะเริ่มต้นให้อัตโนมัติ
**Role:** admin
**Headers:**
- `X-User-ID`: integer, required, ต้องเป็น ID ของผู้ใช้ที่มีอยู่ในระบบ
- `Content-Type`: application/json
**Path Parameters:**
- ไม่มี
**Query Parameters:**
- ไม่มี
**Request Body:**
- Body :
    `sku`        string required, ต้องไม่เป็นค่าว่างหรือมีแต่ช่องว่าง
    `name`       string required, 	ต้องไม่เป็นค่าว่างหรือมีแต่ช่องว่าง
	  `unit`       string required, ต้องไม่เป็นค่าว่างหรือมีแต่ช่องว่าง
	  `reorder_point` int    Optional, ต้องมีค่าตั้งแต่ 0 ขึ้นไป หากไม่ส่งค่าจะใช้ 0
ไม่ต้องส่ง id และ is_active เพราะระบบกำหนดค่าเหล่านี้ให้อัตโนมัติ
**Example Request:**
```json
{
  "sku": "P1007",
  "name": "สินค้า M",
  "unit": "กระป๋อง",
  "reorder_point": 20
}
```
**Success Response: 201 Created**
```json
{
  "id": 198,
  "sku": "P1007",
  "name": "สินค้า M",
  "unit": "กระป๋อง",
  "reorder_point": 20,
  "is_active": true
}
```
**Errors:**
- `400 VALIDATION_ERROR` — JSON ไม่ถูกต้อง, sku, name หรือ unit เป็นค่าว่าง หรือ reorder_point น้อยกว่า 0
- `401 UNAUTHENTICATED` — ไม่มี X-User-ID, รูปแบบ ID ไม่ถูกต้อง หรือไม่พบผู้ใช้
- `403 FORBIDDEN` — ผู้เรียกไม่มี Role admin
- `409 SKU_ALREADY_EXISTS` — SKU ที่ระบุมีอยู่ในระบบแล้ว
- `500 INTERNAL_ERROR` — เกิดข้อผิดพลาดภายในระบบ เช่น ปัญหาจากฐานข้อมูลหรือการสร้าง SKU

### 4.3.6 PUT Products
**Method:** PUT
**Path:** `/api/v1/products/:id`
**Description:** แก้ไขข้อมูลสินค้า
**Role:** admin
**Headers:**
- `X-User-ID`: integer, required, ต้องเป็น ID ของผู้ใช้ที่มีอยู่ในระบบ
- `Content-Type`: application/json
**Path Parameters:**
- `id`: integer, required, ต้องเป็นจำนวนเต็มมากกว่า 0
**Query Parameters:**
- ไม่มี
**Request Body:**
- Body :
  `sku`           string     Optional, หากส่งมา ต้องไม่เป็นค่าว่างหรือมีแต่ช่องว่าง และต้องไม่ซ้ำกับ SKU ของสินค้าอื่น
  `name`          string     Optional, หากส่งมา ต้องไม่เป็นค่าว่างหรือมีแต่ช่องว่าง
	`unit`          string     Optional, หากส่งมา ต้องไม่เป็นค่าว่างหรือมีแต่ช่องว่าง
	`reorder_point` int        Optional, หากส่งมา ต้องมีค่าตั้งแต่ 0 ขึ้นไป
	`is_active`     bool       Optional, สามารถส่ง true หรือ false ได้

หมายเหตุ:
- หากไม่ส่ง Field ใดมา จะคงค่าเดิมของ Field นั้นไว้
- sku สามารถแก้ไขได้ แต่ต้องไม่ซ้ำกับ SKU ของสินค้าอื่น
- reorder_point สามารถส่งค่า 0 ได้
- is_active สามารถส่งค่า false เพื่อปิดใช้งานสินค้าได้

**Example Request:**
```json
{
  "sku": "P012",
  "name": "สินค้า N",
  "unit": "อัน",
  "reorder_point": 10
}
```
**Success Response: 200 OK**
```json
{
  "id": 198,
  "sku": "P012",
  "name": "สินค้า N",
  "unit": "อัน",
  "reorder_point": 10,
  "is_active": true
}
```
**Errors:**
- `400 VALIDATION_ERROR` —  ID ไม่ถูกต้อง, JSON ไม่ถูกต้อง, SKU, ชื่อหรือหน่วยเป็นค่าว่าง หรือ reorder_point ติดลบ
- `401 UNAUTHENTICATED` — ไม่มี X-User-ID, รูปแบบ ID ไม่ถูกต้อง หรือไม่พบผู้ใช้
- `403 FORBIDDEN` — ผู้เรียกไม่มี Role admin
- `404 PRODUCT_NOT_FOUND` — ไม่พบสินค้าตาม ID ที่ระบุ
- `409 SKU_ALREADY_EXISTS` — SKU ที่ระบุมีอยู่ในระบบแล้ว
- `500 INTERNAL_ERROR` — เกิดข้อผิดพลาดภายในระบบ เช่น ปัญหาจากฐานข้อมูลหรือการสร้าง SKU

### 4.3.7 Get List Warehouses
**Method:** GET
**Path:** `/api/v1/warehouses/`
**Description:** ดึงรายการคลังสินค้าทั้งหมดในระบบ โดยรองรับ Pagination และแสดงทั้งคลังสินค้าที่ Active และ Inactive
**Role:** admin, staff
**Headers:**
- `X-User-ID`: integer, required, ต้องเป็น ID ของผู้ใช้ที่มีอยู่ในระบบ
**Path Parameters:**
- ไม่มี
**Query Parameters:**
- `page`: integer, optional, default 1, ต้องมีค่าตั้งแต่ 1 ขึ้นไป
- `page_size`: integer, optional, default 20, ต้องมีค่าระหว่าง 1–100
**Request Body:**
- ไม่มี
**Success Response: 200 OK**
```json
{
  "data": [
    {
      "id": 1,
      "code": "WH-A",
      "name": "คลังหลัก",
      "is_active": true
    },
    {
      "id": 2,
      "code": "WH-B",
      "name": "คลังสาขา3",
      "is_active": false
    }
  ],
  "page": 1,
  "page_size": 2,
  "total": 4
}
```
**Errors:**
- `400 VALIDATION_ERROR` — ค่า page หรือ page_size ไม่ถูกต้อง
- `401 UNAUTHENTICATED` — ไม่มี X-User-ID, รูปแบบ ID ไม่ถูกต้อง หรือไม่พบผู้ใช้
- `403 FORBIDDEN` — ผู้ใช้ไม่มี Role ที่ได้รับอนุญาต (admin หรือ staff)
- `500 INTERNAL_ERROR` — เกิดข้อผิดพลาดภายในระบบระหว่างดึงข้อมูลคลังสินค้า

### 4.3.8 Get Warehouse by ID
**Method:** GET
**Path:** `/api/v1/warehouses/:id`
**Description:** ดึงรายละเอียดคลังสินค้าตาม Warehouse ID
**Role:** admin, staff
**Headers:**
- `X-User-ID`: integer, required, ต้องเป็น ID ของผู้ใช้ที่มีอยู่ในระบบ
**Path Parameters:**
- `id`: integer, required, ต้องเป็นจำนวนเต็มมากกว่า 0
**Query Parameters:**
- ไม่มี
**Request Body:**
- ไม่มี
**Success Response: 200 OK**
```json
{
  "id": 1,
  "code": "WH-A",
  "name": "คลังหลัก",
  "is_active": true
}
```
**Errors:**
- `400 VALIDATION_ERROR` — id ไม่ถูกต้องหรือมีค่าเป็น 0
- `401 UNAUTHENTICATED` — ไม่มี X-User-ID, รูปแบบ ID ไม่ถูกต้อง หรือไม่พบผู้ใช้
- `403 FORBIDDEN` — ผู้ใช้ไม่มี Role ที่ได้รับอนุญาต (admin หรือ staff)
- `404 WAREHOUSE_NOT_FOUND` — ไม่พบคลังสินค้าตาม ID ที่ระบุ
- `500 INTERNAL_ERROR` — เกิดข้อผิดพลาดภายในระบบระหว่างค้นหาคลังสินค้า

### 4.3.9 POST Warehouse
**Method:** POST
**Path:** `/api/v1/warehouses/`
**Description:** สร้างคลังสินค้าใหม่ 
**Role:** admin
**Headers:**
- `X-User-ID`: integer, required, ต้องเป็น ID ของผู้ใช้ที่มีอยู่ในระบบ
- `Content-Type`: application/json
**Path Parameters:**
- ไม่มี
**Query Parameters:**
- ไม่มี
**Request Body:**
- Body :
    `code`         string required, 	ต้องไม่เป็นค่าว่างหรือมีแต่ช่องว่างและไม่ซ้ำกัน
	`name`         string required, ต้องไม่เป็นค่าว่างหรือมีแต่ช่องว่าง

**Example Request:**
```json
{
  "code": "WH-E",
  "name": "คลังสาขา4"
}
```
**Success Response: 201 Created**
```json
{
  "id": 43,
  "code": "WH-E",
  "name": "คลังสาขา4",
  "is_active": true
}
```
**Errors:**
- `400 VALIDATION_ERROR` — JSON ไม่ถูกต้อง, name หรือ code เป็นค่าว่าง 
- `401 UNAUTHENTICATED` — ไม่มี X-User-ID, รูปแบบ ID ไม่ถูกต้อง หรือไม่พบผู้ใช้
- `403 FORBIDDEN` — ผู้เรียกไม่มี Role admin
- `409 WAREHOUSE_CODE_TAKEN` — รหัสคลังสินค้าซ้ำ
- `500 INTERNAL_ERROR` — เกิดข้อผิดพลาดภายในระบบ เช่น ปัญหาจากฐานข้อมูล

### 4.3.10 PUT Warehouse
**Method:** PUT
**Path:** `/api/v1/warehouses/:id`
**Description:** แก้ไขข้อมูลคลังสินค้า
**Role:** admin
**Headers:**
- `X-User-ID`: integer, required, ต้องเป็น ID ของผู้ใช้ที่มีอยู่ในระบบ
- `Content-Type`: application/json
**Path Parameters:**
- `id`: integer, required, ต้องเป็นจำนวนเต็มมากกว่า 0
**Query Parameters:**
- ไม่มี
**Request Body:**
- Body :
	`name`         string     Optional, หากส่งมา ต้องไม่เป็นค่าว่างหรือมีแต่ช่องว่าง
	`is_active`    bool       Optional, สามารถส่ง true หรือ false ได้

หมายเหตุ:
- หากไม่ส่ง Field ใดมา จะคงค่าเดิมของ Field นั้นไว้
- is_active สามารถส่งค่า false เพื่อปิดใช้งานคลังสินค้าได้

**Example Request:**
```json
{
  "name": "คลังสาขา1",
  "is_active": true
}
```
**Success Response: 200 OK**
```json
{
  "id": 13,
  "code": "WH- D",
  "name": "คลังสาขา1",
  "is_active": true
}
```
**Errors:**
- `400 VALIDATION_ERROR` — ID ไม่ถูกต้อง, JSON ไม่ถูกต้อง หรือชื่อคลังสินค้าเป็นค่าว่างหรือมีแต่ช่องว่าง
- `401 UNAUTHENTICATED` — ไม่มี X-User-ID, รูปแบบ ID ไม่ถูกต้อง หรือไม่พบผู้ใช้
- `403 FORBIDDEN` — ผู้เรียกไม่มี Role admin
- `404 WAREHOUSE_NOT_FOUND` —  ไม่พบคลังสินค้าตาม ID ที่ระบุ
- `500 INTERNAL_ERROR` — เกิดข้อผิดพลาดภายในระบบ เช่น ปัญหาจากฐานข้อมูล

### 4.3.11 POST transactions/receive
**Method:** POST
**Path:** `/api/v1/transactions/receive`
**Description:** รับสินค้าเข้าในคลังสินค้า
**Role:** admin, staff
**Headers:**
- `X-User-ID`: integer, required, ต้องเป็น ID ของผู้ใช้ที่มีอยู่ในระบบ
- `Content-Type`: `application/json`
**Path Parameters:**
- ไม่มี
**Query Parameters:**
- ไม่มี
**Request Body:**
- Body :
	`warehouse_id`      int, required,	ต้องมากกว่า 0
	`lines`             array, Required, ต้องมี 1–100 รายการ
        `product_id`    int, required, 	ต้องมากกว่า 0 และต้องห้ามซ้ำในเอกสารเดียวกัน
        `quantity`      int, required, ต้องอยู่ระหว่าง 1–1,000,000


**Example Request:**
```json
{
  "warehouse_id": 1,
  "lines": [
    {
      "product_id": 1,
      "quantity": 10
    },
    {
      "product_id": 2,
      "quantity": 20
    }
  ]
}
```
**Success Response: 201 Created**
```json
{
  "id": 76,
  "doc_no": "GR-0006",
  "type": "receive",
  "created_by": 1,
  "created_at": "2026-12-08T10:21:40.4319486Z",
  "reverses_id": null,
  "movements": [
    {
      "product_id": 1,
      "warehouse_id": 1,
      "quantity_change": 10
    },
    {
      "product_id": 2,
      "warehouse_id": 1,
      "quantity_change": 20
    }
  ]
}
```
**Errors:**
- `400 VALIDATION_ERROR` — JSON ไม่ถูกต้อง, warehouse_id ไม่ถูกต้อง, lines มีน้อยกว่า 1 หรือมากกว่า 100 รายการ, product_id ไม่ถูกต้องหรือซ้ำกัน หรือ quantity ไม่อยู่ระหว่าง 1–1,000,000
- `401 UNAUTHENTICATED` — ไม่มี X-User-ID, รูปแบบ ID ไม่ถูกต้อง หรือไม่พบผู้ใช้
- `403 FORBIDDEN` — ผู้เรียกไม่มี Role admin หรือ staff
- `404 WAREHOUSE_NOT_FOUND` — ไม่พบคลังสินค้าที่ระบุ
- `404 PRODUCT_NOT_FOUND` — ไม่พบสินค้าที่ระบุ
- `409 WAREHOUSE_INACTIVE` — คลังสินค้าที่ระบุถูกปิดใช้งาน
- `409 PRODUCT_INACTIVE` — สินค้าที่ระบุถูกปิดใช้งาน
- `409 DOC_NO_TAKEN` — เลขที่เอกสารซ้ำ
- `500 INTERNAL_ERROR` — เกิดข้อผิดพลาดภายในระบบ เช่น ปัญหาจากฐานข้อมูล

### 4.3.12 POST transactions/issue
**Method:** POST
**Path:** `/api/v1/transactions/issue`
**Description:** เบิกสินค้าออกจากคลังสินค้า
**Role:** admin, staff
**Headers:**
- `X-User-ID`: integer, required, ต้องเป็น ID ของผู้ใช้ที่มีอยู่ในระบบ
- `Content-Type`: `application/json`
**Path Parameters:**
- ไม่มี
**Query Parameters:**
- ไม่มี
**Request Body:**
- Body :
	`warehouse_id`     int, required,	ต้องมากกว่า 0
	`lines`            array, Required, ต้องมี 1–100 รายการ
        `product_id`   int, required, 	ต้องมากกว่า 0 และต้องห้ามซ้ำในเอกสารเดียวกัน
        `quantity`     int, required, ต้องอยู่ระหว่าง 1–1,000,000

**Example Request:**
```json
{
  "warehouse_id": 1,
  "lines": [
    {
      "product_id": 1,
      "quantity": 10
    },
    {
      "product_id": 2,
      "quantity": 5
    }
  ]
}
```
**Success Response: 201 Created**
```json
{
  "id": 77,
  "doc_no": "IS-0005",
  "type": "issue",
  "created_by": 1,
  "created_at": "2026-12-08T10:34:19.4785683Z",
  "reverses_id": null,
  "movements": [
    {
      "product_id": 1,
      "warehouse_id": 1,
      "quantity_change": -10
    },
    {
      "product_id": 2,
      "warehouse_id": 1,
      "quantity_change": -5
    }
  ]
}
```
**Errors:**
- `400 VALIDATION_ERROR` — JSON ไม่ถูกต้อง, warehouse_id ไม่ถูกต้อง, lines มีน้อยกว่า 1 หรือมากกว่า 100 รายการ, product_id ไม่ถูกต้องหรือซ้ำกัน หรือ quantity ไม่อยู่ระหว่าง 1–1,000,000
- `401 UNAUTHENTICATED` — ไม่มี X-User-ID, รูปแบบ ID ไม่ถูกต้อง หรือไม่พบผู้ใช้
- `403 FORBIDDEN` — ผู้เรียกไม่มี Role admin หรือ staff
- `404 WAREHOUSE_NOT_FOUND` — ไม่พบคลังสินค้าที่ระบุ
- `404 PRODUCT_NOT_FOUND` — ไม่พบสินค้าที่ระบุ
- `409 WAREHOUSE_INACTIVE` — คลังสินค้าที่ระบุถูกปิดใช้งาน
- `409 PRODUCT_INACTIVE` — สินค้าที่ระบุถูกปิดใช้งาน
- `409 INSUFFICIENT_STOCK` — จำนวนสินค้าในคลังไม่เพียงพอต่อการเบิก
- `409 DOC_NO_TAKEN` — เลขที่เอกสารซ้ำ
- `500 INTERNAL_ERROR` — เกิดข้อผิดพลาดภายในระบบ เช่น ปัญหาจากฐานข้อมูล

### 4.3.13	POST transactions/transfer
**Method:** POST
**Path:** `/api/v1/transactions/transfer`
**Description:** โอนสินค้าออกจากคลังต้นทางไปยังคลังปลายทาง
**Role:** admin, staff
**Headers:**
- `X-User-ID`: integer, required, ต้องเป็น ID ของผู้ใช้ที่มีอยู่ในระบบ
- `Content-Type`: `application/json`
**Path Parameters:**
- ไม่มี
**Query Parameters:**
- ไม่มี
**Request Body:**
- Body :
	`from_warehouse_id`   int, required, ต้องมากกว่า 0 และต้องเป็นคลังที่มีอยู่และเปิดใช้งาน
    `to_warehouse_id`     int, required, ต้องมากกว่า 0 ต้องเป็นคลังที่มีอยู่และเปิดใช้งาน และต้องไม่เป็นคลังเดียวกับคลังต้นทาง
    `lines`               array, required, ต้องมี 1–100 รายการ
        `product_id`  int, required, ต้องมากกว่า 0 ต้องเป็นสินค้าที่มีอยู่และเปิดใช้งาน และห้ามซ้ำในเอกสารเดียวกัน
        `quantity`    int, required, ต้องอยู่ระหว่าง 1–1,000,000

**Example Request:**
```json
{
  "from_warehouse_id": 1,
  "to_warehouse_id": 9,
  "lines": [
    {
      "product_id": 1,
      "quantity": 10
    },
    {
      "product_id": 2,
      "quantity": 20
    }
  ]
}
```
**Success Response: 201 Created**
```json
{
  "id": 81,
  "doc_no": "TR-0004",
  "type": "transfer",
  "created_by": 1,
  "created_at": "2026-12-09T02:01:02.9619392Z",
  "reverses_id": null,
  "movements": [
    {
      "product_id": 1,
      "warehouse_id": 1,
      "quantity_change": -10
    },
    {
      "product_id": 1,
      "warehouse_id": 9,
      "quantity_change": 10
    },
    {
      "product_id": 2,
      "warehouse_id": 1,
      "quantity_change": -20
    },
    {
      "product_id": 2,
      "warehouse_id": 9,
      "quantity_change": 20
    }
  ]
}
```
**Errors:**
- `400 VALIDATION_ERROR` — รูปแบบ JSON ไม่ถูกต้อง, warehouse ID ไม่ถูกต้อง, คลังต้นทางและปลายทางเป็นคลังเดียวกัน, lines มีน้อยกว่า 1 หรือมากกว่า 100 รายการ, product ID ไม่ถูกต้องหรือซ้ำกัน, quantity ไม่อยู่ในช่วงที่กำหนด
- `401 UNAUTHENTICATED` — ไม่มี X-User-ID, รูปแบบ ID ไม่ถูกต้อง หรือไม่พบผู้ใช้
- `403 FORBIDDEN` — ผู้เรียกไม่มี Role admin หรือ staff
- `404 WAREHOUSE_NOT_FOUND` — ไม่พบคลังต้นทางหรือคลังปลายทางที่ระบุ
- `404 PRODUCT_NOT_FOUND` — ไม่พบสินค้าที่ระบุ
- `409 WAREHOUSE_INACTIVE` — คลังต้นทางหรือคลังปลายทางถูกปิดใช้งาน
- `409 PRODUCT_INACTIVE` — สินค้าที่ระบุถูกปิดใช้งาน
- `409 INSUFFICIENT_STOCK` — จำนวนสินค้าในคลังไม่เพียงพอต่อการโอน
- `409 DOC_NO_TAKEN` — เลขที่เอกสารซ้ำ
- `500 INTERNAL_ERROR` — เกิดข้อผิดพลาดภายในระบบ เช่น ปัญหาจากฐานข้อมูล

### 4.3.14	POST transactions/adjust
**Method:** POST
**Path:** `/api/v1/transactions/adjust`
**Description:** ปรับยอดสินค้าในคลังให้ตรงกับจำนวนสินค้าที่ตรวจนับได้จริง
**Role:** admin, staff
**Headers:**
- `X-User-ID`: integer, required, ต้องเป็น ID ของผู้ใช้ที่มีอยู่ในระบบ
- `Content-Type`: `application/json`
**Path Parameters:**
- ไม่มี
**Query Parameters:**
- ไม่มี
**Request Body:**
- Body :
    `warehouse_id`  int, required, ต้องมากกว่า 0 และต้องเป็นคลังที่มีอยู่และเปิดใช้งาน
    `lines`         array, required, ต้องมี 1–100 รายการ
        `product_id`    int, required, ต้องมากกว่า 0 ต้องเป็นสินค้าที่มีอยู่และเปิดใช้งาน และห้ามซ้ำในเอกสารเดียวกัน
        `actual_quantity`   int, required, จำนวนสินค้าที่ตรวจนับได้จริง ต้องอยู่ระหว่าง 0–1,000,000

**Example Request:**
```json
{
  "warehouse_id": 1,
  "lines": [
    {
      "product_id": 1,
      "actual_quantity": 60
    }
  ]
}
```
**Success Response: 201 Created**
    กรณีมีการเปลี่ยนแปลงยอดสินค้า
```json
{
  "id": 82,
  "doc_no": "AD-0004",
  "type": "adjust",
  "created_by": 1,
  "created_at": "2026-12-09T02:16:51.0770216Z",
  "reverses_id": null,
  "movements": [
    {
      "product_id": 1,
      "warehouse_id": 1,
      "quantity_change": -45
    }
  ]
}
```
**Success Response: 200 OK**
    กรณีไม่มีการเปลี่ยนแปลงยอดสินค้า
```json
{
  "message": "ไม่มีการเปลี่ยนแปลงยอดสินค้า"
}
```

**Errors:**
- `400 VALIDATION_ERROR` — รูปแบบ JSON ไม่ถูกต้อง, warehouse ID ไม่ถูกต้อง, lines มีน้อยกว่า 1 หรือมากกว่า 100 รายการ, product ID ไม่ถูกต้องหรือซ้ำกัน, actual_quantity ไม่อยู่ในช่วง 0–1,000,000 หรือไม่สามารถปรับยอดสินค้าได้
- `401 UNAUTHENTICATED` — ไม่มี X-User-ID, รูปแบบ ID ไม่ถูกต้อง หรือไม่พบผู้ใช้
- `403 FORBIDDEN` — ผู้เรียกไม่มี Role admin หรือ staff
- `404 WAREHOUSE_NOT_FOUND` — ไม่พบคลังสินค้าที่ระบุ
- `404 PRODUCT_NOT_FOUND` — ไม่พบสินค้าที่ระบุ
- `409 WAREHOUSE_INACTIVE` — คลังสินค้าที่ระบุถูกปิดใช้งาน
- `409 PRODUCT_INACTIVE` — สินค้าที่ระบุถูกปิดใช้งาน
- `409 DOC_NO_TAKEN` — เลขที่เอกสารซ้ำ
- `500 INTERNAL_ERROR` — เกิดข้อผิดพลาดภายในระบบ เช่น ปัญหาจากฐานข้อมูล

### 4.3.15	POST transactions/:id/reversal
**Method:** POST
**Path:** `/api/v1/transactions/:id/reversal`
**Description:** ย้อนกลับรายการเคลื่อนไหวสินค้าจากเอกสารธุรกรรมต้นฉบับ โดยสร้างเอกสาร Reversal ใหม่
**Role:** admin, staff
**Headers:**
- `X-User-ID`: integer, required, ต้องเป็น ID ของผู้ใช้ที่มีอยู่ในระบบ
**Path Parameters:**
- id: integer, required, ID ของเอกสารต้นฉบับ ต้องเป็นจำนวนเต็มบวกและเป็นเอกสารที่มีอยู่ในระบบ
**Query Parameters:**
- ไม่มี
**Request Body:**
- ไม่มี

**Success Response: 201 Created**
```json
{
  "id": 83,
  "doc_no": "RV-0001",
  "type": "reversal",
  "created_by": 1,
  "created_at": "2026-12-09T03:30:00Z",
  "reverses_id": 76,
  "movements": [
    {
      "product_id": 1,
      "warehouse_id": 1,
      "quantity_change": -10
    },
    {
      "product_id": 2,
      "warehouse_id": 1,
      "quantity_change": 10
    }
  ]
}
```

**Errors:**
- `400 VALIDATION_ERROR` — document ID ไม่ถูกต้อง หรือเอกสารต้นฉบับไม่มีรายการเคลื่อนไหวสินค้า
- `401 UNAUTHENTICATED` — ไม่มี X-User-ID, รูปแบบ ID ไม่ถูกต้อง หรือไม่พบผู้ใช้
- `403 FORBIDDEN` — ผู้เรียกไม่มี Role admin หรือ staff
- `404 DOCUMENT_NOT_FOUND` — ไม่พบเอกสารต้นฉบับที่ระบุ
- `409 ALREADY_REVERSED ` — เอกสารต้นฉบับถูก Reversal ไปแล้ว หรือเป็นเอกสารประเภท Reversal
- `409 INSUFFICIENT_STOCK ` — จำนวนสินค้าในคลังไม่เพียงพอสำหรับการย้อนรายการ
- `409 DOC_NO_TAKEN` — เลขที่เอกสารซ้ำ
- `500 INTERNAL_ERROR` — เกิดข้อผิดพลาดภายในระบบ เช่น ปัญหาจากฐานข้อมูล

### 4.3.16	GET stock-balances
**Method:** GET
**Path:** `/api/v1/stock-balances/`
**Description:** แสดงยอดคงเหลือสินค้าของแต่ละคลังสินค้า สามารถกรองข้อมูลตามสินค้าและคลังสินค้า พร้อมรองรับ Pagination
**Role:** admin, staff
**Headers:**
- `X-User-ID`: integer, required, ต้องเป็น ID ของผู้ใช้ที่มีอยู่ในระบบ
**Path Parameters:**
- ไม่มี
**Query Parameters:**
- `product_id`: integer, optional, ใช้กรองตาม ID ของสินค้า หากระบุต้องเป็นจำนวนเต็มบวก
- `warehouse_id`: integer, optional, ใช้กรองตาม ID ของคลังสินค้า หากระบุต้องเป็นจำนวนเต็มบวก
- `page`: integer, optional, default 1, ต้องมีค่าตั้งแต่ 1 ขึ้นไป
- `page_size`: integer, optional, จำนวนรายการต่อหน้า ค่าเริ่มต้น 20 และสูงสุด 100
**Request Body:**
- ไม่มี
**Success Response: 200 OK**
```json
{
  "data": [
    {
      "product_id": 1,
      "product_sku": "P001",
      "product_name": "สินค้า A",
      "unit": "ชิ้น",
      "warehouse_id": 1,
      "warehouse_code": "WH-A",
      "warehouse_name": "คลังหลัก",
      "quantity": 90,
      "reorder_point": 10
    }
  ],
  "page": 1,
  "page_size": 20,
  "total": 1
}
```
**Errors:**
- `400 VALIDATION_ERROR` — product_id หรือ warehouse_id ไม่ใช่จำนวนเต็มบวก หรือค่า Pagination ไม่ถูกต้อง
- `401 UNAUTHENTICATED` — ไม่มี X-User-ID, รูปแบบ ID ไม่ถูกต้อง หรือไม่พบผู้ใช้
- `403 FORBIDDEN` — ผู้ใช้ไม่มี Role ที่ได้รับอนุญาต (admin หรือ staff)
- `500 INTERNAL_ERROR` — เกิดข้อผิดพลาดภายในระบบ เช่น ปัญหาจากฐานข้อมูล

### 4.3.17	GET movements
**Method:** GET
**Path:** `/api/v1/movements/`
**Description:** แสดงประวัติการเคลื่อนไหวของสินค้า เช่น การรับสินค้าเข้า การเบิกสินค้าออก การโอนสินค้า การปรับยอด และการ Reversal โดยสามารถกรองข้อมูลตามช่วงวันที่ สินค้า และคลังสินค้า พร้อมรองรับ Pagination
**Role:** admin, staff
**Headers:**
- `X-User-ID`: integer, required, ต้องเป็น ID ของผู้ใช้ที่มีอยู่ในระบบ
**Path Parameters:**
- ไม่มี
**Query Parameters:**
- `from`: date, optional, วันที่เริ่มต้นที่ต้องการค้นหา ต้องอยู่ในรูปแบบ YYYY-MM-DD
- `to`: date, optional, วันที่สิ้นสุดที่ต้องการค้นหา ต้องอยู่ในรูปแบบ YYYY-MM-DD
- `product_id`: integer, optional, ใช้กรองประวัติตาม ID ของสินค้า ต้องเป็นจำนวนเต็มบวก
- `warehouse_id`: integer, optional, ใช้กรองตาม ID ของคลังสินค้า หากระบุต้องเป็นจำนวนเต็มบวก
- `page`: integer, optional, default 1, ต้องมีค่าตั้งแต่ 1 ขึ้นไป
- `page_size`: integer, optional, จำนวนรายการต่อหน้า ค่าเริ่มต้น 20 และสูงสุด 100
**Request Body:**
- ไม่มี
**Success Response: 200 OK**
```json
{
  "data": [
    {
      "movement_id": 13,
      "document_id": 3,
      "doc_no": "IS-0001",
      "document_type": "issue",
      "product_id": 3,
      "product_sku": "P003",
      "product_name": "สินค้า C",
      "warehouse_id": 1,
      "warehouse_code": "WH-A",
      "warehouse_name": "คลังหลัก",
      "quantity_change": -25,
      "created_at": "2026-11-14T21:00:00+07:00",
      "is_reversed": false
    }
  ],
  "page": 1,
  "page_size": 20,
  "total": 1
}
```
**Errors:**
- `400 VALIDATION_ERROR` — from หรือ to ไม่อยู่ในรูปแบบ YYYY-MM-DD, from มากกว่า to หรือ warehouse_id ไม่ใช่จำนวนเต็มบวก, product_id ไม่ใช่จำนวนเต็มบวก หรือค่า Pagination ไม่ถูกต้อง
- `401 UNAUTHENTICATED` — ไม่มี X-User-ID, รูปแบบ ID ไม่ถูกต้อง หรือไม่พบผู้ใช้
- `403 FORBIDDEN` — ผู้ใช้ไม่มี Role ที่ได้รับอนุญาต (admin หรือ staff)
- `500 INTERNAL_ERROR` — เกิดข้อผิดพลาดภายในระบบ เช่น ปัญหาจากฐานข้อมูล

### 4.3.18	GET low-stock
**Method:** GET
**Path:** `/api/v1/low-stock/`
**Description:** แสดงรายการสินค้าที่มีจำนวนคงเหลือรวมทุกคลังสินค้าน้อยกว่าจุดสั่งซื้อ (Reorder Point) (`total_quantity < reorder_point`) เพื่อใช้ตรวจสอบสินค้าที่ควรพิจารณาสั่งซื้อเพิ่ม
**Role:** admin, staff
**Headers:**
- `X-User-ID`: integer, required, ต้องเป็น ID ของผู้ใช้ที่มีอยู่ในระบบ
**Path Parameters:**
- ไม่มี
**Query Parameters:**
- ไม่มี
**Request Body:**
- ไม่มี
**Success Response: 200 OK**
```json
{
  "data": [
    {
      "product_id": 3,
      "product_sku": "P003",
      "product_name": "Product C",
      "unit": "piece",
      "reorder_point": 30,
      "total_quantity": 15
    },
    {
      "product_id": 10,
      "product_sku": "P010",
      "product_name": "Product J",
      "unit": "piece",
      "reorder_point": 100,
      "total_quantity": 0
    }
  ]
}
```
**Errors:**
- `401 UNAUTHENTICATED` — ไม่มี X-User-ID, รูปแบบ ID ไม่ถูกต้อง หรือไม่พบผู้ใช้
- `403 FORBIDDEN` — ผู้ใช้ไม่มี Role ที่ได้รับอนุญาต (admin หรือ staff)
- `500 INTERNAL_ERROR` — เกิดข้อผิดพลาดภายในระบบ เช่น ปัญหาจากฐานข้อมูล


### 4.3.19 Get All Users
**Method:** GET
**Path:** `/api/v1/users`
**Description:** ดึงรายชื่อผู้ใช้ทั้งหมดในระบบ เพื่อให้ Frontend เลือกผู้ใช้ก่อนเรียก API อื่น
**Role:** ไม่ต้องยืนยันตัวตน (Public Endpoint)
**Headers:**
- ไม่มี
**Path Parameters:**
- ไม่มี
**Query Parameters:**
- ไม่มี
**Request Body:**
- ไม่มี
**Success Response: 200 OK**
```json
{
  "data": [
    {
      "email": "admin1@example.com",
      "id": 1,
      "name": "Admin 1",
      "role": "admin"
    },
    {
      "email": "staff1@example.com",
      "id": 3,
      "name": "Staff 1",
      "role": "staff"
    }
  ]
}
```
**Errors:**
- `500 INTERNAL_ERROR` — เกิดข้อผิดพลาดภายในระบบ
