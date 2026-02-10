"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const nav = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/transactions", label: "Transactions" },
  { href: "/import", label: "Import" },
  { href: "/reports", label: "Reports" },
];

const settingsNav = [
  { href: "/settings/categories", label: "Categories" },
  { href: "/settings/claim-persons", label: "Claim Persons" },
];

function NavItem({ href, label }: { href: string; label: string }) {
  const pathname = usePathname();
  const active = pathname === href || pathname.startsWith(href + "/");

  return (
    <Link href={href} className={`navItem ${active ? "navItemActive" : ""}`}>
      {label}
    </Link>
  );
}

export default function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="logo">FT</div>
        <div>
          <div className="brandTitle">FinTrack</div>
          <div className="brandSub">Expense Manager</div>
        </div>
      </div>

      <nav className="nav">
        <div className="navSectionTitle">Main</div>
        {nav.map((i) => (
          <NavItem key={i.href} href={i.href} label={i.label} />
        ))}

        <div className="navSectionTitle">Settings</div>
        {settingsNav.map((i) => (
          <NavItem key={i.href} href={i.href} label={i.label} />
        ))}
      </nav>

      <div className="sidebarFooter">
        <div className="smallMuted">Locked by password gate</div>
      </div>
    </aside>
  );
}
