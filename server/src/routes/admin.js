const express = require("express");
const { many, one, query } = require("../db");
const { requireAuth, requireAdmin } = require("../middleware/auth");
const { randomKey } = require("../utils/ids");

const router = express.Router();
router.use(requireAuth, requireAdmin);

router.get("/invite-keys", async (req, res, next) => {
  try {
    const keys = await many(`
      SELECT k.id, k.invite_key, k.status, k.created_at, k.used_at,
             creator.username AS created_by_username,
             used_user.username AS used_by_username
      FROM invite_keys k
      LEFT JOIN users creator ON creator.id = k.created_by
      LEFT JOIN users used_user ON used_user.id = k.used_by
      ORDER BY k.created_at DESC
    `);
    res.json({ keys });
  } catch (error) {
    next(error);
  }
});

router.post("/invite-keys", async (req, res, next) => {
  try {
    let inviteKey = randomKey(12);
    while (await one("SELECT id FROM invite_keys WHERE invite_key = $1", [inviteKey])) {
      inviteKey = randomKey(12);
    }
    const created = await one(
      "INSERT INTO invite_keys (invite_key, created_by) VALUES ($1, $2) RETURNING *",
      [inviteKey, req.user.id]
    );
    res.status(201).json({ key: created });
  } catch (error) {
    next(error);
  }
});

router.patch("/invite-keys/:id/disable", async (req, res, next) => {
  try {
    await query("UPDATE invite_keys SET status = 'disabled' WHERE id = $1 AND status = 'unused'", [req.params.id]);
    res.json({ message: "ปิดใช้งาน Key แล้ว" });
  } catch (error) {
    next(error);
  }
});

router.delete("/invite-keys/:id", async (req, res, next) => {
  try {
    await query("DELETE FROM invite_keys WHERE id = $1 AND status != 'used'", [req.params.id]);
    res.json({ message: "ลบ Key แล้ว" });
  } catch (error) {
    next(error);
  }
});

router.get("/users", async (req, res, next) => {
  try {
    const users = (await many(`
      SELECT id, username, role, active, allow_multi_device, store_name, email, phone, bound_device_id, device_bound_at, last_login_at, deleted_at, created_at
      FROM users
      WHERE deleted_at IS NULL
      ORDER BY created_at DESC
    `)).map(({ bound_device_id: boundDeviceId, ...user }) => ({
      ...user,
      allow_multi_device: Boolean(user.allow_multi_device),
      device_bound: Boolean(boundDeviceId)
    }));
    res.json({ users });
  } catch (error) {
    next(error);
  }
});

router.patch("/users/:id", async (req, res, next) => {
  try {
    const hasActive = Object.prototype.hasOwnProperty.call(req.body || {}, "active");
    const hasAllowMultiDevice = Object.prototype.hasOwnProperty.call(req.body || {}, "allowMultiDevice");
    const target = await one("SELECT id, role FROM users WHERE id = $1 AND deleted_at IS NULL", [req.params.id]);
    if (!target) return res.status(404).json({ message: "ไม่พบ User" });
    if (!hasActive && !hasAllowMultiDevice) return res.status(400).json({ message: "ไม่มีข้อมูลสำหรับอัปเดต" });

    const active = hasActive ? (req.body.active ? 1 : 0) : null;
    if (hasActive && Number(req.params.id) === req.user.id && !active) {
      return res.status(400).json({ message: "ไม่สามารถปิดใช้งานบัญชีตัวเองได้" });
    }
    const updates = [];
    const params = [];
    if (hasActive) {
      if (target.role === "admin") return res.status(400).json({ message: "ไม่สามารถระงับ Admin ได้" });
      params.push(active);
      updates.push(`active = $${params.length}`);
    }
    if (hasAllowMultiDevice) {
      params.push(req.body.allowMultiDevice ? 1 : 0);
      updates.push(`allow_multi_device = $${params.length}`);
      updates.push("bound_device_id = NULL");
      updates.push("device_bound_at = NULL");
      updates.push("active_session_id = NULL");
    }
    params.push(req.params.id);
    await query(`UPDATE users SET ${updates.join(", ")} WHERE id = $${params.length}`, params);
    res.json({ message: "อัปเดตสถานะ User แล้ว" });
  } catch (error) {
    next(error);
  }
});

router.delete("/users/:id", async (req, res, next) => {
  try {
    if (Number(req.params.id) === req.user.id) {
      return res.status(400).json({ message: "ไม่สามารถลบบัญชีตัวเองได้" });
    }
    const user = await one("SELECT id, role FROM users WHERE id = $1 AND deleted_at IS NULL", [req.params.id]);
    if (!user) return res.status(404).json({ message: "ไม่พบ User" });
    if (user.role === "admin") return res.status(400).json({ message: "ไม่สามารถลบ Admin ได้" });

    await query(`
      UPDATE users
      SET active = 0,
          deleted_at = NOW(),
          username = 'deleted_user_' || id || '_' || to_char(NOW(), 'YYYYMMDDHH24MISS'),
          store_name = NULL,
          email = NULL,
          phone = NULL,
          bound_device_id = NULL,
          device_bound_at = NULL,
          active_session_id = NULL
      WHERE id = $1
    `, [req.params.id]);
    res.json({ message: "ลบ User แล้ว" });
  } catch (error) {
    next(error);
  }
});

router.delete("/users/:id/device", async (req, res, next) => {
  try {
    if (Number(req.params.id) === req.user.id) {
      return res.status(400).json({ message: "ไม่สามารถปลดเครื่องของบัญชีตัวเองได้" });
    }
    const user = await one("SELECT id, role FROM users WHERE id = $1 AND deleted_at IS NULL", [req.params.id]);
    if (!user) return res.status(404).json({ message: "ไม่พบ User" });
    if (user.role === "admin") return res.status(400).json({ message: "ไม่สามารถปลดเครื่องของ Admin ได้" });

    await query(`
      UPDATE users
      SET bound_device_id = NULL,
          device_bound_at = NULL,
          active_session_id = NULL
      WHERE id = $1
    `, [req.params.id]);
    res.json({ message: "ปลดเครื่องของ User แล้ว Login ครั้งถัดไปจะผูกกับเครื่องใหม่" });
  } catch (error) {
    next(error);
  }
});

router.get("/users/:id/exports", async (req, res, next) => {
  try {
    const exports = await many(`
      SELECT e.created_at, e.image_id, e.filename, e.size_key, u.username
      FROM exports e
      LEFT JOIN users u ON u.id = e.user_id
      WHERE e.user_id = $1
      ORDER BY e.created_at DESC
    `, [req.params.id]);
    res.json({ exports });
  } catch (error) {
    next(error);
  }
});

router.get("/exports", async (req, res, next) => {
  try {
    const exports = await many(`
      SELECT e.created_at, e.image_id, e.filename, e.size_key, u.username
      FROM exports e
      LEFT JOIN users u ON u.id = e.user_id
      ORDER BY e.created_at DESC
      LIMIT 300
    `);
    res.json({ exports });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
