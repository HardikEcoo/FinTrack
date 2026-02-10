import { NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabaseServer";

export async function POST(req: Request) {
  const fd = await req.formData();

  const date = (fd.get("date") || "").toString();
  const description = (fd.get("description") || "").toString().trim();
  const amountStr = (fd.get("amount") || "").toString();

  const claimStatus = (fd.get("claim_status") || "pending").toString(); // pending|settled|not_claimable
  const claimPersonId = (fd.get("claim_person_id") || "").toString();
  const settledOn = (fd.get("claim_settled_on") || "").toString();

  const amount = Number(amountStr);

  if (!date || !description || !Number.isFinite(amount) || amount <= 0) {
    return NextResponse.redirect(new URL("/transactions?tab=office", req.url));
  }

  const needsPerson = claimStatus === "pending" || claimStatus === "settled";
  if (needsPerson && !claimPersonId) {
    return NextResponse.redirect(new URL("/transactions?tab=office", req.url));
  }

  if (claimStatus === "settled" && !settledOn) {
    return NextResponse.redirect(new URL("/transactions?tab=office", req.url));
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
    return NextResponse.redirect(new URL("/transactions?tab=office", req.url));
  }

  const { error: metaErr } = await supabase.from("office_expense_meta").insert({
    transaction_id: txn.id,
    claim_status: claimStatus,
    claim_person_id: needsPerson ? claimPersonId : null,
    claim_settled_on: claimStatus === "settled" ? settledOn : null,
  });

  if (metaErr) {
    await supabase.from("transactions").delete().eq("id", txn.id);
    return NextResponse.redirect(new URL("/transactions?tab=office", req.url));
  }

  return NextResponse.redirect(new URL("/transactions?tab=office", req.url));
}
