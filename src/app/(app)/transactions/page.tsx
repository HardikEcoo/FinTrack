import Link from "next/link";
import { supabaseServer } from "@/lib/supabaseServer";

type Txn = {
  id: string;
  type: "personal" | "office" | "income";
  date: string;
  description: string;
  amount: number;
  created_at: string;
};

type Category = { id: string; name: string };
type Person = { id: string; person_name: string };

function money(v: number) {
  return Number(v).toLocaleString("en-IN", { style: "currency", currency: "INR" });
}

export default async function TransactionsPage({
  searchParams,
}: {
  searchParams: Promise<{
    tab?: string;
    err?: string;
    q?: string;
    type?: string;
    from?: string;
    to?: string;
  }>;
}) {
  const sp = (await searchParams) || {};
  const tab = sp.tab || "personal";
  const err = sp.err;

  const q = (sp.q || "").trim();
  const typeFilter = (sp.type || "all").toLowerCase(); // all/personal/office/income
  const from = sp.from || "";
  const to = sp.to || "";

  const supabase = supabaseServer();

  // Load dropdown dependencies
  // Build query for transactions list
let txq = supabase
  .from("transactions")
  .select("*")
  .order("date", { ascending: false })
  .order("created_at", { ascending: false })
  .limit(200);

if (typeFilter !== "all") txq = txq.eq("type", typeFilter);
if (q) txq = txq.ilike("description", `%${q}%`);
if (from) txq = txq.gte("date", from);
if (to) txq = txq.lte("date", to);

// Load dropdown dependencies + transactions together
const [{ data: categories }, { data: persons }, { data: txns }] = await Promise.all([
  supabase
    .from("personal_categories")
    .select("id,name")
    .eq("is_active", true)
    .order("name", { ascending: true }),

  supabase
    .from("claim_persons")
    .select("id,person_name")
    .eq("is_active", true)
    .order("person_name", { ascending: true }),

  txq,
]);

const cats = (categories || []) as Category[];
const ppl = (persons || []) as Person[];
const rows = (txns || []) as Txn[];


  // --- Personal meta map: txn_id -> category name
  const personalIds = rows.filter((r) => r.type === "personal").map((r) => r.id);
  const { data: pmeta } = personalIds.length
    ? await supabase
        .from("personal_expense_meta")
        .select("transaction_id, personal_categories(name)")
        .in("transaction_id", personalIds)
    : { data: [] as any[] };

  const pMap = new Map<string, string>();
  (pmeta || []).forEach((r: any) => pMap.set(r.transaction_id, r.personal_categories?.name || ""));

  // --- Office meta map: txn_id -> claim person
  const officeIds = rows.filter((r) => r.type === "office").map((r) => r.id);
  const { data: ometa } = officeIds.length
    ? await supabase
        .from("office_expense_meta")
        .select("transaction_id, claim_persons(person_name)")
        .in("transaction_id", officeIds)
    : { data: [] as any[] };

  const oMap = new Map<string, string>();
  (ometa || []).forEach((r: any) => oMap.set(r.transaction_id, r.claim_persons?.person_name || ""));

  // --- Income meta map: txn_id -> source
  const incomeIds = rows.filter((r) => r.type === "income").map((r) => r.id);
  const { data: imeta } = incomeIds.length
    ? await supabase.from("income_meta").select("transaction_id, source").in("transaction_id", incomeIds)
    : { data: [] as any[] };

  const iMap = new Map<string, string>();
  (imeta || []).forEach((r: any) => iMap.set(r.transaction_id, r.source || ""));

  function metaLabel(t: Txn) {
    if (t.type === "personal") return pMap.get(t.id) || "";
    if (t.type === "office") return oMap.get(t.id) || "";
    return iMap.get(t.id) || "";
  }

  return (
    <div className="txPage">
      {err && (
        <div className="errorBox">
          Action failed: <b>{err}</b>
        </div>
      )}

      {/* Tabs (forms) */}
      <div className="txTabs">
        <Link href="/transactions?tab=personal" className={tab === "personal" ? "tabActive" : "tab"}>
          Personal
        </Link>
        <Link href="/transactions?tab=office" className={tab === "office" ? "tabActive" : "tab"}>
          Office
        </Link>
        <Link href="/transactions?tab=income" className={tab === "income" ? "tabActive" : "tab"}>
          Income
        </Link>
      </div>

      <div className="txGrid">
        {/* Left: Forms */}
        <section className="card">
          {tab === "personal" && <PersonalExpenseForm categories={cats} />}
          {tab === "office" && <OfficeExpenseForm persons={ppl} />}
          {tab === "income" && <IncomeForm />}
        </section>

        {/* Right: Filters + List */}
        <section className="card">
          <h3 className="cardTitle">Transactions</h3>
          <p className="muted">Search, filter and delete</p>

          {/* Filters */}
          <form className="txFilters" method="get" action="/transactions">
            <input type="hidden" name="tab" value={tab} />

            <div className="formRow">
              <label>Search</label>
              <input name="q" defaultValue={q} placeholder="Eg. lunch, petrol, client" />
            </div>

            <div className="formRow">
              <label>Type</label>
              <select name="type" defaultValue={typeFilter}>
                <option value="all">All</option>
                <option value="personal">Personal</option>
                <option value="office">Office</option>
                <option value="income">Income</option>
              </select>
            </div>

            <div className="formRow">
              <label>From</label>
              <input type="date" name="from" defaultValue={from} />
            </div>

            <div className="formRow">
              <label>To</label>
              <input type="date" name="to" defaultValue={to} />
            </div>

            <button className="primaryBtn" type="submit">
              Apply
            </button>

            <Link className="cpActionBtn" href={`/transactions?tab=${tab}`}>
              Reset
            </Link>
          </form>

          {/* List */}
          <div className="txList" style={{ marginTop: 12 }}>
            {rows.length === 0 && <div className="muted">No matching transactions</div>}

            {rows.map((t) => {
              const meta = metaLabel(t);

              return (
                <div key={t.id} className="txRow">
                  <div>
                    <div className="txDesc">{t.description}</div>
                    <div className="txMeta">
                      {t.date} • <span className="cap">{t.type}</span>
                      {meta ? ` • ${meta}` : ""}
                    </div>
                  </div>

                  <div className="txRight">
                    <div className="txAmt">{money(Number(t.amount))}</div>

                    <form action="/api/transactions/delete" method="post">
  <input type="hidden" name="id" value={t.id} />
  <input type="hidden" name="tab" value={tab} />
  <button className="dangerBtn" type="submit">
    Delete
  </button>
</form>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}

function PersonalExpenseForm({ categories }: { categories: { id: string; name: string }[] }) {
  return (
    <form action="/api/transactions/personal/add" method="post">
      <h3 className="cardTitle">Add Personal Expense</h3>
      <p className="muted">Quick entry → saved to cloud</p>

      <div className="formRow">
        <label>Date</label>
        <input type="date" name="date" required />
      </div>

      <div className="formRow">
        <label>Description</label>
        <input type="text" name="description" placeholder="Eg. Lunch, Auto fare" required />
      </div>

      <div className="formRow">
        <label>Amount (₹)</label>
        <input type="number" name="amount" step="0.01" required />
      </div>

      <div className="formRow">
        <label>Category</label>
        <select name="category_id" required>
          <option value="">Select category</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <button type="submit" className="primaryBtn">
        Save Expense
      </button>
    </form>
  );
}

function OfficeExpenseForm({ persons }: { persons: { id: string; person_name: string }[] }) {
  return (
    <form action="/api/transactions/office/add" method="post">
      <h3 className="cardTitle">Add Office Expense</h3>
      <p className="muted">Used for claim tracking</p>

      <div className="formRow">
        <label>Date</label>
        <input type="date" name="date" required />
      </div>

      <div className="formRow">
        <label>Description</label>
        <input type="text" name="description" placeholder="Eg. Travel, meeting" required />
      </div>

      <div className="formRow">
        <label>Amount (₹)</label>
        <input type="number" name="amount" step="0.01" required />
      </div>

      <div className="formRow">
        <label>Claim Person</label>
        <select name="person_id" required>
          <option value="">Select person</option>
          {persons.map((p) => (
            <option key={p.id} value={p.id}>
              {p.person_name}
            </option>
          ))}
        </select>
      </div>

      <button type="submit" className="primaryBtn">
        Save Expense
      </button>
    </form>
  );
}

function IncomeForm() {
  return (
    <form action="/api/transactions/income/add" method="post">
      <h3 className="cardTitle">Add Income</h3>
      <p className="muted">Quick entry → saved to cloud</p>

      <div className="formRow">
        <label>Date</label>
        <input type="date" name="date" required />
      </div>

      <div className="formRow">
        <label>Description</label>
        <input type="text" name="description" placeholder="Eg. Client payment" required />
      </div>

      <div className="formRow">
        <label>Amount (₹)</label>
        <input type="number" name="amount" step="0.01" required />
      </div>

      <div className="formRow">
        <label>Source</label>
        <input type="text" name="source" placeholder="Eg. Salary, Client" required />
      </div>

      <button type="submit" className="primaryBtn">
        Save Income
      </button>
    </form>
  );
}
