import Link from "next/link";
import { supabaseServer } from "@/lib/supabaseServer";

type BatchRow = {
  date: string;
  description: string;
  amount: number;
  category_name: string;
};

export default async function ImportPreviewPage({
  searchParams,
}: {
  searchParams?: Promise<{ batch?: string }>;
}) {
  const sp = (await searchParams) || {};
  const batchId = sp.batch;

  if (!batchId) {
    return (
      <div className="page">
        <h2 className="pageTitle">Import Preview</h2>
        <p className="muted">No batch found. Please upload Excel again.</p>
        <Link href="/import" className="primaryBtn" style={{ display: "inline-block", marginTop: 12 }}>
          Back to Import
        </Link>
      </div>
    );
  }

  const supabase = supabaseServer();

  const { data, error } = await supabase
    .from("import_batches")
    .select("id, kind, payload, rows, created_at")
    .eq("id", batchId)
    .single();

  if (error || !data) {
    return (
      <div className="page">
        <h2 className="pageTitle">Import Preview</h2>
        <p className="muted">No batch found. Please upload Excel again.</p>
        <Link href="/import" className="primaryBtn" style={{ display: "inline-block", marginTop: 12 }}>
          Back to Import
        </Link>
      </div>
    );
  }

  const rows = (data.rows || []) as BatchRow[];
  const count = rows.length;

  return (
    <div className="page">
      <h2 className="pageTitle">Import Preview</h2>
      <p className="muted">
        Kind: <b>{data.kind}</b> • Rows: <b>{count}</b>
      </p>

      <div className="card" style={{ marginTop: 12 }}>
        <h3 className="cardTitle">Preview (first 25 rows)</h3>

        {count === 0 ? (
          <p className="muted">No rows in this batch.</p>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table className="table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Description</th>
                  <th style={{ textAlign: "right" }}>Amount</th>
                  <th>Category</th>
                </tr>
              </thead>
              <tbody>
                {rows.slice(0, 25).map((r, idx) => (
                  <tr key={idx}>
                    <td>{r.date}</td>
                    <td>{r.description}</td>
                    <td style={{ textAlign: "right" }}>{Number(r.amount).toFixed(2)}</td>
                    <td>{r.category_name}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div style={{ marginTop: 12, display: "flex", gap: 10 }}>
          <Link href="/import" className="secondaryBtn">
            Back
          </Link>

          {/* Next step later: Commit button to save into transactions */}
          <button className="primaryBtn" disabled title="Next step: Commit import">
            Confirm &amp; Import (next)
          </button>
        </div>
      </div>
    </div>
  );
}
