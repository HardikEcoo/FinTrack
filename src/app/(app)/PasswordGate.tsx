"use client";

import { useEffect, useState } from "react";

const STORAGE_KEY = "fintrack_unlocked_v1";

export default function PasswordGate({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");

  useEffect(() => {
    const v = localStorage.getItem(STORAGE_KEY);
    if (v === "1") setUnlocked(true);
    setReady(true);
  }, []);

  function check() {
    const appPw = process.env.NEXT_PUBLIC_APP_PASSWORD || "";
    if (!appPw) {
      setErr("Password is not configured.");
      return;
    }
    if (pw === appPw) {
      localStorage.setItem(STORAGE_KEY, "1");
      setUnlocked(true);
      setErr("");
      setPw("");
    } else {
      setErr("Wrong password");
    }
  }

  function logout() {
    localStorage.removeItem(STORAGE_KEY);
    setUnlocked(false);
  }

  if (!ready) return null;

  if (!unlocked) {
    return (
      <div className="gateWrap">
        <div className="gateCard">
          <div className="gateLogo">FT</div>
          <h2 className="gateTitle">FinTrack</h2>
          <p className="muted">Enter password to unlock</p>

          <div className="gateRow">
            <input
              type="password"
              value={pw}
              onChange={(e) => setPw(e.target.value)}
              placeholder="Password"
              className="gateInput"
              onKeyDown={(e) => (e.key === "Enter" ? check() : null)}
            />
            <button className="primaryBtn" onClick={check}>
              Unlock
            </button>
          </div>

          {err && <div className="errorBox" style={{ marginTop: 10 }}>{err}</div>}

          <div className="muted" style={{ marginTop: 10, fontSize: 12 }}>
            Tip: set <b>NEXT_PUBLIC_APP_PASSWORD</b> in environment variables.
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="gateTop">
        <button className="cpActionBtn" onClick={logout}>
          Lock
        </button>
      </div>
      {children}
    </div>
  );
}
