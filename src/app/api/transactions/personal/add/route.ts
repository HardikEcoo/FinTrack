import { NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabaseServer";

export async function POST(req: Request) {
  const fd = await req.formData();

  const date = (fd.get("date") || "").toString();
  const description = (fd.get("description") || "").toString().trim();
  const amountStr = (fd.get("amount") || "").toString();
  const categoryId = (fd.get("category_id") || "").toString();

  const amount = Number(amountStr);

  if (!date || !description || !categoryId || !Number.isFinite(amount) || amount <= 0) {
    return NextResponse.redirect(new URL("/transactions?err=personal", req.url));
  }

  const supabase = supabaseServer();

  const { data: txn, error: txnErr } = await supabase
    .from("transactions")
    .insert({
      type: "personal",
      date,
      description,
      amount,
    })
    .select("id")
    .single();

  if (txnErr || !txn?.id) {
    return NextResponse.redirect(new URL("/transactions?err=personal_insert", req.url));
  }

  const { error: metaErr } = await supabase.from("personal_expense_meta").insert({
    transaction_id: txn.id,
    category_id: categoryId,
  });

  if (metaErr) {
    // rollback transaction if meta fails
    await supabase.from("transactions").delete().eq("id", txn.id);
    return NextResponse.redirect(new URL("/transactions?err=personal_meta", req.url));
  }

  return NextResponse.redirect(new URL("/transactions?tab=personal", req.url));
}
