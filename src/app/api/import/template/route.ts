import { NextResponse } from "next/server";
import * as XLSX from "xlsx";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const type = (searchParams.get("type") || "personal").toLowerCase();

  let headers: string[] = [];

  if (type === "personal") {
    headers = ["date(YYYY-MM-DD)", "description", "amount", "category_name"];
  } else if (type === "office") {
    headers = [
      "date(YYYY-MM-DD)",
      "description",
      "amount",
      "claim_status(pending/settled/not_claimable)",
      "claim_person_name",
      "claim_settled_on(YYYY-MM-DD optional)",
    ];
  } else if (type === "income") {
    headers = ["date(YYYY-MM-DD)", "description", "amount", "source(optional)", "mode(optional)"];
  } else {
    return NextResponse.json({ error: "Invalid type" }, { status: 400 });
  }

  const ws = XLSX.utils.aoa_to_sheet([headers]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Import");

  const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });

  return new NextResponse(buf, {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="fintrack_${type}_template.xlsx"`,
    },
  });
}
