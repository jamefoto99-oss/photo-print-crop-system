# Deploy Online ด้วย Vercel + Supabase

คู่มือนี้ใช้กับโปรเจกต์เวอร์ชันที่ปรับเป็น PostgreSQL แล้ว ไม่ใช้ SQLite ใน production

## 1. สร้าง Supabase Project

1. เข้า https://supabase.com แล้วสร้าง Project ใหม่
2. เลือก region ที่ใกล้ผู้ใช้งาน เช่น Singapore ถ้ามีให้เลือก
3. ไปที่ Project Dashboard > Connect
4. เลือก connection string แบบ Transaction pooler เพราะ Vercel เป็น serverless
5. คัดลอกค่า connection string เก็บไว้เป็น `DATABASE_URL`

ตัวอย่างรูปแบบ:

```text
postgres://postgres.PROJECT_REF:YOUR_PASSWORD@aws-0-REGION.pooler.supabase.com:6543/postgres
```

ระบบจะสร้าง table และ seed admin อัตโนมัติเมื่อ API ต่อฐานข้อมูลครั้งแรก ถ้าต้องการสร้างเอง ให้เปิด Supabase SQL Editor แล้วรันไฟล์ `server/src/db/schema.sql`

## 2. เตรียม Vercel Project

1. Push โปรเจกต์ขึ้น GitHub
2. เข้า https://vercel.com แล้วกด Add New Project
3. Import repository นี้
4. ตั้งค่า build:

```text
Framework Preset: Vite
Root Directory: ./
Install Command: npm install
Build Command: npm run build -w client
Output Directory: client/dist
```

ไฟล์ `vercel.json` ใน repo จะ route `/api/*` ไปที่ Express API และ route หน้าเว็บอื่นกลับไป `index.html`

## 3. ตั้ง Environment Variables ใน Vercel

ไปที่ Project Settings > Environment Variables แล้วเพิ่ม:

```env
DATABASE_URL=postgres://postgres.PROJECT_REF:YOUR_PASSWORD@aws-0-REGION.pooler.supabase.com:6543/postgres
DATABASE_SSL=true
PG_POOL_MAX=5
JWT_SECRET=เปลี่ยนเป็นค่าสุ่มยาวอย่างน้อย_32_ตัว
ADMIN_USERNAME=admin
ADMIN_PASSWORD=เปลี่ยนเป็นรหัสผ่านจริงที่เดายาก
NODE_ENV=production
```

ไม่จำเป็นต้องตั้ง `VITE_API_URL` เพราะ frontend ใช้ `/api` บน domain เดียวกันแล้ว

ถ้าต้องเรียก API จาก domain อื่น ค่อยเพิ่ม:

```env
CLIENT_URL=https://your-domain.com
```

หลังแก้ Environment Variables ต้อง Redeploy ใหม่ทุกครั้ง

## 4. Deploy

กด Deploy ใน Vercel หรือใช้ CLI:

```bash
npm install -g vercel
vercel login
vercel
vercel --prod
```

## 5. ทดสอบหลัง Deploy

1. เปิด `https://YOUR_PROJECT.vercel.app/api/health`
2. Login ด้วย admin ที่ตั้งใน Environment Variables
3. สร้าง Invite Key
4. Register user ใหม่ด้วย Invite Key
5. ตรวจว่า user ถูกผูกกับเครื่องที่สมัคร
6. ทดลอง login user เดียวกันจาก browser/เครื่องอื่น ต้องถูกปฏิเสธ
7. Upload รูปและ crop
8. Export JPG ก่อนเป็นไฟล์แรก เพราะมีโอกาสเล็กกว่า PNG/PDF
9. ตรวจ Supabase table `exports` ว่ามี history

## 6. ข้อจำกัดสำคัญบน Vercel

- Vercel Function มี payload limit ประมาณ 4.5 MB ต่อ request/response
- ระบบไม่ส่งรูป upload ต้นฉบับเข้า API แล้ว หน้าเว็บอ่านขนาดรูปเองใน browser
- Export ที่ API ส่งกลับเป็น base64 ถ้า PNG/PDF ใหญ่มากอาจเกิน limit ให้ใช้ JPG หรือปรับลด payload ในอนาคต
- ระบบไม่เก็บไฟล์ upload/export ใน storage ตาม requirement เดิม
- Browser อ่าน serial เมนบอร์ดจริงไม่ได้ Device Lock จึงใช้รหัสเครื่องที่ browser สร้างและเก็บในเครื่องนั้น

## 7. ไฟล์ที่เกี่ยวข้องกับ Deploy

- `api/index.js` entrypoint ของ Express บน Vercel
- `vercel.json` rewrite และ function config
- `server/src/db/index.js` PostgreSQL/Supabase connection
- `server/src/db/schema.sql` schema สำหรับ Supabase
- `server/.env.example` ตัวอย่าง environment variables
- `client/src/api/client.js` ใช้ `/api` เป็นค่าเริ่มต้น
- `client/vite.config.js` proxy `/api` ไป `localhost:4000` ตอน dev
