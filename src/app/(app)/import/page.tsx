"use client";

import { useSearchParams } from "next/navigation";

export default function ImportPage() {
  const sp = useSearchParams();
  const err = sp.get("err");

  return (
    <div className="page">
      <h2 className="pageTitle">Import Center</h2>
      <p className="muted">Download template → fill → upload to preview</p>

      {err && (
        <div className="errorBox" style={{ marginTop: 12 }}>
          Import failed: <b>{err}</b>
        </div>
      )}

      <div className="card" style={{ marginTop: 12 }}>
        <form action="/api/import/preview" method="post" encType="multipart/form-data">
          <div className="formRow">
            <label>Excel File</label>
            <input type="file" name="file" accept=".xlsx,.xls" required />
          </div>

          <button type="submit" className="primaryBtn">
            Upload &amp; Preview
          </button>
        </form>

        <div style={{ marginTop: 10 }}>
          <a className="link" href="/templates/fintrack_personal_template.xlsx" download>
            Download Template
          </a>
        </div>
      </div>
    </div>
  );
}
