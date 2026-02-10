"use client";

import { usePathname } from "next/navigation";

function getTitle(pathname: string) {
  if (pathname.startsWith("/dashboard")) return "Dashboard";
  if (pathname.startsWith("/transactions")) return "Transactions";
  if (pathname.startsWith("/import")) return "Import Center";
  if (pathname.startsWith("/reports")) return "Reports";
  if (pathname.startsWith("/settings/categories")) return "Personal Categories";
  if (pathname.startsWith("/settings/claim-persons")) return "Claim Persons";
  return "FinTrack";
}

export default function Topbar() {
  const pathname = usePathname();
  const title = getTitle(pathname);

  return (
    <header className="topbar">
      <div className="topbarTitle">{title}</div>
      <div className="topbarRight">{/* later: + Add button */}</div>
    </header>
  );
}
