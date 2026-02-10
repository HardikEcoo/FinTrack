import Link from "next/link";
import { supabaseServer } from "@/lib/supabaseServer";

type SumRow = { type: "personal" | "office" | "income"; amount: number };
type CatRow = { category: string; total: number };
type ClaimRow = { person: string; total: number };

function money(v: number) {
  return Number(v || 0).toLocaleString("en-IN", { style: "currency", currency: "INR" });
}

function ymd(d: Date) {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function addDays(dateStr: string, days: number) {
  const d = new Date(dateStr + "T00:00:00");
  d.setDate(d.getDate() + days);
  return ymd(d);
}

export default async function ReportsPage({
  searchParams,
}: {
  searchParams?: Promise<{ from?: string; to?: string }>;
}) {
  const sp = (await searchParams) || {};

  // default: current month
  const now = new Date();
  const defaultFrom = ymd(new Date(now.getFullYear(), now.getMonth(), 1));
  const defaultTo = ymd(new Date(now.getFullYear(), now.getMonth() + 1, 0)); // last day

  const from = sp.from || defaultFrom;
  const to = sp.to || defaultTo;

  // for queries with lt, we use exclusive end = to + 1 day
  const endExclusive = addDays(to, 1);

  const supabase = supabaseServer();

  // 1) Monthly/Range totals
  const { data: txns } = await supabase
    .from("transactions")
    .select("type, amount")
    .gte("date", from)
    .lt("date", endExclusive);

  const sums = (txns || []) as SumRow[];
  const income = sums.filter((x) => x.type === "income").reduce((a, b) => a + Number(b.amount), 0);
  const personal = sums.filter((x) => x.type === "personal").reduce((a, b) => a + Number(b.amount), 0);
  const office = sums.filter((x) => x.type === "office").reduce((a, b) => a + Number(b.amount), 0);

  const expense = personal + office;
  const net = income - expense;

  // 2) Category-wise totals (personal)
  const { data: pmeta } = await supabase
    .from("personal_expense_meta")
    .select("transactions(amount,date), personal_categories(name)")
    .gte("transactions.date", from)
    .lt("transactions.date", endExclusive);

  const catMap = new Map<string, number>();
  (pmeta || []).forEach((r: any) => {
    const name = r.personal_categories?.name || "Unknown";
    const amt = Number(r.transactions?.amount || 0);
    catMap.set(name, (catMap.get(name) || 0) + amt);
  });

  const catRows: CatRow[] = Array.from(catMap.entries())
    .map(([category, total]) => ({ category, total }))
    .sort((a, b) => b.total - a.total);

  // 3) Claim person-wise totals (office)
  const { data: ometa } = await supabase
    .from("office_expense_meta")
    .select("transactions(amount,date), claim_persons(person_name)")
    .gte("transactions.date", from)
    .lt("transactions.date", endExclusive);

  const claimMap = new Map<string, number>();
  (ometa || []).forEach((r: any) => {
    const person = r.claim_persons?.person_name || "Unknown";
    const amt = Number(r.transactions?.amount || 0);
    claimMap.set(person, (claimMap.get(person) || 0) + amt);
  });

  const claimRows: ClaimRow[] = Array.from(claimMap.entries())
    .map(([person, total]) => ({ person, total }))
    .sort((a, b) => b.total - a.total);

  const exportHref = `/api/reports/export?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`;

  return (
    <div className="page">
      <h2 className="pageTitle">Reports</h2>
      <p className="muted">Pick a date range and export CSV.</p>

      {/* Filters */}
      <div className="card" style={{ marginTop: 12 }}>
        <h3 className="cardTitle">Date Range</h3>

        <form className="reportFilters" method="get" action="/reports">
          <div className="formRow">
            <label>From</label>
            <input type="date" name="from" defaultValue={from} required />
          </div>

          <div className="formRow">
            <label>To</label>
            <input type="date" name="to" defaultValue={to} required />
          </div>

          <button type="submit" className="primaryBtn">
            Apply
          </button>

          <a className="cpActionBtn" href={exportHref}>
            Export CSV
          </a>
        </form>

        <div className="muted" style={{ marginTop: 8 }}>
          Showing: <b>{from}</b> to <b>{to}</b>
        </div>
      </div>

      {/* Summary */}
      <div className="card" style={{ marginTop: 12 }}>
        <h3 className="cardTitle">Summary</h3>

        <div className="reportGrid">
          <div className="reportTile">
            <div className="muted">Income</div>
            <div className="reportValue">{money(income)}</div>
          </div>

          <div className="reportTile">
            <div className="muted">Expense (Personal + Office)</div>
            <div className="reportValue">{money(expense)}</div>
          </div>

          <div className="reportTile">
            <div className="muted">Net</div>
            <div className="reportValue">{money(net)}</div>
          </div>
        </div>
      </div>

      {/* Category wise */}
      <div className="card" style={{ marginTop: 12 }}>
        <h3 className="cardTitle">Personal Spend by Category</h3>

        {catRows.length === 0 ? (
          <div className="muted">No personal transactions in this range.</div>
        ) : (
          <table className="simpleTable">
            <thead>
              <tr>
                <th>Category</th>
                <th style={{ textAlign: "right" }}>Total</th>
              </tr>
            </thead>
            <tbody>
              {catRows.map((r) => (
                <tr key={r.category}>
                  <td>{r.category}</td>
                  <td style={{ textAlign: "right" }}>{money(r.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Claim person wise */}
      <div className="card" style={{ marginTop: 12 }}>
        <h3 className="cardTitle">Office Spend by Claim Person</h3>

        {claimRows.length === 0 ? (
          <div className="muted">No office transactions in this range.</div>
        ) : (
          <table className="simpleTable">
            <thead>
              <tr>
                <th>Claim Person</th>
                <th style={{ textAlign: "right" }}>Total</th>
              </tr>
            </thead>
            <tbody>
              {claimRows.map((r) => (
                <tr key={r.person}>
                  <td>{r.person}</td>
                  <td style={{ textAlign: "right" }}>{money(r.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div style={{ marginTop: 14 }}>
        <Link className="muted" href="/transactions">
          ← Back to Transactions
        </Link>
      </div>
    </div>
  );
}
