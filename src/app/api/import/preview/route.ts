import { NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { supabaseServer } from "@/lib/supabaseServer";

function fail(req: Request, err: string) {
  return NextResponse.redirect(new URL(`/import?err=${encodeURIComponent(err)}`, req.url));
}

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) return fail(req, "no_file");

    const buf = Buffer.from(await file.arrayBuffer());
    const wb = XLSX.read(buf, { type: "buffer" });

    const sheetName = wb.SheetNames[0];
    const sheet = wb.Sheets[sheetName];
    const rawRows = XLSX.utils.sheet_to_json<Record<string, any>>(sheet, { defval: "" });

    if (!rawRows.length) return fail(req, "excel_empty");

    // Normalize expected columns from template:
    // date, description, amount, category_name
    const rows = rawRows.map((r) => ({
      date: String(r.date || r.Date || "").trim(),
      description: String(r.description || r.Description || "").trim(),
      amount: Number(r.amount || r.Amount || 0),
      category_name: String(r.category_name || r.Category || "").trim(),
    }));

    // quick validation: keep only valid rows
    const cleanRows = rows.filter(
      (r) => r.date && r.description && Number.isFinite(r.amount) && r.amount > 0 && r.category_name
    );

    if (!cleanRows.length) return fail(req, "no_valid_rows");

    const supabase = supabaseServer();

    const insertObj = {
      kind: "personal",
      payload: { count: cleanRows.length, originalCount: rows.length, fileName: file.name },
      rows: cleanRows, // IMPORTANT: goes into rows jsonb
    };

    const { data, error } = await supabase
      .from("import_batches")
      .insert(insertObj)
      .select("id")
      .single();

    if (error || !data?.id) {
      console.error("import_batches insert error:", error);
      return fail(req, error?.code ? `${error.code}` : "batch_save_failed");
    }

    return NextResponse.redirect(new URL(`/import/preview?batch=${data.id}`, req.url));
  } catch (e: any) {
    console.error("import preview crash:", e);
    return fail(req, "batch_save_failed");
  }
}
