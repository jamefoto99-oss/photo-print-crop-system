require("dotenv").config();
const app = require("./app");
const { initDatabase } = require("./db");

const port = Number(process.env.PORT || 4000);

async function start() {
  if (process.env.DATABASE_URL || process.env.POSTGRES_URL) {
    await initDatabase();
  } else {
    console.warn("DATABASE_URL ยังไม่ถูกตั้งค่า: API ที่ใช้ฐานข้อมูลจะตอบ error จนกว่าจะตั้งค่า Supabase");
  }
  app.listen(port, () => {
    console.log(`API ready on http://localhost:${port}`);
  });
}

start().catch((error) => {
  console.error(error);
  process.exit(1);
});
