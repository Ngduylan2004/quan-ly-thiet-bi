import { NextRequest, NextResponse } from "next/server";
import { firstRowAs, getDb, rowsAs } from "@/lib/db";
import type { Device, DeviceHistoryItem } from "@/types";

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
    const devRs = await db.execute({
      sql: `SELECT d.*, p.name as project_name, p.is_warehouse as is_warehouse
            FROM devices d
            JOIN projects p ON p.id = d.project_id
            WHERE d.id = ?`,
      args: [deviceId],
    });
    const device = firstRowAs<Device>(devRs);

    if (!device) {
      return NextResponse.json(
        { error: "Không tìm thấy thiết bị." },
        { status: 404 }
      );
    }

    const transRs = await db.execute({
      sql: `SELECT
              t.id,
              t.to_project_id as project_id,
              tp.name as project_name,
              tp.is_warehouse as is_warehouse,
              fp.name as from_project_name,
              t.transfer_date,
              t.receiver,
              t.notes
            FROM transfers t
            JOIN projects tp ON tp.id = t.to_project_id
            LEFT JOIN projects fp ON fp.id = t.from_project_id
            WHERE t.device_id = ?
            ORDER BY t.transfer_date ASC, t.id ASC`,
      args: [deviceId],
    });

    const rawTransfers = rowsAs<{
      id: number;
      project_id: number;
      project_name: string;
      is_warehouse: number;
      from_project_name: string | null;
      transfer_date: string;
      receiver: string;
      notes: string;
    }>(transRs);

    const history: DeviceHistoryItem[] = rawTransfers.map((item, idx) => ({
      id: Number(item.id),
      project_id: Number(item.project_id),
      project_name: item.project_name,
      is_warehouse: Number(item.is_warehouse ?? 0),
      from_project_name: item.from_project_name,
      from_date: item.transfer_date,
      to_date:
        idx < rawTransfers.length - 1
          ? rawTransfers[idx + 1].transfer_date
          : null,
      receiver: item.receiver,
      notes: item.notes,
    }));

    history.reverse();

    return NextResponse.json({
      data: {
        device: {
          ...device,
          id: Number(device.id),
          project_id: Number(device.project_id),
          is_warehouse: Number(device.is_warehouse ?? 0),
        },
        history,
      },
    });
  } catch (err) {
    console.error("GET /api/devices/[id]/history error:", err);
    return NextResponse.json(
      { error: "Không thể tải lịch sử thiết bị." },
      { status: 500 }
    );
  }
}
