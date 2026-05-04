import { useEffect, useState } from "react";
import { Save, Settings } from "lucide-react";
import { apiRequest } from "../api/client";
import { DEFAULT_SHOP_SETTINGS } from "../config/presets";
import { useAuth } from "../hooks/useAuth";

function mergeSettings(settings) {
  return {
    ...DEFAULT_SHOP_SETTINGS,
    ...settings,
    border: { ...DEFAULT_SHOP_SETTINGS.border, ...(settings?.border || {}) },
    cutMark: { ...DEFAULT_SHOP_SETTINGS.cutMark, ...(settings?.cutMark || {}) },
    caption: { ...DEFAULT_SHOP_SETTINGS.caption, ...(settings?.caption || {}) }
  };
}

export default function SettingsPage() {
  const { user } = useAuth();
  const [settings, setSettings] = useState(DEFAULT_SHOP_SETTINGS);
  const [message, setMessage] = useState("");

  useEffect(() => {
    apiRequest("/settings")
      .then((data) => setSettings(mergeSettings(data.settings)))
      .catch((error) => setMessage(error.message));
  }, []);

  async function save() {
    const data = await apiRequest("/settings", {
      method: "PUT",
      body: JSON.stringify({ settings })
    });
    setSettings(data.settings);
    setMessage("บันทึกค่าเริ่มต้นของร้านแล้ว");
  }

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-md bg-emerald-600 text-white">
          <Settings size={22} />
        </div>
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Settings Page</h2>
          <p className="text-sm text-gray-500">ค่าเริ่มต้นสำหรับ Margin, Gap, Border, Font และเครื่องมือ Export</p>
        </div>
      </div>
      {message && <div className="rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{message}</div>}
      <div className="panel p-5">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="control-label">Default Margin</label>
            <input className="input mt-1" type="number" value={settings.margin} onChange={(event) => setSettings({ ...settings, margin: Number(event.target.value) })} disabled={user.role !== "admin"} />
          </div>
          <div>
            <label className="control-label">Default Gap</label>
            <input className="input mt-1" type="number" value={settings.gap} onChange={(event) => setSettings({ ...settings, gap: Number(event.target.value) })} disabled={user.role !== "admin"} />
          </div>
          <div>
            <label className="control-label">Border Width</label>
            <input className="input mt-1" type="number" min="1" max="10" value={settings.border.width} onChange={(event) => setSettings({ ...settings, border: { ...settings.border, width: Number(event.target.value) } })} disabled={user.role !== "admin"} />
          </div>
          <div>
            <label className="control-label">Border Opacity</label>
            <input className="input mt-1" type="number" min="0" max="100" value={settings.border.opacity} onChange={(event) => setSettings({ ...settings, border: { ...settings.border, opacity: Number(event.target.value) } })} disabled={user.role !== "admin"} />
          </div>
          <div>
            <label className="control-label">Border Offset</label>
            <input className="input mt-1" type="number" min="0" max="120" value={settings.border.offset || 0} onChange={(event) => setSettings({ ...settings, border: { ...settings.border, offset: Number(event.target.value) } })} disabled={user.role !== "admin"} />
          </div>
          <div>
            <label className="control-label">Cut Mark Length</label>
            <input className="input mt-1" type="number" min="1" max="120" value={settings.cutMark.length} onChange={(event) => setSettings({ ...settings, cutMark: { ...settings.cutMark, length: Number(event.target.value) } })} disabled={user.role !== "admin"} />
          </div>
          <div>
            <label className="control-label">Cut Mark Width</label>
            <input className="input mt-1" type="number" min="1" max="10" value={settings.cutMark.width} onChange={(event) => setSettings({ ...settings, cutMark: { ...settings.cutMark, width: Number(event.target.value) } })} disabled={user.role !== "admin"} />
          </div>
          <div>
            <label className="control-label">Cut Mark Offset</label>
            <input className="input mt-1" type="number" min="0" max="120" value={settings.cutMark.offset || 0} onChange={(event) => setSettings({ ...settings, cutMark: { ...settings.cutMark, offset: Number(event.target.value) } })} disabled={user.role !== "admin"} />
          </div>
          <div>
            <label className="control-label">Font Size</label>
            <input className="input mt-1" type="number" min="8" max="80" value={settings.caption.fontSize} onChange={(event) => setSettings({ ...settings, caption: { ...settings.caption, fontSize: Number(event.target.value) } })} disabled={user.role !== "admin"} />
          </div>
          <div>
            <label className="control-label">Caption Offset</label>
            <input className="input mt-1" type="number" min="0" max="160" value={settings.caption.offset ?? 8} onChange={(event) => setSettings({ ...settings, caption: { ...settings.caption, offset: Number(event.target.value) } })} disabled={user.role !== "admin"} />
          </div>
          <div>
            <label className="control-label">Caption Align</label>
            <select className="input mt-1" value={settings.caption.align || "right"} onChange={(event) => setSettings({ ...settings, caption: { ...settings.caption, align: event.target.value } })} disabled={user.role !== "admin"}>
              <option value="right">ชิดขวา</option>
              <option value="center">กึ่งกลาง</option>
              <option value="left">ชิดซ้าย</option>
            </select>
          </div>
        </div>
        <div className="mt-5 flex justify-end">
          <button className="btn-primary" onClick={save} disabled={user.role !== "admin"}>
            <Save size={17} />
            บันทึก Settings
          </button>
        </div>
      </div>
    </div>
  );
}
