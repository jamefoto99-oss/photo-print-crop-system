import { useEffect, useState } from "react";
import { History } from "lucide-react";
import { apiRequest } from "../api/client";
import { IMAGE_PRESETS } from "../config/presets";

export default function HistoryPage() {
  const [exports, setExports] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    apiRequest("/exports/history")
      .then((data) => setExports(data.exports))
      .catch((err) => setError(err.message));
  }, []);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-md bg-emerald-600 text-white">
          <History size={22} />
        </div>
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Export History</h2>
          <p className="text-sm text-gray-500">ประวัติไฟล์ที่ Export จากบัญชีนี้</p>
        </div>
      </div>
      {error && <div className="rounded-md bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</div>}
      <div className="panel overflow-hidden">
        <table className="w-full border-collapse">
          <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
            <tr>
              <th className="px-3 py-3">วันที่</th>
              <th className="px-3 py-3">Image ID</th>
              <th className="px-3 py-3">ไฟล์</th>
              <th className="px-3 py-3">ขนาด</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {exports.map((item) => (
              <tr key={`${item.created_at}-${item.image_id}`}>
                <td className="table-cell">{item.created_at}</td>
                <td className="table-cell font-mono font-semibold">{item.image_id}</td>
                <td className="table-cell">{item.filename}</td>
                <td className="table-cell">{IMAGE_PRESETS[item.size_key]?.label || item.size_key}</td>
              </tr>
            ))}
            {!exports.length && (
              <tr>
                <td className="px-3 py-8 text-center text-sm text-gray-500" colSpan={4}>ยังไม่มีประวัติ Export</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
