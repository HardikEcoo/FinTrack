import { supabaseServer } from "@/lib/supabaseServer";

type TxnRow = {
  id: string;
  type: "personal" | "office" | "income";
  date: string;
  description: string;
  amount: string | number;
  created_at: string;
};

function money(v: any) {
  const n = Number(v);
  if (!Number.isFinite(n)) return String(v);
  return n.toLocaleString("en-IN", { style: "currency", currency: "INR" });
}

export default async function TransactionsPage({
  searchParams,
}: {
  searchParams?: { tab?: string; err?: string };
}) {
  const tab = searchParams?.tab || "personal";
  const err = searchParams?.err;

  const supabase = supabaseServer();

  // dropdown data
  const [{ data: categories }, { data: persons }] = await Promise.all([
    supabase
      .from("personal_categories")
      .select("id,name,is_active")
      .eq("is_active", true)
      .order("name", { ascending: true }),
    supabase
      .from("claim_persons")
      .select("id,person_name,is_active")
      .eq("is_active", true)
      .order("person_name", { ascending: true }),
  ]);

  // recent transactions
  const { data: txns } = await supabase
    .from("transactions")
    .select("*")
    .order("date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(50);

  const all = (txns || []) as TxnRow[];

  // fetch meta in batches
  const personalIds = all.filter((t) => t.type === "personal").map((t) => t.id);
  const officeIds = all.filter((t) => t.type === "office").map((t) => t.id);
  const incomeIds = all.filter((t) => t.type === "income").map((t) => t.id);

  const [pMetaRes, oMetaRes, iMetaRes] = await Promise.all([
    personalIds.length
      ? supabase
          .from("personal_expense_meta")
          .select("transaction_id, personal_categories(name)")
          .in("transaction_id", personalIds)
      : Promise.resolve({ data: [] as any[] }),
    officeIds.length
      ? supabase
          .from("office_expense_meta")
          .select("transaction_id, claim_status, claim_settled_on, claim_persons(person_name)")
          .in("transaction_id", officeIds)
      : Promise.resolve({ data: [] as any[] }),
    incomeIds.length
      ? supabase
          .from("income_meta")
          .select("transaction_id, source, mode")
          .in("transaction_id", incomeIds)
      : Promise.resolve({ data: [] as any[] }),
  ]);

  const pMeta = new Map<string, { categoryName?: string }>();
  (pMetaRes.data || []).forEach((r: any) =>
    pMeta.set(r.transaction_id, { categoryName: r.personal_categories?.name })
  );

  const oMeta = new Map<
    string,
    { claim_status?: string; person?: string; settled_on?: string | null }
  >();
  (oMetaRes.data || []).forEach((r: any) =>
    oMeta.set(r.transaction_id, {
      claim_status: r.claim_status,
      person: r.claim_persons?.person_name,
      settled_on: r.claim_settled_on ?? null,
    })
  );

  const iMeta = new Map<string, { source?: string; mode?: string }>();
  (iMetaRes.data || []).forEach((r: any) =>
    iMeta.set(r.transaction_id, { source: r.source, mode: r.mode })
  );

  return (
    <main className="max-w-5xl">
      {err && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          Something went wrong: <b>{err}</b> (check inputs)
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-2 mb-6">
        {["personal", "office", "income"].map((t) => {
          const active = tab === t;
          return (
            <a
              key={t}
              href={`/transactions?tab=${t}`}
              className={`rounded-xl px-4 py-2 text-sm font-semibold border ${
                active ? "bg-black text-white border-black" : "bg-white"
              }`}
            >
              {t === "personal" ? "Personal" : t === "office" ? "Office" : "Income"}
            </a>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Add Form */}
        <section className="rounded-2xl border bg-white p-5 shadow-sm">
          <h2 className="text-lg font-bold">Add {tab === "personal" ? "Personal Expense" : tab === "office" ? "Office Expense" : "Income"}</h2>
          <p className="text-sm text-gray-600 mt-1">
            Quick entry — saves directly to cloud database.
          </p>

          {tab === "personal" && (
            <form action="/api/transactions/personal/add" method="post" className="mt-5 grid gap-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-gray-600">Date</label>
                  <input name="date" type="date" required className="mt-1 w-full rounded-xl border px-3 py-2" />
                </div>
                <div>
                  <label className="text-xs text-gray-600">Amount</label>
                  <input name="amount" type="number" step="0.01" required className="mt-1 w-full rounded-xl border px-3 py-2" />
                </div>
              </div>

              <div>
                <label className="text-xs text-gray-600">Description</label>
                <input name="description" required placeholder="e.g., Lunch, groceries" className="mt-1 w-full rounded-xl border px-3 py-2" />
              </div>

              <div>
                <label className="text-xs text-gray-600">Category</label>
                <select name="category_id" required className="mt-1 w-full rounded-xl border px-3 py-2 bg-white">
                  <option value="">Select category</option>
                  {(categories || []).map((c: any) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <div className="text-xs text-gray-500 mt-1">
                  Categories are only for personal expenses.
                </div>
              </div>

              <button className="rounded-xl bg-black text-white font-semibold py-2">Save Personal</button>
            </form>
          )}

          {tab === "office" && (
            <form action="/api/transactions/office/add" method="post" className="mt-5 grid gap-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-gray-600">Date</label>
                  <input name="date" type="date" required className="mt-1 w-full rounded-xl border px-3 py-2" />
                </div>
                <div>
                  <label className="text-xs text-gray-600">Amount</label>
                  <input name="amount" type="number" step="0.01" required className="mt-1 w-full rounded-xl border px-3 py-2" />
                </div>
              </div>

              <div>
                <label className="text-xs text-gray-600">Description</label>
                <input name="description" required placeholder="e.g., Petrol, office supplies" className="mt-1 w-full rounded-xl border px-3 py-2" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-gray-600">Claim Status</label>
                  <select name="claim_status" defaultValue="pending" className="mt-1 w-full rounded-xl border px-3 py-2 bg-white">
                    <option value="pending">Pending</option>
                    <option value="settled">Settled</option>
                    <option value="not_claimable">Not Claimable</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs text-gray-600">Claim Person</label>
                  <select name="claim_person_id" className="mt-1 w-full rounded-xl border px-3 py-2 bg-white">
                    <option value="">Select person (required for Pending/Settled)</option>
                    {(persons || []).map((p: any) => (
                      <option key={p.id} value={p.id}>
                        {p.person_name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs text-gray-600">Settled On (only if Settled)</label>
                <input name="claim_settled_on" type="date" className="mt-1 w-full rounded-xl border px-3 py-2" />
              </div>

              <button className="rounded-xl bg-black text-white font-semibold py-2">Save Office</button>
            </form>
          )}

          {tab === "income" && (
            <form action="/api/transactions/income/add" method="post" className="mt-5 grid gap-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-gray-600">Date</label>
                  <input name="date" type="date" required className="mt-1 w-full rounded-xl border px-3 py-2" />
                </div>
                <div>
                  <label className="text-xs text-gray-600">Amount</label>
                  <input name="amount" type="number" step="0.01" required className="mt-1 w-full rounded-xl border px-3 py-2" />
                </div>
              </div>

              <div>
                <label className="text-xs text-gray-600">Description</label>
                <input name="description" required placeholder="e.g., Client payment" className="mt-1 w-full rounded-xl border px-3 py-2" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-gray-600">Source (optional)</label>
                  <input name="source" placeholder="e.g., Freelance" className="mt-1 w-full rounded-xl border px-3 py-2" />
                </div>
                <div>
                  <label className="text-xs text-gray-600">Mode (optional)</label>
                  <input name="mode" placeholder="e.g., Bank, Cash" className="mt-1 w-full rounded-xl border px-3 py-2" />
                </div>
              </div>

              <button className="rounded-xl bg-black text-white font-semibold py-2">Save Income</button>
            </form>
          )}
        </section>

        {/* Recent List */}
        <section className="rounded-2xl border bg-white p-5 shadow-sm">
          <h2 className="text-lg font-bold">Recent Transactions</h2>
          <p className="text-sm text-gray-600 mt-1">Last 50 entries</p>

          <div className="mt-4 space-y-2">
            {all.length === 0 && <div className="text-gray-500">No transactions yet</div>}

            {all.map((t) => {
              const p = pMeta.get(t.id);
              const o = oMeta.get(t.id);
              const i = iMeta.get(t.id);

              const badge =
                t.type === "personal"
                  ? p?.categoryName || "Personal"
                  : t.type === "office"
                  ? `${o?.claim_status || "office"}${o?.person ? ` • ${o.person}` : ""}`
                  : `${i?.source || "Income"}${i?.mode ? ` • ${i.mode}` : ""}`;

              return (
                <div key={t.id} className="rounded-xl border px-4 py-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="font-semibold">{t.description}</div>
                      <div className="text-xs text-gray-500 mt-1">
                        {t.date} • <span className="capitalize">{t.type}</span> • {badge}
                      </div>
                    </div>
                    <div className="font-bold">{money(t.amount)}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </main>
  );
}
