const express = require("express");
const { many, one, query } = require("../db");
const { requireAuth, requireAdmin } = require("../middleware/auth");
const { DEFAULT_SHOP_SETTINGS } = require("../config/presets");

const router = express.Router();

function mergeSettings(settings) {
  return {
    ...DEFAULT_SHOP_SETTINGS,
    ...(settings || {}),
    border: { ...DEFAULT_SHOP_SETTINGS.border, ...(settings?.border || {}) },
    cutMark: { ...DEFAULT_SHOP_SETTINGS.cutMark, ...(settings?.cutMark || {}) },
    caption: { ...DEFAULT_SHOP_SETTINGS.caption, ...(settings?.caption || {}) }
  };
}

router.get("/", requireAuth, async (req, res, next) => {
  try {
    const row = await one("SELECT settings_json, updated_at FROM shop_settings WHERE id = 1");
    res.json({
      settings: row ? mergeSettings(JSON.parse(row.settings_json)) : DEFAULT_SHOP_SETTINGS,
      updatedAt: row?.updated_at
    });
  } catch (error) {
    next(error);
  }
});

router.put("/", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const settings = mergeSettings(req.body?.settings || {});
    await query(`
      INSERT INTO shop_settings (id, settings_json, updated_at)
      VALUES (1, $1, NOW())
      ON CONFLICT (id) DO UPDATE SET settings_json = EXCLUDED.settings_json, updated_at = NOW()
    `, [JSON.stringify(settings)]);
    res.json({ settings });
  } catch (error) {
    next(error);
  }
});

router.get("/layout-presets", requireAuth, async (req, res, next) => {
  try {
    const rows = await many("SELECT * FROM layout_presets WHERE user_id = $1 ORDER BY created_at DESC", [req.user.id]);
    res.json({ presets: rows.map((row) => ({ ...row, settings: JSON.parse(row.settings_json) })) });
  } catch (error) {
    next(error);
  }
});

router.post("/layout-presets", requireAuth, async (req, res, next) => {
  try {
    const name = String(req.body?.name || "").trim();
    if (!name) return res.status(400).json({ message: "กรุณาตั้งชื่อ Preset" });
    const settings = req.body?.settings || {};
    const imageId = String(settings.imageId || settings.caption?.text || "").trim().toUpperCase();
    if (imageId && await one("SELECT id FROM exports WHERE image_id = $1", [imageId])) {
      return res.status(409).json({ message: "Photo ID นี้ถูกใช้ Export แล้ว กรุณา Generate ID ใหม่ก่อน Save Preset" });
    }
    if (imageId && await one("SELECT id FROM layout_presets WHERE settings_json LIKE $1", [`%${imageId}%`])) {
      return res.status(409).json({ message: "Photo ID นี้อยู่ใน Saved Preset แล้ว กรุณา Generate ID ใหม่" });
    }
    const result = await one(`
      INSERT INTO layout_presets (user_id, name, settings_json)
      VALUES ($1, $2, $3)
      RETURNING id, name
    `, [req.user.id, name, JSON.stringify(settings)]);
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
});

router.delete("/layout-presets/:id", requireAuth, async (req, res, next) => {
  try {
    await query("DELETE FROM layout_presets WHERE id = $1 AND user_id = $2", [req.params.id, req.user.id]);
    res.json({ message: "ลบ Preset แล้ว" });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
