# SMSMKT API Testing Dashboard

Dashboard ทดสอบ SMSMKT API — Next.js 15 (App Router) + TypeScript + Tailwind CSS
Flow: **ส่ง SMS → เช็คสถานะ → เก็บ log** ลงไฟล์ `data/sms-logs.json` (ไม่ใช้ database)

## Endpoint ที่ใช้ (ครบทุก endpoint จากเอกสาร SMSMKT)

| หมวด | API | Method | Endpoint | Route ในโปรเจกต์นี้ |
|------|-----|--------|----------|----------------------|
| Account | Get Credit | GET | `/api/get-credit` | `app/api/credit` |
| Account | Get Estimate | GET | `/api/get-estimate` | `app/api/estimate` |
| SMS | Send Message | POST | `/api/send-message` | `app/api/send-sms` |
| SMS | Send File (Bulk) | POST | `/api/sms-file` | `app/api/sms-file` |
| SMS | Get Schedule Detail | POST | `/api/get-schedule-detail` | `app/api/schedule-detail` |
| SMS | Get Delivery Notify | POST | `/api/get-delivery-notify` | `app/api/delivery-notify` |
| SMS | Get Delivery Report | POST | `/api/get-delivery-report` | `app/api/check-status` (ผูกกับ log), `app/api/delivery-report` (ใส่ transaction_id เอง) |
| SMS | Delete Schedule | POST | `/api/delete-schedule` | `app/api/delete-schedule` |
| OTP | Send OTP | POST | `/api/otp-send` | `app/api/otp/send` |
| OTP | Validate OTP | POST | `/api/otp-validate` | `app/api/otp/validate` |
| International | Send Inter SMS | POST | `https://api-inter.smsmkt.com/api/inter/send/message` | `app/api/inter/send-message` |
| International | Send Inter OTP | POST | `https://api-inter.smsmkt.com/api/inter/send/otp` | `app/api/inter/send-otp` |
| MID | Send MID File | POST | `/api/mid/send-file` | `app/api/mid/send-file` |
| MID | MID Delivery Report | POST | `/api/mid/get-delivery-report` | `app/api/mid/delivery-report` |

ทุก wrapper function อยู่ใน `lib/smsmkt.ts` — ฟอร์มเรียกใช้ endpoint กลุ่ม OTP/International/File/MID/Schedule tools อยู่ที่ส่วน "เครื่องมือ API เพิ่มเติม" ท้ายหน้า dashboard (`app/components/ApiTools.tsx`)

## Auth และ field ต่างๆ (ยืนยันจากเอกสารทางการของ SMSMKT แล้ว)

- **Auth**: ส่ง `api_key` และ `secret_key` เป็น HTTP header ตรงๆ ทุก endpoint (ไม่ใช่ Basic auth, ไม่ใช่ field ใน body/query)
- **send-message** — body: `{ message, phone, sender }` → response: `{ code, detail, result: { transaction_id, usedcredit } }`
- **get-delivery-report** — body: `{ transaction_id }` → response: `{ code, detail, result: [{ status, status_detail, phone, credit }] }` (result เป็น **array**)
- **get-credit** — ไม่ต้องส่ง query/body → response: `{ code, detail, result: { credit, name } }`

ทุก response ห่อข้อมูลจริงไว้ใน `result` เสมอ ถ้า parse แล้วไม่ตรง ให้ดู `raw` ที่ API route ส่งกลับมา (แสดงใน network tab ของ browser) แล้วแก้ parsing ใน `lib/smsmkt.ts`

## ติดตั้ง

```bash
npm install
```

ไฟล์ `.env.local` มีค่า API Key/Secret ที่ให้มาใส่ไว้แล้ว (ไฟล์นี้ถูก `.gitignore` ไม่ถูก commit):

```
SMSMKT_API_KEY=...
SMSMKT_API_SECRET=...
```

รัน:

```bash
npm run dev
```

เปิด [http://localhost:3000](http://localhost:3000)

## Flow การทำงาน

1. กรอกเบอร์ / ข้อความ / sender แล้วกด "ส่ง SMS ทดสอบ"
2. Backend เรียก `send-message` → ได้ `transaction_id` → บันทึก log สถานะ `PROCESSING`
3. กดปุ่ม "เช็คสถานะ" ที่แถวนั้นในตาราง → เรียก `get-delivery-report` → อัปเดตสถานะเป็น `SUCCESS` / `FAILED` / `EXPIRED` / `BLOCKED`
4. เครดิตคงเหลือแสดงที่มุมขวาบน (เรียก `get-credit`) กดรีเฟรชได้

## โครงสร้างโปรเจกต์

```
app/
  page.tsx                              → dashboard หลัก (ฟอร์มส่ง SMS + ตารางประวัติ + เครดิต)
  components/ApiActionCard.tsx          → การ์ดฟอร์มทั่วไปสำหรับเรียก API ไหนก็ได้ (fields ตั้งค่าได้)
  components/ApiTools.tsx               → แท็บรวม endpoint ที่เหลือทั้งหมด (บัญชี/SMS tools/OTP/ต่างประเทศ/ไฟล์/MID)
  api/send-sms/route.ts                 → send-message แล้วบันทึก log (status: PROCESSING)
  api/check-status/route.ts             → get-delivery-report ผูกกับ log id แล้วอัปเดต
  api/delivery-report/route.ts          → get-delivery-report แบบใส่ transaction_id เอง
  api/credit/route.ts                   → get-credit
  api/estimate/route.ts                 → get-estimate
  api/sms-file/route.ts                 → sms-file (bulk upload)
  api/schedule-detail/route.ts          → get-schedule-detail
  api/delivery-notify/route.ts          → get-delivery-notify
  api/delete-schedule/route.ts          → delete-schedule
  api/otp/send/route.ts                 → otp-send
  api/otp/validate/route.ts             → otp-validate
  api/inter/send-message/route.ts       → inter/send/message
  api/inter/send-otp/route.ts           → inter/send/otp
  api/mid/send-file/route.ts            → mid/send-file
  api/mid/delivery-report/route.ts      → mid/get-delivery-report
  api/logs/route.ts                     → ดึงประวัติ log ทั้งหมด
lib/
  smsmkt.ts                             → wrapper เรียก SMSMKT API ครบทุก endpoint (auth header, parsing result)
  storage.ts                            → อ่าน/เขียน/อัปเดตไฟล์ JSON (data/sms-logs.json)
data/
  sms-logs.json                         → ไฟล์เก็บ log
```

## หมายเหตุ

- log แต่ละแถวเก็บ: `phone`, `message`, `sender`, `transactionId`, `status`, `latencyMs`, `responseSummary`, `createdAt`, `updatedAt`
- เก็บ log ล่าสุดไว้สูงสุด 200 รายการ (ตัดอันเก่าทิ้งอัตโนมัติ)
- เหมาะสำหรับทดสอบเท่านั้น — ถ้าจะใช้งานจริงหรือมีผู้ใช้พร้อมกันหลายคน ควรย้ายไปใช้ database และเพิ่ม polling/webhook อัตโนมัติแทนการกดเช็คสถานะเอง


สรุป SMSMKT Feature ทั้งหมด จาก API ที่คุณดูมา แบ่งเป็นหมวดให้เข้าใจง่ายครับ

1) SMS ทั่วไป (Main SMS)
Feature	ทำอะไร	API
ส่ง SMS ทันที	ส่งข้อความหาเบอร์ลูกค้า	send-message
ตั้งเวลาส่ง	กำหนดวันเวลาให้ส่ง	send_date
ส่งหลายเบอร์	ส่งเป็นกลุ่ม (Bulk)	phone หลายรายการ
Sender Name	ใช้ชื่อแบรนด์ผู้ส่ง	sender
Campaign	แยกแคมเปญ	campaign_name
Tracking URL	ใส่ลิงก์ติดตาม	url
ตั้งอายุ SMS	กำหนดหมดอายุข้อความ	expire
2) Delivery Tracking (รู้ว่าส่งถึงไหม)
Feature	ทำอะไร	API
Transaction ID	เลขอ้างอิง SMS แต่ละชุด	transaction_id
เช็กสถานะส่ง	สำเร็จ/ไม่สำเร็จ	get-delivery-report
ดูผลรวมการส่ง	สำเร็จ/ล้มเหลว	get-delivery-notify
ดู SMS ตั้งเวลา	รายละเอียด Schedule	get-schedule-detail

ตัวอย่าง:

ส่ง SMS
   |
ได้ transaction_id
   |
เช็ก Status
   |
SUCCESS / FAILED
3) OTP System
Feature	ทำอะไร	API
ส่ง OTP	สร้างและส่ง PIN	otp-send
Verify OTP	ตรวจรหัส	otp-validate

Flow:

User Login
    |
ส่ง OTP
    |
SMS
    |
กรอก OTP
    |
Validate
4) เครดิต / Billing
Feature	ทำอะไร	API
เช็กเครดิต	ดู SMS เหลือ	get-credit
ประมาณเครดิต	คำนวณก่อนส่ง	get-estimate
ตัดเครดิตอัตโนมัติ	ตอนส่ง SMS	usedcredit
5) Bulk File SMS
Feature	ทำอะไร	API
Upload File ส่ง SMS	ส่งจากไฟล์	sms-file
MID Tracking	ระบุแต่ละรายการ	mid/send-file
ตรวจผล MID	ดูสถานะ	mid/get-delivery-report

เหมาะกับ:

ส่ง 10,000 เบอร์
โปรโมชั่น
แจ้งเตือนลูกค้า
6) International SMS
Feature	ทำอะไร	API
ส่ง SMS ต่างประเทศ	ส่ง +66 / ต่างประเทศ	inter/send/message
OTP ต่างประเทศ	OTP Inter	inter/send/otp
7) Management
Feature	ทำอะไร
ลบ SMS ตั้งเวลา	ยกเลิก Schedule
ดูประวัติ	ใช้ transaction_id + เก็บเอง
Sender Management	จัดการชื่อผู้ส่ง
ถ้าสรุปเป็น Product Feature

ถ้าคุณเอา SMSMKT มาครอบเป็นระบบของคุณ จะได้:

SMS Platform

├── Dashboard
│   ├── เครดิต
│   ├── จำนวน SMS
│   └── ค่าใช้จ่าย
│
├── Send SMS
│   ├── ส่งทันที
│   ├── ตั้งเวลา
│   └── Bulk
│
├── Template
│   ├── OTP
│   ├── แจ้งเตือน
│   └── Marketing
│
├── Tracking
│   ├── Success
│   ├── Failed
│   └── Latency
│
├── Sender
│   └── Brand Name
│
└── API
    └── ให้ลูกค้าเรียกใช้