import { NextRequest, NextResponse } from "next/server";
import { firstRowAs, getDb, rowsAs } from "@/lib/db";
import type { Project } from "@/types";

export async function GET() {
  try {
    const db = await getDb();
    const rs = await db.execute(`
      SELECT
        p.*,
        COUNT(d.id) as device_count
      FROM projects p
      LEFT JOIN devices d ON d.project_id = p.id
      GROUP BY p.id
      ORDER BY p.is_warehouse DESC, p.name ASC
    `);

    const projects = rowsAs<Project>(rs).map((p) => ({
      ...p,
      id: Number(p.id),
      is_warehouse: Number(p.is_warehouse),
      device_count: Number(p.device_count ?? 0),
    }));

    return NextResponse.json({ data: projects });
  } catch (err) {
    console.error("GET /api/projects error:", err);
    return NextResponse.json(
      { error: "Không thể tải danh sách dự án." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const db = await getDb();
    const body = await request.json();

    const name = String(body?.name ?? "").trim();
    const location = String(body?.location ?? "").trim();
    const manager = String(body?.manager ?? "").trim();
    const notes = String(body?.notes ?? "").trim();

    if (!name) {
      return NextResponse.json(
        { error: "Vui lòng nhập tên dự án." },
        { status: 400 }
      );
    }

    const dupRs = await db.execute({
      sql: "SELECT id FROM projects WHERE LOWER(name) = LOWER(?)",
      args: [name],
    });
    if (dupRs.rows.length > 0) {
      return NextResponse.json(
        { error: `Dự án "${name}" đã tồn tại.` },
        { status: 409 }
      );
    }

    const insertRs = await db.execute({
      sql: `INSERT INTO projects (name, location, manager, notes, is_warehouse)
            VALUES (?, ?, ?, ?, 0)`,
      args: [name, location, manager, notes],
    });

    const createdRs = await db.execute({
      sql: "SELECT *, 0 as device_count FROM projects WHERE id = ?",
      args: [Number(insertRs.lastInsertRowid)],
    });
    const created = firstRowAs<Project>(createdRs);

    return NextResponse.json(
      {
        data: created
          ? {
              ...created,
              id: Number(created.id),
              is_warehouse: Number(created.is_warehouse),
              device_count: 0,
            }
          : null,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/projects error:", err);
    return NextResponse.json(
      { error: "Không thể thêm dự án." },
      { status: 500 }
    );
  }
}
