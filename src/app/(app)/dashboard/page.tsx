import Link from "next/link";
import { supabaseServer } from "@/lib/supabaseServer";

type Txn = { type: "personal" | "office" | "income"; amount: number };
function money(v: number) {
  return Number(v || 0).toLocaleString("en-IN", { style: "currency", currency: "INR" });
}
function ymd(d: Date) {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export default async function DashboardPage() {
  const supabase = supabaseServer();

  // current month
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 1);

  const from = ymd(start);
  const toExcl = ymd(end);

  const { data: txns } = await supabase
    .from("transactions")
    .select("type, amount")
    .gte("date", from)
    .lt("date", toExcl);

  const rows = (txns || []) as Txn[];

  const income = rows.filter((r) => r.type === "income").reduce((a, b) => a + Number(b.amount), 0);
  const personal = rows.filter((r) => r.type === "personal").reduce((a, b) => a + Number(b.amount), 0);
  const office = rows.filter((r) => r.type === "office").reduce((a, b) => a + Number(b.amount), 0);

  const expense = personal + office;
  const net = income - expense;

  // Top categories (personal only)
  const { data: pmeta } = await supabase
    .from("personal_expense_meta")
    .select("transactions(amount,date), personal_categories(name)")
    .gte("transactions.date", from)
    .lt("transactions.date", toExcl);

  const catMap = new Map<string, number>();
  (pmeta || []).forEach((r: any) => {
    const name = r.personal_categories?.name || "Unknown";
    const amt = Number(r.transactions?.amount || 0);
    catMap.set(name, (catMap.get(name) || 0) + amt);
  });

  const topCats = Array.from(catMap.entries())
    .map(([name, total]) => ({ name, total }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 5);

  return (
    <div className="page">
      <h2 className="pageTitle">Dashboard</h2>
      <p className="muted">
        This month ({from} → {ymd(new Date(end.getTime() - 86400000))})
      </p>

      <div className="dashGrid">
        <div className="dashCard">
          <div className="muted">Income</div>
          <div className="dashValue">{money(income)}</div>
        </div>

        <div className="dashCard">
          <div className="muted">Expense</div>
          <div className="dashValue">{money(expense)}</div>
          <div className="dashSub">
            Personal: {money(personal)} • Office: {money(office)}
          </div>
        </div>

        <div className="dashCard">
          <div className="muted">Net</div>
          <div className="dashValue">{money(net)}</div>
        </div>
      </div>

      <div className="card" style={{ marginTop: 12 }}>
        <h3 className="cardTitle">Top Personal Categories</h3>

        {topCats.length === 0 ? (
          <div className="muted">No personal spend this month.</div>
        ) : (
          <table className="simpleTable">
            <thead>
              <tr>
                <th>Category</th>
                <th style={{ textAlign: "right" }}>Total</th>
              </tr>
            </thead>
            <tbody>
              {topCats.map((c) => (
                <tr key={c.name}>
                  <td>{c.name}</td>
                  <td style={{ textAlign: "right" }}>{money(c.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        <div style={{ marginTop: 10, display: "flex", gap: 10, flexWrap: "wrap" }}>
          <Link className="cpActionBtn" href="/transactions">
            View Transactions
          </Link>
          <Link className="cpActionBtn" href="/reports">
            View Reports
          </Link>
        </div>
      </div>
    </div>
  );
}
