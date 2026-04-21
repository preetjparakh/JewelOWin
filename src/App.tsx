import { NavLink, Route, Routes } from "react-router-dom";
import { FormEvent, useState } from "react";
import { useAuth } from "./lib/auth";
import { DashboardPage } from "./pages/DashboardPage";
import { AuthPage } from "./pages/AuthPage";
import { LedgerPage } from "./pages/LedgerPage";
import { OldGoldPage } from "./pages/OldGoldPage";
import { OrdersPage } from "./pages/OrdersPage";
import { PeoplePage } from "./pages/PeoplePage";
import { TradeAccountsPage } from "./pages/TradeAccountsPage";
import { isSupabaseConfigured } from "./lib/supabase";

export default function App() {
  const { session, profile, isLoading, signOut, updatePassword } = useAuth();
  const [password, setPassword] = useState("");
  const [passwordMessage, setPasswordMessage] = useState("");
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  const [isPasswordPanelOpen, setIsPasswordPanelOpen] = useState(false);

  if (!isSupabaseConfigured) {
    return (
      <div className="auth-shell">
        <div className="auth-card">
          <h1>Supabase setup required</h1>
          <p className="muted">Add valid Supabase configuration to continue.</p>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="auth-shell">
        <div className="auth-card">
          <h1>Loading...</h1>
        </div>
      </div>
    );
  }

  if (!session) {
    return <AuthPage />;
  }

  async function handlePasswordSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPasswordMessage("");

    if (password.trim().length < 6) {
      setPasswordMessage("Password must be at least 6 characters.");
      return;
    }

    setIsUpdatingPassword(true);
    const result = await updatePassword(password.trim());
    setPasswordMessage(result ?? "Password updated successfully.");
    if (!result) {
      setPassword("");
      setIsPasswordPanelOpen(false);
    }
    setIsUpdatingPassword(false);
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div>
          <p className="eyebrow">Jewellery Rojmel</p>
          <h1>Daily Ledger</h1>
          <p className="sidebar-copy">
            Basic operating system for date-wise entries, people, and daily totals.
          </p>
        </div>

        <nav className="nav">
          <NavLink
            to="/"
            end
            className={({ isActive }) => (isActive ? "nav-link active" : "nav-link")}
          >
            Dashboard
          </NavLink>
          <NavLink
            to="/entries"
            className={({ isActive }) => (isActive ? "nav-link active" : "nav-link")}
          >
            Add Entry
          </NavLink>
          <NavLink
            to="/people"
            className={({ isActive }) => (isActive ? "nav-link active" : "nav-link")}
          >
            People
          </NavLink>
          <NavLink
            to="/trade-accounts"
            className={({ isActive }) => (isActive ? "nav-link active" : "nav-link")}
          >
            Balances
          </NavLink>
          <NavLink
            to="/orders"
            className={({ isActive }) => (isActive ? "nav-link active" : "nav-link")}
          >
            Orders
          </NavLink>
          <NavLink
            to="/old-gold"
            className={({ isActive }) => (isActive ? "nav-link active" : "nav-link")}
          >
            Old Gold
          </NavLink>
        </nav>

        <div className="stack">
          <div className="status-card">
            <span className="status-dot online" />
            JewelO account: {profile?.username ?? session.user.email}
          </div>
          <div className="account-panel">
            <p className="eyebrow">Account</p>
            <button
              className="ghost-button medium-button"
              type="button"
              onClick={() => {
                setPasswordMessage("");
                setIsPasswordPanelOpen((current) => !current);
              }}
            >
              {isPasswordPanelOpen ? "Close Password Option" : "Change Password"}
            </button>
            {isPasswordPanelOpen ? (
              <form className="form-stack" onSubmit={handlePasswordSubmit}>
                <label>
                  <span>New password</span>
                  <input
                    autoComplete="new-password"
                    type="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Enter new password"
                  />
                </label>
                {passwordMessage ? <div className="account-message">{passwordMessage}</div> : null}
                <button className="ghost-button medium-button" disabled={isUpdatingPassword} type="submit">
                  {isUpdatingPassword ? "Updating..." : "Update Password"}
                </button>
              </form>
            ) : passwordMessage ? (
              <div className="account-message">{passwordMessage}</div>
            ) : null}
            <button className="logout-button" type="button" onClick={() => void signOut()}>
              Logout
            </button>
          </div>
        </div>
      </aside>

      <main className="main-panel">
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/entries" element={<LedgerPage />} />
          <Route path="/people" element={<PeoplePage />} />
          <Route path="/trade-accounts" element={<TradeAccountsPage />} />
          <Route path="/orders" element={<OrdersPage />} />
          <Route path="/old-gold" element={<OldGoldPage />} />
        </Routes>
      </main>
    </div>
  );
}
