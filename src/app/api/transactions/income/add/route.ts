import { NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabaseServer";

export async function POST(req: Request) {
  const fd = await req.formData();

  const date = (fd.get("date") || "").toString();
  const description = (fd.get("description") || "").toString().trim();
  const amountStr = (fd.get("amount") || "").toString();
  const source = (fd.get("source") || "").toString().trim();

  const amount = Number(amountStr);

  if (!date || !description || !source || !Number.isFinite(amount) || amount <= 0) {
    return NextResponse.redirect(new URL("/transactions?tab=income&err=invalid_input", req.url));
  }

  const supabase = supabaseServer();

  const { data: txn, error: txnErr } = await supabase
    .from("transactions")
    .insert({
      type: "income",
      date,
      description,
      amount,
    })
    .select("id")
    .single();

  if (txnErr || !txn?.id) {
    return NextResponse.redirect(new URL("/transactions?tab=income&err=income_insert_failed", req.url));
  }

  const { error: metaErr } = await supabase.from("income_meta").insert({
    transaction_id: txn.id,
    source,
  });

  if (metaErr) {
    await supabase.from("transactions").delete().eq("id", txn.id);
    return NextResponse.redirect(new URL("/transactions?tab=income&err=income_meta_failed", req.url));
  }

  return NextResponse.redirect(new URL("/transactions?tab=income", req.url));
}
