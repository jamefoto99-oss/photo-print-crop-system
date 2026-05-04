import { Camera, History, KeyRound, LayoutDashboard, LogOut, Settings, ShieldCheck } from "lucide-react";
import { useAuth } from "../hooks/useAuth";

const navItems = [
  { key: "workspace", label: "Workspace", icon: Camera, roles: ["admin", "user"] },
  { key: "history", label: "ประวัติ Export", icon: History, roles: ["admin", "user"] },
  { key: "settings", label: "ตั้งค่าร้าน", icon: Settings, roles: ["admin", "user"] },
  { key: "admin", label: "Admin", icon: ShieldCheck, roles: ["admin"] },
  { key: "invites", label: "Invite Keys", icon: KeyRound, roles: ["admin"] }
];

export default function Shell({ page, setPage, children }) {
  const { user, logout } = useAuth();
  const visibleItems = navItems.filter((item) => item.roles.includes(user.role));

  return (
    <div className="min-h-screen bg-[#f4f6f8]">
      <header className="sticky top-0 z-30 border-b border-gray-200 bg-white">
        <div className="flex h-16 items-center justify-between px-5">
          <button onClick={() => setPage("workspace")} className="flex items-center gap-3 text-left">
            <div className="flex h-10 w-10 items-center justify-center rounded-md bg-emerald-600 text-white">
              <Camera size={22} />
            </div>
            <div>
              <div className="text-lg font-bold text-gray-900">ระบบ Crop รูปเพื่องานพิมพ์ที่หลากหลาย</div>
              <div className="text-xs text-gray-500">4x6 นิ้ว · 300 DPI · หน้าร้านถ่ายรูปติดบัตร</div>
            </div>
          </button>

          <div className="flex items-center gap-2">
            <div className="mr-2 rounded-md bg-gray-100 px-3 py-2 text-sm text-gray-700">
              {user.username} · {user.role}
            </div>
            <button onClick={logout} className="btn-secondary">
              <LogOut size={16} />
              Logout
            </button>
          </div>
        </div>
        <nav className="flex gap-1 border-t border-gray-100 px-5 py-2">
          {visibleItems.map((item) => {
            const Icon = item.icon;
            const active = page === item.key;
            return (
              <button
                key={item.key}
                onClick={() => setPage(item.key)}
                className={`btn px-3 py-2 ${active ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200" : "text-gray-600 hover:bg-gray-100"}`}
              >
                <Icon size={16} />
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>
      <main className="px-5 py-5">{children}</main>
    </div>
  );
}

