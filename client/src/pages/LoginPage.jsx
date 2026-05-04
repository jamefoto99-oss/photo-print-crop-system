import { useState } from "react";
import { Camera, LogIn } from "lucide-react";
import { useAuth } from "../hooks/useAuth";

export default function LoginPage({ onGoRegister }) {
  const { login } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(username, password);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#eef2f3] p-6">
      <form onSubmit={handleSubmit} className="panel w-full max-w-md p-6" autoComplete="off">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-md bg-emerald-600 text-white">
            <Camera size={24} />
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-900">เข้าสู่ระบบ</h1>
            <p className="text-sm text-gray-500">ระบบ Crop รูปสำหรับงานพิมพ์ 4x6</p>
          </div>
        </div>
        {error && <div className="mb-4 rounded-md bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</div>}
        <div className="space-y-4">
          <div>
            <label className="control-label">Username</label>
            <input className="input mt-1" name="photo-print-login-user" value={username} onChange={(event) => setUsername(event.target.value)} autoComplete="off" autoFocus />
          </div>
          <div>
            <label className="control-label">Password</label>
            <input className="input mt-1" name="photo-print-login-pass" type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="new-password" />
          </div>
          <button className="btn-primary w-full py-3" disabled={loading}>
            <LogIn size={18} />
            {loading ? "กำลังเข้าสู่ระบบ..." : "Login"}
          </button>
          <button type="button" className="btn-secondary w-full" onClick={onGoRegister}>
            ยังไม่มีบัญชี · Register ด้วย Invite Key
          </button>
        </div>
      </form>
    </div>
  );
}
