import { useEffect, useState } from "react";
import { Copy, KeyRound, Plus, Trash2 } from "lucide-react";
import { apiRequest } from "../api/client";

export default function InviteKeysPage() {
  const [keys, setKeys] = useState([]);
  const [message, setMessage] = useState("");

  async function loadKeys() {
    const data = await apiRequest("/admin/invite-keys");
    setKeys(data.keys);
  }

  useEffect(() => {
    loadKeys().catch((error) => setMessage(error.message));
  }, []);

  async function createKey() {
    const data = await apiRequest("/admin/invite-keys", { method: "POST" });
    setMessage(`สร้าง Key ใหม่: ${data.key.invite_key}`);
    await loadKeys();
  }

  async function disableKey(id) {
    await apiRequest(`/admin/invite-keys/${id}/disable`, { method: "PATCH" });
    await loadKeys();
  }

  async function deleteKey(id) {
    await apiRequest(`/admin/invite-keys/${id}`, { method: "DELETE" });
    await loadKeys();
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Invite Key Management</h2>
          <p className="text-sm text-gray-500">Key ใช้สมัครได้ 1 ครั้ง และจะเปลี่ยนเป็น Used ทันที</p>
        </div>
        <button className="btn-primary" onClick={createKey}>
          <Plus size={18} />
          สร้าง Invite Key
        </button>
      </div>
      {message && <div className="rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{message}</div>}
      <div className="panel overflow-hidden">
        <table className="w-full border-collapse">
          <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
            <tr>
              <th className="px-3 py-3">Key</th>
              <th className="px-3 py-3">Status</th>
              <th className="px-3 py-3">Created By</th>
              <th className="px-3 py-3">Used By</th>
              <th className="px-3 py-3">Created</th>
              <th className="px-3 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {keys.map((key) => (
              <tr key={key.id}>
                <td className="table-cell font-mono font-semibold">
                  <div className="flex items-center gap-2">
                    <KeyRound size={15} className="text-amber-500" />
                    {key.invite_key}
                    <button className="rounded p-1 text-gray-400 hover:bg-gray-100" onClick={() => navigator.clipboard?.writeText(key.invite_key)}>
                      <Copy size={14} />
                    </button>
                  </div>
                </td>
                <td className="table-cell">
                  <span className={`rounded px-2 py-1 text-xs font-bold ${key.status === "unused" ? "bg-emerald-50 text-emerald-700" : key.status === "used" ? "bg-gray-100 text-gray-600" : "bg-rose-50 text-rose-700"}`}>
                    {key.status}
                  </span>
                </td>
                <td className="table-cell">{key.created_by_username || "-"}</td>
                <td className="table-cell">{key.used_by_username || "-"}</td>
                <td className="table-cell">{key.created_at}</td>
                <td className="table-cell text-right">
                  {key.status === "unused" && (
                    <div className="flex justify-end gap-2">
                      <button className="btn-secondary px-3" onClick={() => disableKey(key.id)}>ปิดใช้</button>
                      <button className="btn-danger px-3" onClick={() => deleteKey(key.id)}>
                        <Trash2 size={15} />
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

