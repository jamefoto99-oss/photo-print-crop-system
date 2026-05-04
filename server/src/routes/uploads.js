const express = require("express");
const multer = require("multer");
const sharp = require("sharp");
const { requireAuth } = require("../middleware/auth");
const { randomKey } = require("../utils/ids");

const router = express.Router();
const ALLOWED = new Map([
  ["image/jpeg", ".jpg"],
  ["image/png", ".png"],
  ["image/webp", ".webp"]
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED.has(file.mimetype)) return cb(new Error("รองรับเฉพาะ JPG / PNG / WEBP"));
    cb(null, true);
  }
});

router.post("/", requireAuth, upload.single("photo"), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ message: "กรุณาเลือกรูปภาพ" });
    const metadata = await sharp(req.file.buffer).metadata();
    const id = randomKey(16);
    const ext = ALLOWED.get(req.file.mimetype);
    const filename = `${id}${ext}`;
    return res.status(201).json({
      upload: {
        id,
        filename,
        width: metadata.width,
        height: metadata.height,
        mime: req.file.mimetype,
        stored: false
      }
    });
  } catch (error) {
    return next(error);
  }
});

router.get("/:id/file", requireAuth, (req, res) => {
  return res.status(410).json({ message: "ระบบไม่เก็บไฟล์อัปโหลดไว้บนเซิร์ฟเวอร์" });
});

module.exports = router;
