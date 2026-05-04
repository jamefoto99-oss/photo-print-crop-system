import { useEffect, useState } from "react";
import { Ban, CheckCircle2, FileImage, RotateCcw, ShieldCheck, Trash2, Users } from "lucide-react";
import { apiRequest } from "../api/client";
import { IMAGE_PRESETS } from "../config/presets";

export default function AdminDashboard() {
  const [users, setUsers] = useState([]);
  const [exports, setExports] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [userExports, setUserExports] = useState([]);
  const [error, setError] = useState("");

  async function load() {
    const [usersData, exportsData] = await Promise.all([
      apiRequest("/admin/users"),
      apiRequest("/admin/exports")
    ]);
    setUsers(usersData.users);
    setExports(exportsData.exports);
  }

  useEffect(() => {
    load().catch((err) => setError(err.message));
  }, []);

  async function setActive(user, active) {
    await apiRequest(`/admin/users/${user.id}`, {
      method: "PATCH",
      body: JSON.stringify({ active })
    });
    await load();
  }

  async function deleteUser(user) {
    if (!window.confirm(`ลบ User ${user.username}? ประวัติ Export จะยังอยู่ แต่ข้อมูลติดต่อจะถูกลบ`)) return;
    await apiRequest(`/admin/users/${user.id}`, { method: "DELETE" });
    if (selectedUser?.id === user.id) {
      setSelectedUser(null);
      setUserExports([]);
    }
    await load();
  }

  async function resetDevice(user) {
    if (!window.confirm(`ปลดเครื่องของ User ${user.username}? หลังจากนี้ Login ครั้งถัดไปจะผูกกับเครื่องใหม่`)) return;
    await apiRequest(`/admin/users/${user.id}/device`, { method: "DELETE" });
    await load();
  }

  async function setAllowMultiDevice(user, allowMultiDevice) {
    const action = allowMultiDevice ? "เปิดให้ Login ได้ไม่จำกัดเครื่อง" : "กลับไปล็อก 1 เครื่อง";
    if (!window.confirm(`${action} สำหรับ User ${user.username}? Session เดิมของ User นี้จะถูกล้างและต้อง Login ใหม่`)) return;
    await apiRequest(`/admin/users/${user.id}`, {
      method: "PATCH",
      body: JSON.stringify({ allowMultiDevice })
    });
    await load();
  }

  async function viewUserExports(user) {
    const data = await apiRequest(`/admin/users/${user.id}/exports`);
    setSelectedUser(user);
    setUserExports(data.exports);
  }

  const activeUsers = users.filter((user) => user.active).length;
  const disabledUsers = users.length - activeUsers;
  const specialUsers = users.filter((user) => user.allow_multi_device).length;

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-md bg-emerald-600 text-white">
          <ShieldCheck size={22} />
        </div>
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Admin Dashboard</h2>
          <p className="text-sm text-gray-500">จัดการ User และดูประวัติ Export ทั้งระบบ</p>
        </div>
      </div>
      {error && <div className="rounded-md bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</div>}

      <div className="grid grid-cols-4 gap-4">
        <div className="panel p-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm text-gray-500">Users ทั้งหมด</div>
              <div className="text-3xl font-bold text-gray-900">{users.length}</div>
            </div>
            <Users className="text-emerald-600" />
          </div>
        </div>
        <div className="panel p-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm text-gray-500">Active</div>
              <div className="text-3xl font-bold text-gray-900">{activeUsers}</div>
            </div>
            <CheckCircle2 className="text-emerald-600" />
          </div>
        </div>
        <div className="panel p-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm text-gray-500">Disabled</div>
              <div className="text-3xl font-bold text-gray-900">{disabledUsers}</div>
            </div>
            <Ban className="text-rose-600" />
          </div>
        </div>
        <div className="panel p-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm text-gray-500">Login หลายเครื่อง</div>
              <div className="text-3xl font-bold text-gray-900">{specialUsers}</div>
            </div>
            <ShieldCheck className="text-emerald-600" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-[1fr_1.15fr] gap-5">
        <section className="panel overflow-hidden">
          <div className="border-b border-gray-100 px-4 py-3 font-bold text-gray-900">User Management</div>
          <table className="w-full">
            <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
              <tr>
                <th className="px-3 py-3">User</th>
                <th className="px-3 py-3">ร้าน</th>
                <th className="px-3 py-3">ติดต่อ</th>
                <th className="px-3 py-3">Role</th>
                <th className="px-3 py-3">Status</th>
                <th className="px-3 py-3">Device</th>
                <th className="px-3 py-3">Login</th>
                <th className="px-3 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {users.map((user) => (
                <tr key={user.id}>
                  <td className="table-cell font-semibold">{user.username}</td>
                  <td className="table-cell">{user.store_name || "-"}</td>
                  <td className="table-cell">
                    <div>{user.email || "-"}</div>
                    <div className="text-xs text-gray-500">{user.phone || "-"}</div>
                  </td>
                  <td className="table-cell">{user.role}</td>
                  <td className="table-cell">
                    <span className={`rounded px-2 py-1 text-xs font-bold ${user.active ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}>
                      {user.active ? "active" : "disabled"}
                    </span>
                  </td>
                  <td className="table-cell">
                    <div className={`text-xs font-bold ${user.allow_multi_device || user.device_bound ? "text-emerald-700" : "text-gray-500"}`}>
                      {user.allow_multi_device ? "ไม่ล็อกเครื่อง" : user.device_bound ? "ผูกเครื่องแล้ว" : "ยังไม่ผูก"}
                    </div>
                    <div className="text-xs text-gray-500">{user.last_login_at || user.device_bound_at || "-"}</div>
                    {user.role !== "admin" && !user.allow_multi_device && user.device_bound && (
                      <button type="button" className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-emerald-700" onClick={() => resetDevice(user)}>
                        <RotateCcw size={13} />
                        ปลดเครื่อง
                      </button>
                    )}
                  </td>
                  <td className="table-cell">
                    <span className={`rounded px-2 py-1 text-xs font-bold ${user.allow_multi_device ? "bg-amber-50 text-amber-700" : "bg-gray-100 text-gray-600"}`}>
                      {user.allow_multi_device ? "ไม่จำกัดเครื่อง" : "1 เครื่อง"}
                    </span>
                  </td>
                  <td className="table-cell text-right">
                    <div className="flex justify-end gap-2">
                      <button className="btn-secondary px-3" onClick={() => viewUserExports(user)}>ประวัติ</button>
                      {user.role !== "admin" && (
                        <button className={user.allow_multi_device ? "btn-danger px-3" : "btn-secondary px-3"} onClick={() => setAllowMultiDevice(user, !user.allow_multi_device)}>
                          {user.allow_multi_device ? "ล็อกเครื่อง" : "หลายเครื่อง"}
                        </button>
                      )}
                      {user.role !== "admin" && (
                        <>
                          <button className={user.active ? "btn-danger px-3" : "btn-primary px-3"} onClick={() => setActive(user, !user.active)}>
                            {user.active ? "ระงับ" : "เปิดใช้งาน"}
                          </button>
                          <button className="btn-danger px-3" onClick={() => deleteUser(user)} title="ลบ User">
                            <Trash2 size={15} />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="panel overflow-hidden">
          <div className="flex items-center gap-2 border-b border-gray-100 px-4 py-3 font-bold text-gray-900">
            <FileImage size={18} />
            Export ล่าสุด
          </div>
          <table className="w-full">
            <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
              <tr>
                <th className="px-3 py-3">User</th>
                <th className="px-3 py-3">Image ID</th>
                <th className="px-3 py-3">Filename</th>
                <th className="px-3 py-3">Size</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {exports.slice(0, 12).map((item) => (
                <tr key={`${item.created_at}-${item.image_id}`}>
                  <td className="table-cell">{item.username}</td>
                  <td className="table-cell font-mono font-semibold">{item.image_id}</td>
                  <td className="table-cell">{item.filename}</td>
                  <td className="table-cell">{IMAGE_PRESETS[item.size_key]?.label || item.size_key}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>

      {selectedUser && (
        <section className="panel overflow-hidden">
          <div className="border-b border-gray-100 px-4 py-3 font-bold text-gray-900">
            ประวัติ Export ของ {selectedUser.username}
          </div>
          <table className="w-full">
            <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
              <tr>
                <th className="px-3 py-3">วันที่</th>
                <th className="px-3 py-3">Image ID</th>
                <th className="px-3 py-3">Filename</th>
                <th className="px-3 py-3">Size</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {userExports.map((item) => (
                <tr key={`${item.created_at}-${item.image_id}`}>
                  <td className="table-cell">{item.created_at}</td>
                  <td className="table-cell font-mono font-semibold">{item.image_id}</td>
                  <td className="table-cell">{item.filename}</td>
                  <td className="table-cell">{IMAGE_PRESETS[item.size_key]?.label || item.size_key}</td>
                </tr>
              ))}
              {!userExports.length && (
                <tr>
                  <td className="px-3 py-8 text-center text-sm text-gray-500" colSpan={4}>User นี้ยังไม่มีประวัติ Export</td>
                </tr>
              )}
            </tbody>
          </table>
        </section>
      )}
    </div>
  );
}
