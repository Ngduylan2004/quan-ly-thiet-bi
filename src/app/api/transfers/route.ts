import { NextRequest, NextResponse } from "next/server";
import { firstRowAs, getDb, rowsAs } from "@/lib/db";
import type { TransferRecord } from "@/types";

export async function GET(request: NextRequest) {
  try {
    const db = await getDb();
    const { searchParams } = request.nextUrl;
    const limit = Math.min(
      Math.max(Number(searchParams.get("limit")) || 50, 1),
      200
    );
    const q = (searchParams.get("q") || "").trim();

    let rs;
    if (q) {
      const pattern = `%${q}%`;
      rs = await db.execute({
        sql: `SELECT
                t.id,
                t.device_id,
                d.code as device_code,
                d.name as device_name,
                t.from_project_id,
                fp.name as from_project_name,
                t.to_project_id,
                tp.name as to_project_name,
                t.transfer_date,
                t.receiver,
                t.notes,
                t.created_at
              FROM transfers t
              JOIN devices d ON d.id = t.device_id
              LEFT JOIN projects fp ON fp.id = t.from_project_id
              JOIN projects tp ON tp.id = t.to_project_id
              WHERE d.code LIKE ? OR d.name LIKE ? OR t.receiver LIKE ? OR t.notes LIKE ? OR tp.name LIKE ? OR COALESCE(fp.name, '') LIKE ?
              ORDER BY t.transfer_date DESC, t.id DESC
              LIMIT ?`,
        args: [pattern, pattern, pattern, pattern, pattern, pattern, limit],
      });
    } else {
      rs = await db.execute({
        sql: `SELECT
                t.id,
                t.device_id,
                d.code as device_code,
                d.name as device_name,
                t.from_project_id,
                fp.name as from_project_name,
                t.to_project_id,
                tp.name as to_project_name,
                t.transfer_date,
                t.receiver,
                t.notes,
                t.created_at
              FROM transfers t
              JOIN devices d ON d.id = t.device_id
              LEFT JOIN projects fp ON fp.id = t.from_project_id
              JOIN projects tp ON tp.id = t.to_project_id
              ORDER BY t.transfer_date DESC, t.id DESC
              LIMIT ?`,
        args: [limit],
      });
    }

    const rows = rowsAs<TransferRecord>(rs).map((r) => ({
      ...r,
      id: Number(r.id),
      device_id: Number(r.device_id),
      from_project_id:
        r.from_project_id !== null ? Number(r.from_project_id) : null,
      to_project_id: Number(r.to_project_id),
    }));

    return NextResponse.json({ data: rows });
  } catch (err) {
    console.error("GET /api/transfers error:", err);
    return NextResponse.json(
      { error: "Không thể tải lịch sử luân chuyển." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const db = await getDb();
    const body = await request.json();

    const rawIds = Array.isArray(body?.device_ids) ? body.device_ids : [];
    const deviceIds: number[] = Array.from(
      new Set(
        rawIds
          .map((x: unknown) => Number(x))
          .filter((n: number) => Number.isInteger(n) && n > 0)
      )
    );
    const toProjectId = Number(body?.to_project_id);
    const transferDate =
      String(body?.transfer_date ?? "").trim() ||
      new Date().toISOString().slice(0, 10);
    const receiver = String(body?.receiver ?? "").trim();
    const notes = String(body?.notes ?? "").trim();

    if (deviceIds.length === 0) {
      return NextResponse.json(
        { error: "Vui lòng chọn ít nhất một thiết bị để luân chuyển." },
        { status: 400 }
      );
    }

    if (!toProjectId || Number.isNaN(toProjectId)) {
      return NextResponse.json(
        { error: "Vui lòng chọn nơi chuyển đến (Kho hoặc dự án)." },
        { status: 400 }
      );
    }

    const destRs = await db.execute({
      sql: "SELECT id, name FROM projects WHERE id = ?",
      args: [toProjectId],
    });
    const destProject = firstRowAs<{ id: number; name: string }>(destRs);

    if (!destProject) {
      return NextResponse.json(
        { error: "Vị trí / dự án đích không tồn tại." },
        { status: 400 }
      );
    }

    const placeholders = deviceIds.map(() => "?").join(", ");
    const devsRs = await db.execute({
      sql: `SELECT id, code, project_id FROM devices WHERE id IN (${placeholders})`,
      args: deviceIds,
    });
    const devs = rowsAs<{ id: number; code: string; project_id: number }>(
      devsRs
    );

    const stmts: { sql: string; args: (string | number)[] }[] = [];
    let transferred = 0;
    let skipped = 0;

    for (const dev of devs) {
      const devId = Number(dev.id);
      const currentProjId = Number(dev.project_id);

      if (currentProjId === toProjectId) {
        skipped++;
        continue;
      }

      stmts.push({
        sql: `INSERT INTO transfers (device_id, from_project_id, to_project_id, transfer_date, receiver, notes)
              VALUES (?, ?, ?, ?, ?, ?)`,
        args: [devId, currentProjId, toProjectId, transferDate, receiver, notes],
      });
      stmts.push({
        sql: `UPDATE devices
              SET project_id = ?, updated_at = datetime('now', 'localtime')
              WHERE id = ?`,
        args: [toProjectId, devId],
      });
      transferred++;
    }

    if (transferred === 0 && skipped > 0) {
      return NextResponse.json(
        {
          error: `Tất cả thiết bị đã chọn hiện đều đang ở "${destProject.name}".`,
        },
        { status: 400 }
      );
    }

    if (stmts.length > 0) {
      await db.batch(stmts, "write");
    }

    return NextResponse.json(
      {
        ok: true,
        transferred,
        skipped,
        destination: destProject.name,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/transfers error:", err);
    return NextResponse.json(
      { error: "Không thể thực hiện luân chuyển." },
      { status: 500 }
    );
  }
}
