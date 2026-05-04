const DEVICE_KEY = "photo-print-device-id";

function createDeviceId() {
  if (window.crypto?.randomUUID) {
    return `web-${window.crypto.randomUUID()}`;
  }
  const random = Math.random().toString(36).slice(2);
  const timestamp = Date.now().toString(36);
  return `web-${timestamp}-${random}`;
}

function isValidDeviceId(deviceId) {
  return /^[-A-Za-z0-9_.:]{16,128}$/.test(String(deviceId || ""));
}

export function getDeviceId() {
  try {
    const existing = localStorage.getItem(DEVICE_KEY);
    if (isValidDeviceId(existing)) return existing;

    const next = createDeviceId();
    localStorage.setItem(DEVICE_KEY, next);
    return next;
  } catch {
    return createDeviceId();
  }
}
