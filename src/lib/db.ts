import { createClient, type Client, type InArgs, type ResultSet } from "@libsql/client";
import fs from "fs";
import path from "path";

declare global {
  // eslint-disable-next-line no-var
  var __qltbClient: Client | undefined;
  // eslint-disable-next-line no-var
  var __qltbInitPromise: Promise<void> | undefined;
}

function createLibsqlClient(): Client {
  const tursoUrl = process.env.TURSO_DATABASE_URL?.trim();
  const tursoToken = process.env.TURSO_AUTH_TOKEN?.trim();

  if (tursoUrl) {
    return createClient({
      url: tursoUrl,
      authToken: tursoToken,
    });
  }

  // Local SQLite fallback when running on personal/company PC
  const dataDir = path.join(process.cwd(), "data");
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  return createClient({
    url: "file:data/quanlithietbi.db",
  });
}

async function initSchemaAndSeed(client: Client): Promise<void> {
  await client.batch(
    [
      "PRAGMA foreign_keys = ON",
      `CREATE TABLE IF NOT EXISTS projects (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL UNIQUE,
        location TEXT NOT NULL DEFAULT '',
        manager TEXT NOT NULL DEFAULT '',
        notes TEXT NOT NULL DEFAULT '',
        is_warehouse INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
      )`,
      `CREATE TABLE IF NOT EXISTS devices (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        code TEXT NOT NULL UNIQUE,
        name TEXT NOT NULL,
        category TEXT NOT NULL,
        brand_model TEXT NOT NULL DEFAULT '',
        serial_number TEXT NOT NULL DEFAULT '',
        purchase_date TEXT NOT NULL DEFAULT '',
        status TEXT NOT NULL DEFAULT 'Tốt' CHECK(status IN ('Tốt', 'Đang sửa', 'Hỏng')),
        project_id INTEGER NOT NULL,
        notes TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
        FOREIGN KEY (project_id) REFERENCES projects(id)
      )`,
      `CREATE TABLE IF NOT EXISTS transfers (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        device_id INTEGER NOT NULL,
        from_project_id INTEGER,
        to_project_id INTEGER NOT NULL,
        transfer_date TEXT NOT NULL,
        receiver TEXT NOT NULL DEFAULT '',
        notes TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
        FOREIGN KEY (device_id) REFERENCES devices(id) ON DELETE CASCADE,
        FOREIGN KEY (from_project_id) REFERENCES projects(id),
        FOREIGN KEY (to_project_id) REFERENCES projects(id)
      )`,
      "CREATE INDEX IF NOT EXISTS idx_devices_project ON devices(project_id)",
      "CREATE INDEX IF NOT EXISTS idx_devices_status ON devices(status)",
      "CREATE INDEX IF NOT EXISTS idx_devices_category ON devices(category)",
      "CREATE INDEX IF NOT EXISTS idx_transfers_device ON transfers(device_id)",
    ],
    "write"
  );

  const countRs = await client.execute("SELECT COUNT(*) as count FROM projects");
  const projectCount = Number(countRs.rows[0]?.count ?? 0);
  if (projectCount > 0) {
    return;
  }

  // Always create the default Kho location
  const khoRs = await client.execute({
    sql: `INSERT INTO projects (name, location, manager, notes, is_warehouse)
          VALUES (?, ?, ?, ?, 1)`,
    args: [
      "Kho",
      "Kho trung tâm - Tầng 1",
      "Nguyễn Văn An",
      "Vị trí lưu trữ mặc định khi thiết bị chưa điều chuyển dự án",
    ],
  });
  const khoId = Number(khoRs.lastInsertRowid);

  // Skip sample seed if explicitly disabled for clean production start
  if (process.env.DISABLE_SEED === "true") {
    return;
  }

  const p1Rs = await client.execute({
    sql: `INSERT INTO projects (name, location, manager, notes, is_warehouse)
          VALUES (?, ?, ?, ?, 0)`,
    args: [
      "Dự án Chung cư Green Valley",
      "Quận 7, TP.HCM",
      "Trần Minh Khoa",
      "Ban quản lý công trường giai đoạn 2",
    ],
  });
  const p1Id = Number(p1Rs.lastInsertRowid);

  const p2Rs = await client.execute({
    sql: `INSERT INTO projects (name, location, manager, notes, is_warehouse)
          VALUES (?, ?, ?, ?, 0)`,
    args: [
      "Dự án Nhà máy Solar Bình Dương",
      "KCN VSIP II, Bình Dương",
      "Lê Thị Hương",
      "Văn phòng điều hành hiện trường",
    ],
  });
  const p2Id = Number(p2Rs.lastInsertRowid);

  const p3Rs = await client.execute({
    sql: `INSERT INTO projects (name, location, manager, notes, is_warehouse)
          VALUES (?, ?, ?, ?, 0)`,
    args: [
      "Dự án Cầu vượt An Phú",
      "TP. Thủ Đức, TP.HCM",
      "Phạm Quốc Bảo",
      "Đội khảo sát và giám sát thi công",
    ],
  });
  const p3Id = Number(p3Rs.lastInsertRowid);

  const sampleDevices = [
    {
      code: "TB-001",
      name: "Laptop kỹ thuật 01",
      category: "Máy tính",
      brand_model: "Dell Latitude 5540",
      serial_number: "DL5540-9821A",
      purchase_date: "2024-03-15",
      status: "Tốt",
      project_id: p1Id,
      notes: "Đã cài AutoCAD và Revit",
    },
    {
      code: "TB-002",
      name: "Laptop văn phòng 02",
      category: "Máy tính",
      brand_model: "Lenovo ThinkPad E14 Gen 5",
      serial_number: "LN-E14G5-4412",
      purchase_date: "2024-05-10",
      status: "Tốt",
      project_id: p2Id,
      notes: "Kèm chuột không dây Logitech",
    },
    {
      code: "TB-003",
      name: "Máy tính để bàn kế toán",
      category: "Máy tính",
      brand_model: "HP ProDesk 400 G9",
      serial_number: "HP400G9-1190",
      purchase_date: "2023-11-20",
      status: "Tốt",
      project_id: khoId,
      notes: "Vừa thu hồi từ dự án cũ, đã vệ sinh",
    },
    {
      code: "TB-004",
      name: "Laptop khảo sát 03",
      category: "Máy tính",
      brand_model: "ASUS ExpertBook B5",
      serial_number: "ASB5-7745X",
      purchase_date: "2024-01-12",
      status: "Đang sửa",
      project_id: khoId,
      notes: "Đang thay pin tại trung tâm bảo hành",
    },
    {
      code: "TB-005",
      name: "Màn hình 27 inch thiết kế",
      category: "Màn hình",
      brand_model: "Dell UltraSharp U2723QE",
      serial_number: "DLU27-3309C",
      purchase_date: "2024-03-15",
      status: "Tốt",
      project_id: p1Id,
      notes: "Kèm dây USB-C và HDMI",
    },
    {
      code: "TB-006",
      name: "Màn hình 24 inch văn phòng",
      category: "Màn hình",
      brand_model: "LG 24MR400-B",
      serial_number: "LG24-8820K",
      purchase_date: "2024-06-01",
      status: "Tốt",
      project_id: p2Id,
      notes: "",
    },
    {
      code: "TB-007",
      name: "Màn hình 24 inch dự phòng",
      category: "Màn hình",
      brand_model: "Samsung Essential S3",
      serial_number: "SS24S3-5521",
      purchase_date: "2023-08-18",
      status: "Hỏng",
      project_id: khoId,
      notes: "Sọc màn hình, chờ thanh lý",
    },
    {
      code: "TB-008",
      name: "Máy in laser A4 công trường",
      category: "Máy in",
      brand_model: "Canon LBP 2900",
      serial_number: "CN2900-6612",
      purchase_date: "2023-04-05",
      status: "Tốt",
      project_id: p1Id,
      notes: "Mới nạp mực tháng trước",
    },
    {
      code: "TB-009",
      name: "Máy in đa năng A3/A4",
      category: "Máy in",
      brand_model: "Brother MFC-J3540DW",
      serial_number: "BR3540-9014",
      purchase_date: "2024-02-22",
      status: "Tốt",
      project_id: p3Id,
      notes: "Dùng in bản vẽ hiện trường",
    },
    {
      code: "TB-010",
      name: "Máy in laser đen trắng",
      category: "Máy in",
      brand_model: "HP LaserJet Pro M404dn",
      serial_number: "HPM404-2178",
      purchase_date: "2023-09-14",
      status: "Đang sửa",
      project_id: khoId,
      notes: "Kẹt giấy khay dưới, đang kiểm tra trục cuốn",
    },
    {
      code: "TB-011",
      name: "Máy scan tài liệu 2 mặt",
      category: "Máy scan",
      brand_model: "Fujitsu ScanSnap iX1600",
      serial_number: "FJ1600-3491",
      purchase_date: "2024-04-08",
      status: "Tốt",
      project_id: p2Id,
      notes: "Scan hồ sơ nghiệm thu",
    },
    {
      code: "TB-012",
      name: "Máy scan di động",
      category: "Máy scan",
      brand_model: "Epson WorkForce ES-60W",
      serial_number: "EP60W-5120",
      purchase_date: "2024-07-19",
      status: "Tốt",
      project_id: p3Id,
      notes: "Dùng pin sạc USB",
    },
    {
      code: "TB-013",
      name: "Bộ phát WiFi 4G công trường",
      category: "Thiết bị mạng",
      brand_model: "TP-Link Archer MR600",
      serial_number: "TP600-8832M",
      purchase_date: "2024-05-25",
      status: "Tốt",
      project_id: p3Id,
      notes: "Gắn sẵn SIM Viettel gói doanh nghiệp",
    },
    {
      code: "TB-014",
      name: "Máy chiếu phòng họp",
      category: "Máy chiếu",
      brand_model: "Epson EB-X51",
      serial_number: "EPX51-7204",
      purchase_date: "2023-12-03",
      status: "Tốt",
      project_id: khoId,
      notes: "Kèm túi xách và remote",
    },
  ];

  for (const dev of sampleDevices) {
    const devRs = await client.execute({
      sql: `INSERT INTO devices (
              code, name, category, brand_model, serial_number,
              purchase_date, status, project_id, notes
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        dev.code,
        dev.name,
        dev.category,
        dev.brand_model,
        dev.serial_number,
        dev.purchase_date,
        dev.status,
        dev.project_id,
        dev.notes,
      ],
    });
    const deviceId = Number(devRs.lastInsertRowid);

    const stmts: { sql: string; args: InArgs }[] = [
      {
        sql: `INSERT INTO transfers (device_id, from_project_id, to_project_id, transfer_date, receiver, notes)
              VALUES (?, NULL, ?, ?, ?, ?)`,
        args: [deviceId, khoId, dev.purchase_date, "Nguyễn Văn An", "Nhập kho ban đầu"],
      },
    ];

    if (dev.project_id !== khoId) {
      const receiver =
        dev.project_id === p1Id
          ? "Trần Minh Khoa"
          : dev.project_id === p2Id
          ? "Lê Thị Hương"
          : "Phạm Quốc Bảo";
      stmts.push({
        sql: `INSERT INTO transfers (device_id, from_project_id, to_project_id, transfer_date, receiver, notes)
              VALUES (?, ?, ?, ?, ?, ?)`,
        args: [
          deviceId,
          khoId,
          dev.project_id,
          "2024-08-01",
          receiver,
          "Cấp phát cho dự án",
        ],
      });
    }

    await client.batch(stmts, "write");
  }
}

export async function getDb(): Promise<Client> {
  if (!global.__qltbClient) {
    global.__qltbClient = createLibsqlClient();
  }
  if (!global.__qltbInitPromise) {
    global.__qltbInitPromise = initSchemaAndSeed(global.__qltbClient).catch(
      (err) => {
        global.__qltbInitPromise = undefined;
        throw err;
      }
    );
  }
  await global.__qltbInitPromise;
  return global.__qltbClient;
}

export function rowsAs<T>(rs: ResultSet): T[] {
  return rs.rows.map((row) => {
    const obj: Record<string, unknown> = {};
    for (const col of rs.columns) {
      obj[col] = row[col];
    }
    return obj as T;
  });
}

export function firstRowAs<T>(rs: ResultSet): T | undefined {
  if (rs.rows.length === 0) return undefined;
  const obj: Record<string, unknown> = {};
  for (const col of rs.columns) {
    obj[col] = rs.rows[0][col];
  }
  return obj as T;
}
