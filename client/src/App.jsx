import { useState } from "react";
import Shell from "./components/Shell";
import { useAuth } from "./hooks/useAuth";
import AdminDashboard from "./pages/AdminDashboard";
import HistoryPage from "./pages/HistoryPage";
import InviteKeysPage from "./pages/InviteKeysPage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import SettingsPage from "./pages/SettingsPage";
import WorkspacePage from "./pages/WorkspacePage";

export default function App() {
  const { user, loading } = useAuth();
  const [authPage, setAuthPage] = useState("login");
  const [page, setPage] = useState("workspace");

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#eef2f3] text-gray-600">
        กำลังโหลดระบบ...
      </div>
    );
  }

  if (!user) {
    return authPage === "login"
      ? <LoginPage onGoRegister={() => setAuthPage("register")} />
      : <RegisterPage onGoLogin={() => setAuthPage("login")} />;
  }

  let content = <WorkspacePage />;
  if (page === "history") content = <HistoryPage />;
  if (page === "settings") content = <SettingsPage />;
  if (page === "admin" && user.role === "admin") content = <AdminDashboard />;
  if (page === "invites" && user.role === "admin") content = <InviteKeysPage />;

  return (
    <Shell page={page} setPage={setPage}>
      {content}
    </Shell>
  );
}

