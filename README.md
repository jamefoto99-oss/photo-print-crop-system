# ระบบ Crop รูปเพื่องานพิมพ์ที่หลากหลาย

Web application สำหรับร้านถ่ายรูปติดบัตร ใช้ Crop, จัดวาง และ Export รูปลงกระดาษ 4x6 นิ้วที่ 300 DPI โดยมีระบบ Login/Register ด้วย Invite Key, Admin Dashboard, Export History และ Settings ค่าเริ่มต้นของร้าน

## Tech Stack

- Frontend: React + Vite + Tailwind CSS
- Backend: Node.js + Express
- Database: SQLite ผ่าน `better-sqlite3`
- Image Processing: Sharp
- Export PDF: PDFKit
- Authentication: JWT

## ขนาดงานพิมพ์

- กระดาษ 4x6 นิ้วที่ 300 DPI = `1200 x 1800 px`
- แนวนอน 6x4 นิ้วที่ 300 DPI = `1800 x 1200 px`
- Preset ขนาดรูปอยู่ที่ `server/src/config/presets.js` และ `client/src/config/presets.js`

Preset เริ่มต้น:

| ขนาด | Pixel |
| --- | --- |
| 1 นิ้ว | 300 x 300 |
| 1.5 นิ้ว | 450 x 450 |
| 2 นิ้ว | 600 x 600 |
| 2.5 นิ้ว | 750 x 750 |
| 3 นิ้ว | 900 x 900 |
| 4 นิ้ว | 1200 x 1200 |
| 4x6 นิ้ว | 1200 x 1800 |

## โครงสร้างไฟล์

```text
.
├── client/                 # React + Tailwind UI
│   └── src/
│       ├── api/            # API client + download helper
│       ├── components/     # Crop editor, paper preview, control panel
│       ├── config/         # Preset ฝั่ง frontend
│       ├── hooks/          # Auth context
│       ├── pages/          # Login, Register, Admin, Workspace, History, Settings
│       └── utils/          # Layout + canvas crop helpers
└── server/
    ├── src/
    │   ├── config/         # Preset และ default settings
    │   ├── db/             # SQLite schema/init
    │   ├── middleware/     # Auth guard + error handler
    │   ├── routes/         # API routes
    │   ├── services/       # Layout + export renderer
    │   └── utils/
    └── storage/
        ├── uploads/
        └── exports/
```

## นโยบายการเก็บไฟล์

- ระบบไม่เก็บไฟล์รูปที่อัปโหลดไว้ใน storage หลังอ่าน metadata แล้ว
- ระบบไม่เก็บไฟล์ export ไว้ใน storage เพื่อประหยัดพื้นที่
- ไฟล์ export จะถูกส่งกลับจาก API เป็นข้อมูลชั่วคราวเพื่อให้ browser ดาวน์โหลดทันที
- Export History เก็บเฉพาะวันที่, Image ID, ชื่อไฟล์ และขนาดรูป จึงดาวน์โหลดย้อนหลังจากประวัติไม่ได้

## Device Lock

- 1 บัญชีผูกกับ 1 เครื่องจากรหัสเครื่องที่ Browser สร้างและส่งให้ระบบ
- Register จะผูกบัญชีกับเครื่องที่ใช้สมัครทันที
- Login จากเครื่องอื่นจะถูกปฏิเสธ
- Login ใหม่บนเครื่องเดิมจะยกเลิก session เก่าอัตโนมัติ
- Admin สามารถปลดเครื่องของ User ได้จากหน้า Admin Dashboard
- Browser ไม่สามารถอ่าน serial เมนบอร์ดจริงได้โดยตรง หากต้องการผูกระดับ hardware จริงต้องใช้ native helper หรือ desktop app เพิ่มเติม

## Deploy Online

โปรเจกต์นี้ปรับให้รองรับ Vercel + Supabase PostgreSQL แล้ว ดูขั้นตอนใช้งานจริงแบบออนไลน์ได้ที่ `DEPLOYMENT_VERCEL_SUPABASE.md`

## ติดตั้งและรัน

ต้องมี Node.js 20+ และ npm

```bash
npm install
cp server/.env.example server/.env
npm run dev
```

เปิดเว็บ:

```text
http://localhost:5173
```

API:

```text
http://localhost:4000
```

## Admin เริ่มต้น

ระบบ seed admin ให้อัตโนมัติเมื่อ backend เริ่มทำงานครั้งแรก

```text
Username: admin
Password: admin1234
```

ควรเปลี่ยนค่าใน `server/.env` ก่อนใช้งานจริง:

```env
JWT_SECRET=change-this-before-production
ADMIN_USERNAME=admin
ADMIN_PASSWORD=admin1234
```

## Workflow ใช้งาน

1. Login ด้วย admin
2. ไปหน้า Invite Keys แล้วสร้าง Key
3. ให้พนักงาน Register ด้วย Invite Key นั้น
4. User เข้า Workspace
5. Upload รูป JPG / PNG / WEBP
6. Crop, Zoom, Pan, Rotate, เลือกพื้นหลัง และตั้งค่า layout
7. Generate ID ความยาว 8 ตัวอักษร
8. Export เป็น JPG, PNG หรือ PDF
9. Download ไฟล์ และดูประวัติได้ที่ Export History

## API หลัก

Auth:

- `POST /api/auth/login`
- `POST /api/auth/register`
- `GET /api/auth/me`
- `POST /api/auth/logout`

Admin:

- `GET /api/admin/invite-keys`
- `POST /api/admin/invite-keys`
- `PATCH /api/admin/invite-keys/:id/disable`
- `DELETE /api/admin/invite-keys/:id`
- `GET /api/admin/users`
- `PATCH /api/admin/users/:id`
- `GET /api/admin/exports`

Workspace:

- `POST /api/uploads`
- `GET /api/exports/image-id`
- `POST /api/exports`
- `GET /api/exports/history`
- `GET /api/exports/:id/download`

Settings:

- `GET /api/settings`
- `PUT /api/settings` เฉพาะ admin
- `GET /api/settings/layout-presets`
- `POST /api/settings/layout-presets`

## Database Schema

ไฟล์ schema อยู่ที่:

```text
server/src/db/schema.sql
```

ตารางหลัก:

- `users`
- `invite_keys`
- `exports`
- `shop_settings`
- `layout_presets`

## หมายเหตุสำหรับงานพิมพ์

- Export JPG จะ flatten พื้นหลังเป็นสีขาวและบันทึก quality สูง
- Export PNG จะบันทึกที่ 300 DPI
- Export PDF ใช้หน้าเท่ากับ 4x6 หรือ 6x4 นิ้วตามแนวกระดาษ
- Preview และ Export ใช้ layout algorithm ชุดเดียวกัน เพื่อให้ตำแหน่งใกล้เคียงกันที่สุด
- ค่า default margin/gap ตั้งเป็น `0` เพื่อรองรับตัวอย่าง 1 นิ้ว 12 รูป, 2 นิ้ว 4 รูป, 3 นิ้ว 2 รูป และ 4x6 เต็มหน้า
