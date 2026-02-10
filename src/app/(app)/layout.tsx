import "./app.css";
import Sidebar from "./Sidebar";
import PasswordGate from "./PasswordGate";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <PasswordGate>
      <div className="app-shell">
        <Sidebar />

        <div className="main">
          <header className="topbar">
            <div className="topbarTitle">FinTrack</div>
            <div className="topbarRight" />
          </header>

          <div className="content">{children}</div>
        </div>
      </div>
    </PasswordGate>
  );
}
