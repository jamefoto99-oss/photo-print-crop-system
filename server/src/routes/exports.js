const express = require("express");
const { requireAuth } = require("../middleware/auth");
const { many, one } = require("../db");
const { renderExport } = require("../services/exportService");
const { randomImageId } = require("../utils/ids");

const router = express.Router();

async function imageIdExists(imageId) {
  const exported = await one("SELECT id FROM exports WHERE image_id = $1", [imageId]);
  if (exported) return true;
  const saved = await one("SELECT id FROM layout_presets WHERE settings_json LIKE $1", [`%${imageId}%`]);
  return Boolean(saved);
}

async function insertExportHistory(userId, imageId, payload, result) {
  return one(`
    INSERT INTO exports (user_id, image_id, size_key, filename)
    VALUES ($1, $2, $3, $4)
    RETURNING id
  `, [userId, imageId, payload.presetKey, result.filename]);
}

router.get("/history", requireAuth, async (req, res, next) => {
  try {
    const rows = await many(`
      SELECT e.created_at, e.image_id, e.filename, e.size_key
      FROM exports e
      WHERE e.user_id = $1
      ORDER BY e.created_at DESC
      LIMIT 80
    `, [req.user.id]);
    res.json({ exports: rows });
  } catch (error) {
    next(error);
  }
});

router.get("/image-id", requireAuth, async (req, res, next) => {
  try {
    let imageId = randomImageId(8);
    while (await imageIdExists(imageId)) {
      imageId = randomImageId(8);
    }
    res.json({ imageId });
  } catch (error) {
    next(error);
  }
});

router.get("/image-id/:imageId/check", requireAuth, async (req, res, next) => {
  try {
    const imageId = String(req.params.imageId || "").toUpperCase();
    const exists = await imageIdExists(imageId);
    res.json({ exists });
  } catch (error) {
    next(error);
  }
});

router.post("/", requireAuth, async (req, res, next) => {
  try {
    const imageId = String(req.body?.imageId || "").trim().toUpperCase();
    if (!/^[A-Z0-9]{8}$/.test(imageId)) {
      return res.status(400).json({ message: "ID ต้องเป็นภาษาอังกฤษหรือตัวเลข ความยาว 8 ตัวอักษร" });
    }

    if (await imageIdExists(imageId)) {
      return res.status(409).json({ message: "ID นี้ถูกใช้แล้วใน Export History หรือ Saved Preset กรุณา Generate ID ใหม่" });
    }

    const result = await renderExport({ ...req.body, imageId });
    const insert = await insertExportHistory(req.user.id, imageId, req.body, result);

    return res.status(201).json({
      export: {
        id: insert.id,
        filename: result.filename,
        mimeType: result.mimeType,
        fileData: result.fileBuffer.toString("base64"),
        layout: result.layout
      }
    });
  } catch (error) {
    return next(error);
  }
});

router.get("/:id/download", requireAuth, async (req, res, next) => {
  try {
    const row = await one("SELECT id FROM exports WHERE id = $1", [req.params.id]);
    if (!row) return res.status(404).json({ message: "ไม่พบ Export" });
    return res.status(410).json({ message: "ระบบไม่เก็บไฟล์ Export ไว้ใน storage จึงดาวน์โหลดย้อนหลังไม่ได้" });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
