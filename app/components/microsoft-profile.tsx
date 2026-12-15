"use client";

import { useEffect, useState } from "react";
import type { AccountInfo } from "@azure/msal-browser";
import { LogOut, Settings, UserRound } from "lucide-react";
import Link from "next/link";
import { loginRequest, msalInstance } from "../lib/msal";

function ProfileSettingsModal({
  name,
  role,
  initials,
  onNameChange,
  onRoleChange,
  onInitialsChange,
  onClose,
  onReset,
  onSave,
}: {
  name: string;
  role: string;
  initials: string;
  onNameChange: (value: string) => void;
  onRoleChange: (value: string) => void;
  onInitialsChange: (value: string) => void;
  onClose: () => void;
  onReset: () => void;
  onSave: () => void;
}) {
  return (
    <div className="profile-settings-overlay" role="presentation" onMouseDown={onClose}>
      <div className="profile-settings-modal" role="dialog" aria-modal="true" aria-label="Profile settings" onMouseDown={(event) => event.stopPropagation()}>
        <div className="profile-settings-heading">
          <div>
            <p className="eyebrow">ACCOUNT</p>
            <h2>Profile settings</h2>
          </div>
          <button type="button" className="profile-settings-close" onClick={onClose} aria-label="Close profile settings">×</button>
        </div>
        <div className="profile-settings-fields">
          <label>
            <span>Name</span>
            <input value={name} onChange={(event) => onNameChange(event.target.value)} />
          </label>
          <label>
            <span>Role or team</span>
            <input value={role} onChange={(event) => onRoleChange(event.target.value)} />
          </label>
          <label>
            <span>Initials</span>
            <input value={initials} maxLength={3} onChange={(event) => onInitialsChange(event.target.value.toUpperCase())} />
          </label>
        </div>
        <div className="profile-settings-actions">
          <button type="button" className="profile-settings-reset" onClick={onReset}>Reset</button>
          <button type="button" className="profile-settings-save" onClick={onSave}>Save changes</button>
        </div>
      </div>
    </div>
  );
}

export default function MicrosoftProfile({ variant = "topbar" }: { variant?: "topbar" | "sidebar" }) {
  const [account, setAccount] = useState<AccountInfo | null>(null);
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState("");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [profileName, setProfileName] = useState("Jordan Miller");
  const [profileRole, setProfileRole] = useState("Production Team");
  const [profileInitials, setProfileInitials] = useState("JM");

  useEffect(() => {
    let active = true;

    const loadProfileSettings = () => {
      try {
        const saved = JSON.parse(localStorage.getItem("profile-settings") || "null");
        if (saved) {
          setProfileName(saved.name || "Jordan Miller");
          setProfileRole(saved.role || "Production Team");
          setProfileInitials(saved.initials || "JM");
        }
      } catch {
        setProfileName("Jordan Miller");
        setProfileRole("Production Team");
        setProfileInitials("JM");
      }
    };

    loadProfileSettings();
    window.addEventListener("profile-settings-updated", loadProfileSettings);

    async function initialize() {
      try {
        await msalInstance.initialize();
        await msalInstance.handleRedirectPromise();
        if (!active) return;
        setAccount(msalInstance.getAllAccounts()[0] || null);
      } catch (error) {
        if (active) setStatus(error instanceof Error ? error.message : "Microsoft sign-in could not start.");
      }
    }

    void initialize();
    return () => {
      active = false;
      window.removeEventListener("profile-settings-updated", loadProfileSettings);
    };
  }, []);

  async function signIn() {
    setStatus("");
    try {
      await msalInstance.initialize();
      const result = await msalInstance.loginPopup(loginRequest);
      setAccount(result.account);
      setOpen(false);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Microsoft sign-in failed.");
    }
  }

  function saveProfileSettings() {
    const name = profileName.trim() || "Jordan Miller";
    const role = profileRole.trim() || "Production Team";
    const initials = profileInitials.trim().slice(0, 3).toUpperCase()
      || name.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase();

    localStorage.setItem("profile-settings", JSON.stringify({ name, role, initials }));
    setProfileName(name);
    setProfileRole(role);
    setProfileInitials(initials);
    window.dispatchEvent(new Event("profile-settings-updated"));
    setSettingsOpen(false);
  }

  function resetProfileSettings() {
    localStorage.removeItem("profile-settings");
    setProfileName(account?.name || "Jordan Miller");
    setProfileRole("Production Team");
    setProfileInitials(account?.name
      ? account.name.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase()
      : "JM");
    window.dispatchEvent(new Event("profile-settings-updated"));
  }

  async function signOut() {
    setStatus("");
    try {
      await msalInstance.initialize();
      await msalInstance.logoutPopup({ account: account || undefined });
      setAccount(null);
      setOpen(false);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Microsoft sign-out failed.");
    }
  }

  if (variant === "sidebar") {
    if (!account) {
      return (
        <>
          <div className="profile-mini profile-signed-out">
            <div className="avatar">{profileInitials}</div>
            <div><strong>{profileName}</strong><span>{profileRole}</span></div>
            <Link className="profile-signout-icon" href="/profile" aria-label="Profile settings">
              <Settings size={15} />
            </Link>
          </div>
          <button className="sidebar-signin-button" type="button" onClick={signIn}>Sign in with Microsoft</button>
          {settingsOpen && (
            <ProfileSettingsModal
              name={profileName}
              role={profileRole}
              initials={profileInitials}
              onNameChange={setProfileName}
              onRoleChange={setProfileRole}
              onInitialsChange={setProfileInitials}
              onClose={() => setSettingsOpen(false)}
              onReset={resetProfileSettings}
              onSave={saveProfileSettings}
            />
          )}
        </>
      );
    }

    const name = profileName || account.name || account.username;
    const initials = profileInitials;

    return (
      <>
        <div className="profile-mini profile-signed-in">
          <div className="avatar">{initials}</div>
          <div><strong>{name}</strong><span>{profileRole}</span></div>
          <Link className="profile-signout-icon" href="/profile" aria-label="Profile settings">
            <Settings size={15} />
          </Link>
        </div>
        {settingsOpen && (
          <ProfileSettingsModal
            name={profileName}
            role={profileRole}
            initials={profileInitials}
            onNameChange={setProfileName}
            onRoleChange={setProfileRole}
            onInitialsChange={setProfileInitials}
            onClose={() => setSettingsOpen(false)}
            onReset={resetProfileSettings}
            onSave={saveProfileSettings}
          />
        )}
      </>
    );
  }

  return (
    <div className="profile-menu-wrap">
      <button
        className="icon-button profile-button"
        aria-label={account ? `Open profile for ${account.name || account.username}` : "Sign in with Microsoft"}
        aria-expanded={open}
        type="button"
        onClick={() => setOpen((current) => !current)}
      >
        {account ? <span className="profile-initials">{profileInitials}</span> : <UserRound size={19} />}
      </button>

      {open && (
        <div className="profile-dropdown">
          {account ? (
            <>
              <div className="profile-dropdown-account">
                <strong>{account.name || account.username}</strong>
                <span>{account.username}</span>
              </div>
              <Link className="profile-menu-action" href="/profile">
                <Settings size={16} /> Profile settings
              </Link>
              <button type="button" className="profile-menu-action" onClick={signOut}>
                <LogOut size={16} /> Sign out
              </button>
            </>
          ) : (
            <>
              <button type="button" className="profile-menu-action" onClick={signIn}>
                <UserRound size={16} /> Sign in with Microsoft
              </button>
              <Link className="profile-menu-action" href="/profile">
                <Settings size={16} /> Profile settings
              </Link>
            </>
          )}
          {status && <p className="profile-status">{status}</p>}
        </div>
      )}
      {settingsOpen && (
        <ProfileSettingsModal
          name={profileName}
          role={profileRole}
          initials={profileInitials}
          onNameChange={setProfileName}
          onRoleChange={setProfileRole}
          onInitialsChange={setProfileInitials}
          onClose={() => setSettingsOpen(false)}
          onReset={resetProfileSettings}
          onSave={saveProfileSettings}
        />
      )}
    </div>
  );
}
