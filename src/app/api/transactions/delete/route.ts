import { NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabaseServer";

export async function POST(req: Request) {
  const fd = await req.formData();
  const id = (fd.get("id") || "").toString();
  const tab = (fd.get("tab") || "personal").toString();

  if (!id) {
    return NextResponse.redirect(new URL(`/transactions?tab=${tab}&err=missing_id`, req.url));
  }

  const supabase = supabaseServer();

  // Try delete main transaction (meta may have FK cascade; if not, we manually delete)
  // Manual cleanup first (safe even if nothing exists)
  await supabase.from("personal_expense_meta").delete().eq("transaction_id", id);
  await supabase.from("office_expense_meta").delete().eq("transaction_id", id);
  await supabase.from("income_meta").delete().eq("transaction_id", id);

  const { error } = await supabase.from("transactions").delete().eq("id", id);

  if (error) {
    return NextResponse.redirect(new URL(`/transactions?tab=${tab}&err=delete_failed`, req.url));
  }

  return NextResponse.redirect(new URL(`/transactions?tab=${tab}`, req.url));
}
