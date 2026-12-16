"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, LayoutDashboard, Library, Settings, BookOpen } from "lucide-react";

export default function ProfileSettingsPage() {
  const [name, setName] = useState(() => {
    if (typeof window === "undefined") return "Jordan Miller";
    try {
      const profile = JSON.parse(localStorage.getItem("profile-settings") || "null");
      return profile?.name || "Jordan Miller";
    } catch {
      return "Jordan Miller";
    }
  });
  const [role, setRole] = useState(() => {
    if (typeof window === "undefined") return "Production Team";
    try {
      const profile = JSON.parse(localStorage.getItem("profile-settings") || "null");
      return profile?.role || "Production Team";
    } catch {
      return "Production Team";
    }
  });
  const [initials, setInitials] = useState(() => {
    if (typeof window === "undefined") return "JM";
    try {
      const profile = JSON.parse(localStorage.getItem("profile-settings") || "null");
      return profile?.initials || "JM";
    } catch {
      return "JM";
    }
  });
  const [saved, setSaved] = useState(false);

  function saveProfile() {
    const nextName = name.trim() || "Jordan Miller";
    const nextRole = role.trim() || "Production Team";
    const nextInitials = initials.trim().toUpperCase()
      || nextName.split(" ").map((part: string) => part[0]).join("").slice(0, 2);

    localStorage.setItem("profile-settings", JSON.stringify({
      name: nextName,
      role: nextRole,
      initials: nextInitials,
    }));
    setName(nextName);
    setRole(nextRole);
    setInitials(nextInitials);
    setSaved(true);
    window.dispatchEvent(new Event("profile-settings-updated"));
  }

  function resetProfile() {
    localStorage.removeItem("profile-settings");
    setName("Jordan Miller");
    setRole("Production Team");
    setInitials("JM");
    setSaved(false);
    window.dispatchEvent(new Event("profile-settings-updated"));
  }

  return (
    <main className="portal-shell">
      <aside className="sidebar">
        <Link className="brand" href="/" aria-label="Minth Training Portal">
          <div className="brand-mark"><span>MINTH</span></div>
          <div className="brand-copy"><strong>TRAINING</strong><span>PORTAL</span></div>
        </Link>
        <nav className="main-nav" aria-label="Main navigation">
          <Link className="nav-item" href="/"><LayoutDashboard size={18} /><span>Dashboard</span></Link>
          <Link className="nav-item" href="/my-learning"><BookOpen size={18} /><span>My Learning</span></Link>
          <Link className="nav-item" href="/course-library"><Library size={18} /><span>Course Library</span></Link>
          <Link className="nav-item selected" href="/profile"><Settings size={18} /><span>Profile</span></Link>
        </nav>
      </aside>

      <section className="workspace">
        <header className="topbar profile-settings-topbar">
          <Link className="back-link" href="/"><ArrowLeft size={17} /> Dashboard</Link>
        </header>

        <div className="content profile-settings-content">
          <div className="welcome-row">
            <div>
              <p className="eyebrow">ACCOUNT</p>
              <h1>Profile settings</h1>
              <p className="subtitle">Update how your name and role appear across the portal.</p>
            </div>
          </div>

          <section className="section-block profile-settings-page-card">
            <div className="profile-preview">
              <div className="profile-preview-avatar">{initials || "JM"}</div>
              <div><strong>{name || "Jordan Miller"}</strong><span>{role || "Production Team"}</span></div>
            </div>

            <div className="profile-settings-page-fields">
              <label><span>Name</span><input value={name} onChange={(event) => { setName(event.target.value); setSaved(false); }} /></label>
              <label><span>Role or team</span><input value={role} onChange={(event) => { setRole(event.target.value); setSaved(false); }} /></label>
              <label><span>Initials</span><input value={initials} maxLength={3} onChange={(event) => { setInitials(event.target.value.toUpperCase()); setSaved(false); }} /></label>
            </div>

            <div className="profile-settings-page-actions">
              <button type="button" className="profile-settings-reset" onClick={resetProfile}>Reset</button>
              <button type="button" className="profile-settings-save" onClick={saveProfile}>Save changes</button>
            </div>
            {saved && <p className="profile-save-status">Profile changes saved.</p>}
          </section>
        </div>
      </section>
    </main>
  );
}
