import { NextRequest, NextResponse } from "next/server";
import { firstRowAs, getDb, rowsAs } from "@/lib/db";
import { DEVICE_STATUSES, type Device, type DeviceStatus } from "@/types";

const SORTABLE_COLUMNS: Record<string, string> = {
  code: "d.code",
  name: "d.name",
  category: "d.category",
  brand_model: "d.brand_model",
  purchase_date: "d.purchase_date",
  status: "d.status",
  project_name: "p.name",
  created_at: "d.created_at",
};

export async function GET(request: NextRequest) {
  try {
    const db = await getDb();
    const { searchParams } = request.nextUrl;
    const q = (searchParams.get("q") || "").trim();
    const category = (searchParams.get("category") || "").trim();
    const status = (searchParams.get("status") || "").trim();
    const projectId = (searchParams.get("project_id") || "").trim();
    const sortBy = searchParams.get("sort_by") || "code";
    const sortDir =
      searchParams.get("sort_dir")?.toLowerCase() === "desc" ? "DESC" : "ASC";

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

    if (projectId) {
      const parsedId = Number(projectId);
      if (!Number.isNaN(parsedId)) {
        conditions.push("d.project_id = ?");
        args.push(parsedId);
      }
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
    const orderColumn = SORTABLE_COLUMNS[sortBy] || "d.code";

    const [devRs, catRs] = await Promise.all([
      db.execute({
        sql: `SELECT
                d.*,
                p.name as project_name,
                p.is_warehouse as is_warehouse
              FROM devices d
              JOIN projects p ON p.id = d.project_id
              ${whereClause}
              ORDER BY ${orderColumn} COLLATE NOCASE ${sortDir}, d.id ASC`,
        args,
      }),
      db.execute("SELECT DISTINCT category FROM devices ORDER BY category ASC"),
    ]);

    const devices = rowsAs<Device>(devRs).map((d) => ({
      ...d,
      id: Number(d.id),
      project_id: Number(d.project_id),
      is_warehouse: Number(d.is_warehouse ?? 0),
    }));

    const categories = rowsAs<{ category: string }>(catRs).map(
      (r) => r.category
    );

    return NextResponse.json({ data: devices, categories });
  } catch (err) {
    console.error("GET /api/devices error:", err);
    return NextResponse.json(
      { error: "Không thể tải danh sách thiết bị." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const db = await getDb();
    const body = await request.json();

    const code = String(body?.code ?? "").trim();
    const name = String(body?.name ?? "").trim();
    const category = String(body?.category ?? "").trim();
    const brand_model = String(body?.brand_model ?? "").trim();
    const serial_number = String(body?.serial_number ?? "").trim();
    const purchase_date = String(body?.purchase_date ?? "").trim();
    const status = String(body?.status ?? "Tốt").trim() as DeviceStatus;
    const project_id = Number(body?.project_id);
    const notes = String(body?.notes ?? "").trim();

    if (!code) {
      return NextResponse.json(
        { error: "Vui lòng nhập mã thiết bị." },
        { status: 400 }
      );
    }
    if (!name) {
      return NextResponse.json(
        { error: "Vui lòng nhập tên thiết bị." },
        { status: 400 }
      );
    }
    if (!category) {
      return NextResponse.json(
        { error: "Vui lòng chọn hoặc nhập loại thiết bị." },
        { status: 400 }
      );
    }
    if (!DEVICE_STATUSES.includes(status)) {
      return NextResponse.json(
        { error: "Tình trạng không hợp lệ." },
        { status: 400 }
      );
    }
    if (!project_id || Number.isNaN(project_id)) {
      return NextResponse.json(
        { error: "Vui lòng chọn vị trí hiện tại (Kho hoặc dự án)." },
        { status: 400 }
      );
    }

    const dupRs = await db.execute({
      sql: "SELECT id FROM devices WHERE LOWER(code) = LOWER(?)",
      args: [code],
    });
    if (dupRs.rows.length > 0) {
      return NextResponse.json(
        { error: `Mã thiết bị "${code}" đã tồn tại.` },
        { status: 409 }
      );
    }

    const projRs = await db.execute({
      sql: "SELECT id FROM projects WHERE id = ?",
      args: [project_id],
    });
    if (projRs.rows.length === 0) {
      return NextResponse.json(
        { error: "Vị trí / dự án không tồn tại." },
        { status: 400 }
      );
    }

    const today = new Date().toISOString().slice(0, 10);

    const insertRs = await db.execute({
      sql: `INSERT INTO devices (
              code, name, category, brand_model, serial_number,
              purchase_date, status, project_id, notes
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        code,
        name,
        category,
        brand_model,
        serial_number,
        purchase_date,
        status,
        project_id,
        notes,
      ],
    });

    const newId = Number(insertRs.lastInsertRowid);

    await db.execute({
      sql: `INSERT INTO transfers (device_id, from_project_id, to_project_id, transfer_date, receiver, notes)
            VALUES (?, NULL, ?, ?, '', 'Thêm mới thiết bị')`,
      args: [newId, project_id, purchase_date || today],
    });

    const createdRs = await db.execute({
      sql: `SELECT d.*, p.name as project_name, p.is_warehouse as is_warehouse
            FROM devices d
            JOIN projects p ON p.id = d.project_id
            WHERE d.id = ?`,
      args: [newId],
    });
    const created = firstRowAs<Device>(createdRs);

    return NextResponse.json(
      {
        data: created
          ? {
              ...created,
              id: Number(created.id),
              project_id: Number(created.project_id),
              is_warehouse: Number(created.is_warehouse ?? 0),
            }
          : null,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/devices error:", err);
    return NextResponse.json(
      { error: "Không thể thêm thiết bị." },
      { status: 500 }
    );
  }
}
