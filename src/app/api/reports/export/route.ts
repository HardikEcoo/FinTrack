import { NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabaseServer";

function csvEscape(v: any) {
  const s = String(v ?? "");
  if (/[",\n]/.test(s)) return `"${s.replaceAll('"', '""')}"`;
  return s;
}

function addDays(dateStr: string, days: number) {
  const d = new Date(dateStr + "T00:00:00");
  d.setDate(d.getDate() + days);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const from = searchParams.get("from") || "";
  const to = searchParams.get("to") || "";

  if (!from || !to) {
    return NextResponse.json({ error: "Missing from/to" }, { status: 400 });
  }

  const endExclusive = addDays(to, 1);
  const supabase = supabaseServer();

  // fetch base txns
  const { data: txns, error: tErr } = await supabase
    .from("transactions")
    .select("id,type,date,description,amount,created_at")
    .gte("date", from)
    .lt("date", endExclusive)
    .order("date", { ascending: false })
    .order("created_at", { ascending: false });

  if (tErr) return NextResponse.json({ error: tErr.message }, { status: 500 });

  const rows = txns || [];
  const ids = rows.map((r: any) => r.id);

  // personal category
  const { data: pmeta } = ids.length
    ? await supabase
        .from("personal_expense_meta")
        .select("transaction_id, personal_categories(name)")
        .in("transaction_id", ids)
    : { data: [] as any[] };

  const pMap = new Map<string, string>();
  (pmeta || []).forEach((r: any) => pMap.set(r.transaction_id, r.personal_categories?.name || ""));

  // office claim person
  const { data: ometa } = ids.length
    ? await supabase
        .from("office_expense_meta")
        .select("transaction_id, claim_persons(person_name)")
        .in("transaction_id", ids)
    : { data: [] as any[] };

  const oMap = new Map<string, string>();
  (ometa || []).forEach((r: any) => oMap.set(r.transaction_id, r.claim_persons?.person_name || ""));

  // income source
  const { data: imeta } = ids.length
    ? await supabase.from("income_meta").select("transaction_id, source").in("transaction_id", ids)
    : { data: [] as any[] };

  const iMap = new Map<string, string>();
  (imeta || []).forEach((r: any) => iMap.set(r.transaction_id, r.source || ""));

  const header = [
    "id",
    "type",
    "date",
    "description",
    "amount",
    "personal_category",
    "office_claim_person",
    "income_source",
    "created_at",
  ];

  const lines = [header.join(",")];

  for (const r of rows as any[]) {
    const id = r.id;
    const line = [
      csvEscape(id),
      csvEscape(r.type),
      csvEscape(r.date),
      csvEscape(r.description),
      csvEscape(r.amount),
      csvEscape(r.type === "personal" ? pMap.get(id) || "" : ""),
      csvEscape(r.type === "office" ? oMap.get(id) || "" : ""),
      csvEscape(r.type === "income" ? iMap.get(id) || "" : ""),
      csvEscape(r.created_at),
    ];
    lines.push(line.join(","));
  }

  const csv = lines.join("\n");
  const filename = `fintrack_report_${from}_to_${to}.csv`;

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
