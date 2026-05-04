import { useState } from "react";
import { KeyRound, UserPlus } from "lucide-react";
import { useAuth } from "../hooks/useAuth";

export default function RegisterPage({ onGoLogin }) {
  const { register } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [storeName, setStoreName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [inviteKey, setInviteKey] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      await register({ username, password, storeName, email, phone, inviteKey });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#eef2f3] p-6">
      <form onSubmit={handleSubmit} className="panel w-full max-w-lg p-6">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-md bg-amber-500 text-white">
            <KeyRound size={24} />
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-900">Register</h1>
            <p className="text-sm text-gray-500">ต้องใช้ Invite Key จาก Admin</p>
          </div>
        </div>
        {error && <div className="mb-4 rounded-md bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</div>}
        <div className="space-y-4">
          <div>
            <label className="control-label">User</label>
            <input className="input mt-1" value={username} onChange={(event) => setUsername(event.target.value)} />
          </div>
          <div>
            <label className="control-label">Password</label>
            <input className="input mt-1" type="password" value={password} onChange={(event) => setPassword(event.target.value)} />
          </div>
          <div>
            <label className="control-label">ชื่อร้าน</label>
            <input className="input mt-1" value={storeName} onChange={(event) => setStoreName(event.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="control-label">อีเมล</label>
              <input className="input mt-1" type="email" value={email} onChange={(event) => setEmail(event.target.value)} />
            </div>
            <div>
              <label className="control-label">เบอร์โทร</label>
              <input className="input mt-1" value={phone} onChange={(event) => setPhone(event.target.value)} />
            </div>
          </div>
          <div>
            <label className="control-label">Invite Key</label>
            <input className="input mt-1 uppercase" value={inviteKey} onChange={(event) => setInviteKey(event.target.value.toUpperCase())} />
          </div>
          <button className="btn-primary w-full py-3" disabled={loading}>
            <UserPlus size={18} />
            {loading ? "กำลังสมัคร..." : "Register"}
          </button>
          <button type="button" className="btn-secondary w-full" onClick={onGoLogin}>
            กลับไป Login
          </button>
        </div>
      </form>
    </div>
  );
}
