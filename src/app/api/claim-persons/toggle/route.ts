import { NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabaseServer";

export async function POST(req: Request) {
  const fd = await req.formData();
  const id = String(fd.get("id"));
  const is_active = fd.get("is_active") === "true";

  const supabase = supabaseServer();

  await supabase
    .from("claim_persons")
    .update({ is_active })
    .eq("id", id);

  return NextResponse.redirect(
    new URL("/settings/claim-persons", req.url)
  );
}
