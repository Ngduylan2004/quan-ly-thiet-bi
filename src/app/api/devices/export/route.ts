import { NextRequest, NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { getDb, rowsAs } from "@/lib/db";
import type { Device } from "@/types";

export async function GET(request: NextRequest) {
  try {
    const db = await getDb();
    const { searchParams } = request.nextUrl;
    const q = (searchParams.get("q") || "").trim();
    const category = (searchParams.get("category") || "").trim();
    const status = (searchParams.get("status") || "").trim();
    const projectId = (searchParams.get("project_id") || "").trim();

    const conditions: string[] = [];
    const args: (string | number)[] = [];

    if (q) {
      conditions.push(
        "(d.code LIKE ? OR d.name LIKE ? OR d.brand_model LIKE ? OR d.serial_number LIKE ? OR d.notes LIKE ? OR p.name LIKE ?)"
      );
      const pattern = `%${q}%`;
      args.push(pattern, pattern, pattern, pattern, pattern, pattern);
    }
    if (category) {
      conditions.push("d.category = ?");
      args.push(category);
    }
    if (status) {
      conditions.push("d.status = ?");
      args.push(status);
    }
    if (projectId && !Number.isNaN(Number(projectId))) {
      conditions.push("d.project_id = ?");
      args.push(Number(projectId));
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    const rs = await db.execute({
      sql: `SELECT d.*, p.name as project_name
            FROM devices d
            JOIN projects p ON p.id = d.project_id
            ${whereClause}
            ORDER BY d.code COLLATE NOCASE ASC`,
      args,
    });
    const devices = rowsAs<Device>(rs);

    const rows = devices.map((d) => ({
      "Mã thiết bị": d.code,
      "Tên thiết bị": d.name,
      Loại: d.category,
      "Hãng / Model": d.brand_model || "",
      "Số serial": d.serial_number || "",
      "Ngày mua": d.purchase_date || "",
      "Tình trạng": d.status,
      "Vị trí hiện tại": d.project_name || "",
      "Ghi chú": d.notes || "",
    }));

    const ws = XLSX.utils.json_to_sheet(rows);
    ws["!cols"] = [
      { wch: 14 },
      { wch: 28 },
      { wch: 16 },
      { wch: 24 },
      { wch: 18 },
      { wch: 14 },
      { wch: 14 },
      { wch: 30 },
      { wch: 32 },
    ];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Danh sách thiết bị");

    const buffer = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });
    const today = new Date().toISOString().slice(0, 10);

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="danh-sach-thiet-bi-${today}.xlsx"`,
      },
    });
  } catch (err) {
    console.error("GET /api/devices/export error:", err);
    return NextResponse.json(
      { error: "Không thể xuất file Excel." },
      { status: 500 }
    );
  }
}
