import { NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabaseServer";

export async function POST(req: Request) {
  const fd = await req.formData();
  const name = String(fd.get("person_name") || "").trim();

  if (!name) {
    return NextResponse.redirect(
      new URL("/settings/claim-persons", req.url)
    );
  }

  const supabase = supabaseServer();

  await supabase.from("claim_persons").insert({
    person_name: name,
    is_active: true,
  });

  return NextResponse.redirect(
    new URL("/settings/claim-persons", req.url)
  );
}
