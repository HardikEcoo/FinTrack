import { NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabaseServer";

export async function POST(req: Request) {
  const fd = await req.formData();

  const date = (fd.get("date") || "").toString();
  const description = (fd.get("description") || "").toString().trim();
  const amountStr = (fd.get("amount") || "").toString();
  const personId = (fd.get("person_id") || "").toString();

  const amount = Number(amountStr);

  if (!date || !description || !personId || !Number.isFinite(amount) || amount <= 0) {
    return NextResponse.redirect(new URL("/transactions?tab=office&err=invalid_input", req.url));
  }

  const supabase = supabaseServer();

  const { data: txn, error: txnErr } = await supabase
    .from("transactions")
    .insert({
      type: "office",
      date,
      description,
      amount,
    })
    .select("id")
    .single();

  if (txnErr || !txn?.id) {
    return NextResponse.redirect(new URL("/transactions?tab=office&err=office_insert_failed", req.url));
  }

  const { error: metaErr } = await supabase.from("office_expense_meta").insert({
    transaction_id: txn.id,
    person_id: personId,
  });

  if (metaErr) {
    await supabase.from("transactions").delete().eq("id", txn.id);
    return NextResponse.redirect(new URL("/transactions?tab=office&err=office_meta_failed", req.url));
  }

  return NextResponse.redirect(new URL("/transactions?tab=office", req.url));
}
