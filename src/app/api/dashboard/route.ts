import { NextResponse } from "next/server";
import { getDb, rowsAs } from "@/lib/db";
import {
  DEVICE_STATUSES,
  type DashboardStats,
  type DeviceStatus,
  type TransferRecord,
} from "@/types";

export async function GET() {
  try {
    const db = await getDb();

    const [
      totalDevRs,
      totalProjRs,
      byStatusRs,
      byCategoryRs,
      byProjectRs,
      recentTransfersRs,
    ] = await Promise.all([
      db.execute("SELECT COUNT(*) as count FROM devices"),
      db.execute("SELECT COUNT(*) as count FROM projects WHERE is_warehouse = 0"),
      db.execute("SELECT status, COUNT(*) as count FROM devices GROUP BY status"),
      db.execute(`
        SELECT category, COUNT(*) as count
        FROM devices
        GROUP BY category
        ORDER BY count DESC, category ASC
      `),
      db.execute(`
        SELECT
          p.id,
          p.name,
          p.is_warehouse,
          COUNT(d.id) as count
        FROM projects p
        LEFT JOIN devices d ON d.project_id = p.id
        GROUP BY p.id
        ORDER BY p.is_warehouse DESC, count DESC, p.name ASC
      `),
      db.execute(`
        SELECT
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
        LIMIT 10
      `),
    ]);

    const totalDevices = Number(totalDevRs.rows[0]?.count ?? 0);
    const totalProjects = Number(totalProjRs.rows[0]?.count ?? 0);

    const rawByStatus = rowsAs<{ status: DeviceStatus; count: number }>(
      byStatusRs
    );
    const statusMap = new Map(
      rawByStatus.map((r) => [r.status, Number(r.count)])
    );
    const by_status = DEVICE_STATUSES.map((status) => ({
      status,
      count: statusMap.get(status) ?? 0,
    }));

    const by_category = rowsAs<{ category: string; count: number }>(
      byCategoryRs
    ).map((r) => ({
      category: r.category,
      count: Number(r.count),
    }));

    const by_project = rowsAs<{
      id: number;
      name: string;
      is_warehouse: number;
      count: number;
    }>(byProjectRs).map((r) => ({
      id: Number(r.id),
      name: r.name,
      is_warehouse: Number(r.is_warehouse),
      count: Number(r.count),
    }));

    const recent_transfers = rowsAs<TransferRecord>(recentTransfersRs).map(
      (r) => ({
        ...r,
        id: Number(r.id),
        device_id: Number(r.device_id),
        from_project_id:
          r.from_project_id !== null ? Number(r.from_project_id) : null,
        to_project_id: Number(r.to_project_id),
      })
    );

    const payload: DashboardStats = {
      total_devices: totalDevices,
      total_projects: totalProjects,
      by_status,
      by_category,
      by_project,
      recent_transfers,
    };

    return NextResponse.json({ data: payload });
  } catch (err) {
    console.error("GET /api/dashboard error:", err);
    return NextResponse.json(
      { error: "Không thể tải dữ liệu tổng quan." },
      { status: 500 }
    );
  }
}
