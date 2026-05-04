const express = require("express");
const bcrypt = require("bcryptjs");
const { one, query, withTransaction } = require("../db");
const { createSessionId, requireDeviceId, signToken, requireAuth } = require("../middleware/auth");

const router = express.Router();

function safeUser(user) {
  return {
    id: user.id,
    username: user.username,
    role: user.role,
    active: user.active,
    storeName: user.store_name,
    email: user.email,
    phone: user.phone,
    allowMultiDevice: Boolean(user.allow_multi_device),
    deviceBound: Boolean(user.bound_device_id),
    deviceBoundAt: user.device_bound_at,
    lastLoginAt: user.last_login_at
  };
}

async function issueSession(user, deviceId) {
  const allowMultiDevice = Boolean(user.allow_multi_device);

  if (!allowMultiDevice && user.bound_device_id && user.bound_device_id !== deviceId) {
    const error = new Error("บัญชีนี้ถูกผูกไว้กับเครื่องอื่น กรุณาใช้เครื่องเดิมหรือติดต่อ Admin เพื่อปลดเครื่อง");
    error.status = 403;
    throw error;
  }

  const sessionId = createSessionId();
  if (allowMultiDevice) {
    const refreshed = await one(`
      UPDATE users
      SET active_session_id = NULL,
          last_login_at = NOW()
      WHERE id = $1
      RETURNING id, username, role, active, allow_multi_device, store_name, email, phone, bound_device_id, device_bound_at, last_login_at
    `, [user.id]);

    return {
      token: signToken(refreshed, sessionId),
      user: safeUser(refreshed)
    };
  }

  const refreshed = await one(`
    UPDATE users
    SET bound_device_id = COALESCE(bound_device_id, $1),
        device_bound_at = COALESCE(device_bound_at, NOW()),
        active_session_id = $2,
        last_login_at = NOW()
    WHERE id = $3
    RETURNING id, username, role, active, allow_multi_device, store_name, email, phone, bound_device_id, device_bound_at, last_login_at
  `, [deviceId, sessionId, user.id]);

  return {
    token: signToken(refreshed, sessionId),
    user: safeUser(refreshed)
  };
}

router.post("/login", async (req, res, next) => {
  try {
    const deviceId = requireDeviceId(req);
    const { username, password } = req.body || {};
    const user = await one("SELECT * FROM users WHERE username = $1", [String(username || "").trim()]);
    if (!user || user.deleted_at || !user.active || !bcrypt.compareSync(String(password || ""), user.password_hash)) {
      return res.status(401).json({ message: "Username หรือ Password ไม่ถูกต้อง" });
    }

    return res.json(await issueSession(user, deviceId));
  } catch (error) {
    return next(error);
  }
});

router.post("/register", async (req, res, next) => {
  try {
    const deviceId = requireDeviceId(req);
    const username = String(req.body?.username || "").trim();
    const password = String(req.body?.password || "");
    const inviteKey = String(req.body?.inviteKey || "").trim().toUpperCase();
    const storeName = String(req.body?.storeName || "").trim();
    const email = String(req.body?.email || "").trim().toLowerCase();
    const phone = String(req.body?.phone || "").trim();

    if (!username || password.length < 6 || !inviteKey || !storeName || !email || !phone) {
      return res.status(400).json({ message: "กรุณากรอกชื่อร้าน อีเมล เบอร์โทร User Password และ Invite Key ให้ครบ" });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ message: "รูปแบบอีเมลไม่ถูกต้อง" });
    }

    const result = await withTransaction(async (tx) => {
      const invite = await tx.one("SELECT * FROM invite_keys WHERE invite_key = $1 FOR UPDATE", [inviteKey]);
      if (!invite || invite.status !== "unused") {
        const error = new Error("Invite Key ไม่ถูกต้อง หรือถูกใช้งานแล้ว");
        error.status = 400;
        throw error;
      }

      const sessionId = createSessionId();
      const hash = bcrypt.hashSync(password, 12);
      const user = await tx.one(`
        INSERT INTO users (
          username, password_hash, role, active, store_name, email, phone,
          bound_device_id, device_bound_at, active_session_id, last_login_at
        )
        VALUES ($1, $2, 'user', 1, $3, $4, $5, $6, NOW(), $7, NOW())
        RETURNING id, username, role, active, allow_multi_device, store_name, email, phone, bound_device_id, device_bound_at, last_login_at
      `, [username, hash, storeName, email, phone, deviceId, sessionId]);

      await tx.query("UPDATE invite_keys SET status = 'used', used_by = $1, used_at = NOW() WHERE id = $2", [user.id, invite.id]);
      return {
        token: signToken(user, sessionId),
        user: safeUser(user)
      };
    });

    return res.status(201).json(result);
  } catch (error) {
    if (error.code === "23505" || String(error.message).includes("UNIQUE")) {
      return res.status(409).json({ message: "Username นี้ถูกใช้งานแล้ว" });
    }
    return next(error);
  }
});

router.get("/me", requireAuth, (req, res) => {
  res.json({ user: req.user });
});

router.post("/logout", requireAuth, async (req, res, next) => {
  try {
    await query("UPDATE users SET active_session_id = NULL WHERE id = $1 AND active_session_id = $2", [req.user.id, req.sessionId]);
    res.json({ message: "ออกจากระบบแล้ว" });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
