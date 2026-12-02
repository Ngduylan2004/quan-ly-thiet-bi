import { NextRequest, NextResponse } from "next/server";
import { firstRowAs, getDb, rowsAs } from "@/lib/db";
import type { Device, Project } from "@/types";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const projectId = Number(id);
    if (Number.isNaN(projectId)) {
      return NextResponse.json({ error: "ID không hợp lệ." }, { status: 400 });
    }

    const db = await getDb();
    const projRs = await db.execute({
      sql: `SELECT p.*, COUNT(d.id) as device_count
            FROM projects p
            LEFT JOIN devices d ON d.project_id = p.id
            WHERE p.id = ?
            GROUP BY p.id`,
      args: [projectId],
    });

    const project = firstRowAs<Project>(projRs);
    if (!project) {
      return NextResponse.json(
        { error: "Không tìm thấy dự án." },
        { status: 404 }
      );
    }

    const devRs = await db.execute({
      sql: `SELECT d.*, p.name as project_name, p.is_warehouse as is_warehouse
            FROM devices d
            JOIN projects p ON p.id = d.project_id
            WHERE d.project_id = ?
            ORDER BY d.code COLLATE NOCASE ASC`,
      args: [projectId],
    });

    const devices = rowsAs<Device>(devRs).map((d) => ({
      ...d,
      id: Number(d.id),
      project_id: Number(d.project_id),
      is_warehouse: Number(d.is_warehouse ?? 0),
    }));

    return NextResponse.json({
      data: {
        project: {
          ...project,
          id: Number(project.id),
          is_warehouse: Number(project.is_warehouse),
          device_count: Number(project.device_count ?? 0),
        },
        devices,
      },
    });
  } catch (err) {
    console.error("GET /api/projects/[id] error:", err);
    return NextResponse.json(
      { error: "Không thể tải thông tin dự án." },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const projectId = Number(id);
    if (Number.isNaN(projectId)) {
      return NextResponse.json({ error: "ID không hợp lệ." }, { status: 400 });
    }

    const db = await getDb();
    const existRs = await db.execute({
      sql: "SELECT * FROM projects WHERE id = ?",
      args: [projectId],
    });
    const existing = firstRowAs<Project>(existRs);

    if (!existing) {
      return NextResponse.json(
        { error: "Không tìm thấy dự án." },
        { status: 404 }
      );
    }

    const body = await request.json();
    const rawName = String(body?.name ?? "").trim();
    const name = Number(existing.is_warehouse) ? existing.name : rawName;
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
      sql: "SELECT id FROM projects WHERE LOWER(name) = LOWER(?) AND id != ?",
      args: [name, projectId],
    });
    if (dupRs.rows.length > 0) {
      return NextResponse.json(
        { error: `Tên dự án "${name}" đã được sử dụng.` },
        { status: 409 }
      );
    }

    await db.execute({
      sql: `UPDATE projects
            SET name = ?, location = ?, manager = ?, notes = ?
            WHERE id = ?`,
      args: [name, location, manager, notes, projectId],
    });

    const updatedRs = await db.execute({
      sql: `SELECT p.*, COUNT(d.id) as device_count
            FROM projects p
            LEFT JOIN devices d ON d.project_id = p.id
            WHERE p.id = ?
            GROUP BY p.id`,
      args: [projectId],
    });
    const updated = firstRowAs<Project>(updatedRs);

    return NextResponse.json({
      data: updated
        ? {
            ...updated,
            id: Number(updated.id),
            is_warehouse: Number(updated.is_warehouse),
            device_count: Number(updated.device_count ?? 0),
          }
        : null,
    });
  } catch (err) {
    console.error("PUT /api/projects/[id] error:", err);
    return NextResponse.json(
      { error: "Không thể cập nhật dự án." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const projectId = Number(id);
    if (Number.isNaN(projectId)) {
      return NextResponse.json({ error: "ID không hợp lệ." }, { status: 400 });
    }

    const db = await getDb();
    const existRs = await db.execute({
      sql: "SELECT * FROM projects WHERE id = ?",
      args: [projectId],
    });
    const existing = firstRowAs<Project>(existRs);

    if (!existing) {
      return NextResponse.json(
        { error: "Không tìm thấy dự án." },
        { status: 404 }
      );
    }

    if (Number(existing.is_warehouse)) {
      return NextResponse.json(
        { error: "Không thể xóa vị trí Kho mặc định." },
        { status: 400 }
      );
    }

    const countRs = await db.execute({
      sql: "SELECT COUNT(*) as count FROM devices WHERE project_id = ?",
      args: [projectId],
    });
    const deviceCount = Number(countRs.rows[0]?.count ?? 0);

    if (deviceCount > 0) {
      return NextResponse.json(
        {
          error: `Dự án "${existing.name}" đang có ${deviceCount} thiết bị. Vui lòng luân chuyển thiết bị sang Kho hoặc dự án khác trước khi xóa.`,
        },
        { status: 400 }
      );
    }

    const transferRs = await db.execute({
      sql: "SELECT COUNT(*) as count FROM transfers WHERE from_project_id = ? OR to_project_id = ?",
      args: [projectId, projectId],
    });
    const transferCount = Number(transferRs.rows[0]?.count ?? 0);

    if (transferCount > 0) {
      return NextResponse.json(
        {
          error: `Dự án "${existing.name}" đang có trong ${transferCount} bản ghi lịch sử luân chuyển nên không thể xóa.`,
        },
        { status: 400 }
      );
    }

    await db.execute({
      sql: "DELETE FROM projects WHERE id = ?",
      args: [projectId],
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/projects/[id] error:", err);
    return NextResponse.json(
      { error: "Không thể xóa dự án." },
      { status: 500 }
    );
  }
}
