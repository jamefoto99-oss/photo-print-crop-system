const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const { one } = require("../db");

function createSessionId() {
  return crypto.randomBytes(24).toString("hex");
}

function getDeviceId(req) {
  return String(req.get("X-Device-Id") || req.body?.deviceId || "").trim();
}

function validateDeviceId(deviceId) {
  return /^[-A-Za-z0-9_.:]{16,128}$/.test(deviceId);
}

function requireDeviceId(req) {
  const deviceId = getDeviceId(req);
  if (!validateDeviceId(deviceId)) {
    const error = new Error("ไม่พบรหัสเครื่อง กรุณาใช้ Browser เดิมหรือติดต่อ Admin เพื่อปลดเครื่อง");
    error.status = 400;
    throw error;
  }
  return deviceId;
}

function signToken(user, sessionId) {
  return jwt.sign(
    { sub: user.id, username: user.username, role: user.role, sid: sessionId },
    process.env.JWT_SECRET || "dev-secret-change-me",
    { expiresIn: "12h" }
  );
}

async function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) {
    return res.status(401).json({ message: "กรุณาเข้าสู่ระบบ" });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET || "dev-secret-change-me");
    const row = await one(`
      SELECT id, username, role, active, allow_multi_device, store_name, email, phone, bound_device_id, active_session_id, deleted_at, created_at
      FROM users
      WHERE id = $1
    `, [payload.sub]);

    if (!row || row.deleted_at || !row.active) {
      return res.status(401).json({ message: "บัญชีถูกปิดใช้งานหรือไม่มีอยู่ในระบบ" });
    }
    const allowMultiDevice = Boolean(row.allow_multi_device);
    if (!allowMultiDevice && (!payload.sid || payload.sid !== row.active_session_id)) {
      return res.status(401).json({ message: "Session นี้ถูกแทนที่แล้ว กรุณา Login ใหม่" });
    }

    const deviceId = getDeviceId(req);
    if (!allowMultiDevice && (!validateDeviceId(deviceId) || row.bound_device_id !== deviceId)) {
      return res.status(403).json({ message: "บัญชีนี้ถูกผูกไว้กับเครื่องอื่น กรุณาใช้เครื่องเดิมหรือติดต่อ Admin" });
    }

    req.user = {
      id: row.id,
      username: row.username,
      role: row.role,
      active: row.active,
      storeName: row.store_name,
      email: row.email,
      phone: row.phone,
      allowMultiDevice,
      created_at: row.created_at
    };
    req.sessionId = payload.sid;
    req.deviceId = deviceId;
    return next();
  } catch (error) {
    return res.status(401).json({ message: "Session หมดอายุ กรุณา Login ใหม่" });
  }
}

function requireAdmin(req, res, next) {
  if (req.user?.role !== "admin") {
    return res.status(403).json({ message: "ต้องเป็น Admin เท่านั้น" });
  }
  return next();
}

module.exports = { createSessionId, requireDeviceId, signToken, requireAuth, requireAdmin };
