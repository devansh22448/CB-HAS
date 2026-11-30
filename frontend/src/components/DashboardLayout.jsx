import { Activity, HeartPulse, LogOut, Menu, ShieldCheck, Stethoscope, UserRound, X } from "lucide-react";
import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext.jsx";
import { dashboardPath } from "../auth/routeHelpers.js";
import CareFlowLogo from "./CareFlowLogo.jsx";

const roleLabels = {
  admin: "Administrator",
  doctor: "Doctor",
  patient: "Patient",
};

function initials(name = "") {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("") || "U";
}

export default function DashboardLayout({ children, displayUser, preview = false }) {
  const auth = useAuth();
  const user = displayUser || auth.user;
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const signOut = () => {
    if (preview) {
      navigate("/__preview", { replace: true });
    } else {
      auth.logout();
      navigate("/login", { replace: true });
    }
  };

  return (
    <div className="app-shell">
      <aside className={`sidebar${menuOpen ? " sidebar-open" : ""}`}>
        <div className="sidebar-brand">
          <CareFlowLogo light compact />
          <button className="icon-button mobile-close" onClick={() => setMenuOpen(false)} aria-label="Close navigation">
            <X size={19} />
          </button>
        </div>
        <div className="workspace-label">{preview ? "DEVELOPMENT PREVIEW" : "WORKSPACE"}</div>
        <nav className="side-nav" aria-label="Main navigation">
          <NavLink
            to={preview ? `/__preview/${user.role}` : dashboardPath(user.role)}
            end
            onClick={() => setMenuOpen(false)}
            className={({ isActive }) => `side-link${isActive ? " side-link-active" : ""}`}
          >
            <Activity size={18} strokeWidth={1.8} />
            <span>Overview</span>
          </NavLink>
          {preview && (
            <div className="preview-role-links">
              <span className="preview-nav-label">PREVIEW AS</span>
              <NavLink to="/__preview/admin" onClick={() => setMenuOpen(false)} className={({ isActive }) => `side-link${isActive ? " side-link-active" : ""}`}>
                <ShieldCheck size={17} /><span>Admin</span>
              </NavLink>
              <NavLink to="/__preview/doctor" onClick={() => setMenuOpen(false)} className={({ isActive }) => `side-link${isActive ? " side-link-active" : ""}`}>
                <Stethoscope size={17} /><span>Doctor</span>
              </NavLink>
              <NavLink to="/__preview/patient" onClick={() => setMenuOpen(false)} className={({ isActive }) => `side-link${isActive ? " side-link-active" : ""}`}>
                <UserRound size={17} /><span>Patient</span>
              </NavLink>
            </div>
          )}
        </nav>
        <div className="sidebar-bottom">
          <div className={preview ? "sidebar-preview-note" : "sidebar-secure"}>
            <span className={preview ? "preview-dot" : "status-dot"} />
            {preview ? "Visual preview · no account" : "Secure workspace"}
          </div>
          <div className="sidebar-user">
            <span className="avatar avatar-sidebar">{initials(user.name)}</span>
            <div className="sidebar-user-copy">
              <strong>{user.name}</strong>
              <span>{roleLabels[user.role]}</span>
            </div>
          </div>
        </div>
      </aside>
      {menuOpen && <button className="sidebar-backdrop" onClick={() => setMenuOpen(false)} aria-label="Close navigation" />}

      <div className="main-column">
        <header className="topbar">
          <button className="icon-button mobile-menu" onClick={() => setMenuOpen(true)} aria-label="Open navigation">
            <Menu size={21} />
          </button>
          <div className={`topbar-context${preview ? " topbar-context-preview" : ""}`}>
            <span className={preview ? "preview-dot" : "topbar-dot"} />
            {preview ? "Development preview" : "Care team portal"}
          </div>
          <div className="topbar-user">
            <span className="topbar-identity"><strong>{user.name}</strong><span>{roleLabels[user.role]}</span></span>
            <span className="avatar">{initials(user.name)}</span>
            <button className="button button-quiet" onClick={signOut}>
              <LogOut size={16} /><span>{preview ? "Exit preview" : "Sign out"}</span>
            </button>
          </div>
        </header>
        <main className="dashboard-main">{children}</main>
        <footer className="app-footer">
          <span><HeartPulse size={14} /> CareFlow</span>
          <span>{preview ? "Preview only · no API data or authenticated session" : "Secure access to your hospital workspace"}</span>
        </footer>
      </div>
    </div>
  );
}
