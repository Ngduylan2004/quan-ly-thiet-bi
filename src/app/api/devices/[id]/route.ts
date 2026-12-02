import { NextRequest, NextResponse } from "next/server";
import { firstRowAs, getDb } from "@/lib/db";
import { DEVICE_STATUSES, type Device, type DeviceStatus } from "@/types";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const deviceId = Number(id);
    if (Number.isNaN(deviceId)) {
      return NextResponse.json({ error: "ID không hợp lệ." }, { status: 400 });
    }

    const db = await getDb();
    const rs = await db.execute({
      sql: `SELECT d.*, p.name as project_name, p.is_warehouse as is_warehouse
            FROM devices d
            JOIN projects p ON p.id = d.project_id
            WHERE d.id = ?`,
      args: [deviceId],
    });
    const device = firstRowAs<Device>(rs);

    if (!device) {
      return NextResponse.json(
        { error: "Không tìm thấy thiết bị." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      data: {
        ...device,
        id: Number(device.id),
        project_id: Number(device.project_id),
        is_warehouse: Number(device.is_warehouse ?? 0),
      },
    });
  } catch (err) {
    console.error("GET /api/devices/[id] error:", err);
    return NextResponse.json(
      { error: "Không thể tải thông tin thiết bị." },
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
    const deviceId = Number(id);
    if (Number.isNaN(deviceId)) {
      return NextResponse.json({ error: "ID không hợp lệ." }, { status: 400 });
    }

    const db = await getDb();
    const existRs = await db.execute({
      sql: "SELECT * FROM devices WHERE id = ?",
      args: [deviceId],
    });
    const existing = firstRowAs<Device>(existRs);

    if (!existing) {
      return NextResponse.json(
        { error: "Không tìm thấy thiết bị." },
        { status: 404 }
      );
    }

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
        { error: "Vui lòng chọn vị trí hiện tại." },
        { status: 400 }
      );
    }

    const dupRs = await db.execute({
      sql: "SELECT id FROM devices WHERE LOWER(code) = LOWER(?) AND id != ?",
      args: [code, deviceId],
    });
    if (dupRs.rows.length > 0) {
      return NextResponse.json(
        { error: `Mã thiết bị "${code}" đã được dùng cho thiết bị khác.` },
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
    const stmts: { sql: string; args: (string | number)[] }[] = [
      {
        sql: `UPDATE devices
              SET
                code = ?,
                name = ?,
                category = ?,
                brand_model = ?,
                serial_number = ?,
                purchase_date = ?,
                status = ?,
                project_id = ?,
                notes = ?,
                updated_at = datetime('now', 'localtime')
              WHERE id = ?`,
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
          deviceId,
        ],
      },
    ];

    if (Number(existing.project_id) !== project_id) {
      stmts.push({
        sql: `INSERT INTO transfers (device_id, from_project_id, to_project_id, transfer_date, receiver, notes)
              VALUES (?, ?, ?, ?, '', 'Cập nhật vị trí khi sửa thiết bị')`,
        args: [deviceId, Number(existing.project_id), project_id, today],
      });
    }

    await db.batch(stmts, "write");

    const updatedRs = await db.execute({
      sql: `SELECT d.*, p.name as project_name, p.is_warehouse as is_warehouse
            FROM devices d
            JOIN projects p ON p.id = d.project_id
            WHERE d.id = ?`,
      args: [deviceId],
    });
    const updated = firstRowAs<Device>(updatedRs);

    return NextResponse.json({
      data: updated
        ? {
            ...updated,
            id: Number(updated.id),
            project_id: Number(updated.project_id),
            is_warehouse: Number(updated.is_warehouse ?? 0),
          }
        : null,
    });
  } catch (err) {
    console.error("PUT /api/devices/[id] error:", err);
    return NextResponse.json(
      { error: "Không thể cập nhật thiết bị." },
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
    const deviceId = Number(id);
    if (Number.isNaN(deviceId)) {
      return NextResponse.json({ error: "ID không hợp lệ." }, { status: 400 });
    }

    const db = await getDb();
    // Delete child transfers first (safe even if foreign_keys pragma is off on remote connection)
    const [, delRs] = await db.batch(
      [
        { sql: "DELETE FROM transfers WHERE device_id = ?", args: [deviceId] },
        { sql: "DELETE FROM devices WHERE id = ?", args: [deviceId] },
      ],
      "write"
    );

    if (delRs.rowsAffected === 0) {
      return NextResponse.json(
        { error: "Không tìm thấy thiết bị để xóa." },
        { status: 404 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/devices/[id] error:", err);
    return NextResponse.json(
      { error: "Không thể xóa thiết bị." },
      { status: 500 }
    );
  }
}
