import { supabaseServer } from "@/lib/supabaseServer";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  const formData = await req.formData();
  const name = formData.get("name")?.toString().trim();

  if (!name) {
    return NextResponse.redirect("/settings/categories");
  }

  const supabase = supabaseServer();

  await supabase.from("personal_categories").insert({
    name,
  });

  return NextResponse.redirect("/settings/categories");
}
