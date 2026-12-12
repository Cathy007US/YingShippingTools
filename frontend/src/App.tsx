import { useState } from "react";
import AppShell, { type TabKey } from "./components/AppShell";
import HomePage from "./pages/HomePage";
import BolPage from "./pages/BolPage";
import DoPage from "./pages/DoPage";
import LoginPage from "./pages/LoginPage";

const AUTH_KEY = "ying-auth-user";

export default function App() {
  const [user, setUser] = useState<string | null>(() => {
    try {
      return localStorage.getItem(AUTH_KEY);
    } catch {
      return null;
    }
  });
  const [tab, setTab] = useState<TabKey>("home");

  const handleLogin = (name: string) => {
    setUser(name);
    setTab("home");
    try {
      localStorage.setItem(AUTH_KEY, name);
    } catch {
      // 隐私模式下忽略
    }
  };

  const handleLogout = () => {
    setUser(null);
    try {
      localStorage.removeItem(AUTH_KEY);
    } catch {
      // 隐私模式下忽略
    }
  };

  if (!user) {
    return <LoginPage onSuccess={handleLogin} />;
  }

  return (
    <AppShell activeTab={tab} onTabChange={setTab} onLogout={handleLogout}>
      {tab === "home" ? <HomePage /> : tab === "bol" ? <BolPage /> : <DoPage />}
    </AppShell>
  );
}
