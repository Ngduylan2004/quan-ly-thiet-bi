import { NextRequest, NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { getDb, rowsAs } from "@/lib/db";
import { DEVICE_STATUSES, type DeviceStatus, type ImportRowError } from "@/types";

function normalizeHeader(h: string): string {
  return h
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");
}

function getField(row: Record<string, string>, keys: string[]): string {
  for (const k of keys) {
    if (row[k] !== undefined && row[k] !== null && String(row[k]).trim() !== "") {
      return String(row[k]).trim();
    }
  }
  return "";
}

function parseDate(raw: string): { valid: boolean; value: string } {
  if (!raw) return { valid: true, value: "" };
  const s = raw.trim();

  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    const d = new Date(`${s}T00:00:00Z`);
    if (!Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s) {
      return { valid: true, value: s };
    }
    return { valid: false, value: "" };
  }

  const dmy = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (dmy) {
    const day = dmy[1].padStart(2, "0");
    const month = dmy[2].padStart(2, "0");
    const year = dmy[3];
    const iso = `${year}-${month}-${day}`;
    const d = new Date(`${iso}T00:00:00Z`);
    if (!Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === iso) {
      return { valid: true, value: iso };
    }
    return { valid: false, value: "" };
  }

  const mdyShort = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2})$/);
  if (mdyShort) {
    const month = mdyShort[1].padStart(2, "0");
    const day = mdyShort[2].padStart(2, "0");
    const year = `20${mdyShort[3]}`;
    const iso = `${year}-${month}-${day}`;
    const d = new Date(`${iso}T00:00:00Z`);
    if (!Number.isNaN(d.getTime())) {
      return { valid: true, value: iso };
    }
  }

  return { valid: false, value: "" };
}

function normalizeStatus(raw: string): DeviceStatus | null {
  if (!raw) return "Tốt";
  const norm = normalizeHeader(raw);
  if (norm === "tot" || norm === "good") return "Tốt";
  if (norm === "dang_sua" || norm === "sua" || norm === "repair") {
    return "Đang sửa";
  }
  if (norm === "hong" || norm === "broken") return "Hỏng";
  if (DEVICE_STATUSES.includes(raw as DeviceStatus)) {
    return raw as DeviceStatus;
  }
  return null;
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { error: "Vui lòng chọn file Excel (.xlsx, .xls) hoặc CSV." },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const workbook = XLSX.read(Buffer.from(arrayBuffer), {
      type: "buffer",
      raw: false,
    });

    const firstSheetName = workbook.SheetNames[0];
    if (!firstSheetName) {
      return NextResponse.json(
        { error: "File không có dữ liệu." },
        { status: 400 }
      );
    }

    const sheet = workbook.Sheets[firstSheetName];
    const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
      defval: "",
      raw: false,
    });

    if (rawRows.length === 0) {
      return NextResponse.json(
        { error: "File không có dòng dữ liệu nào." },
        { status: 400 }
      );
    }

    const db = await getDb();
    const [projRs, codeRs] = await Promise.all([
      db.execute("SELECT id, name, is_warehouse FROM projects"),
      db.execute("SELECT LOWER(code) as code FROM devices"),
    ]);

    const projects = rowsAs<{
      id: number;
      name: string;
      is_warehouse: number;
    }>(projRs);

    const warehouse = projects.find((p) => Number(p.is_warehouse) === 1);
    const projectMap = new Map<string, number>();
    for (const p of projects) {
      projectMap.set(p.name.trim().toLowerCase(), Number(p.id));
    }

    const existingCodes = new Set(
      rowsAs<{ code: string }>(codeRs).map((r) => r.code)
    );

    const seenInFile = new Set<string>();
    const errors: ImportRowError[] = [];
    const validItems: {
      code: string;
      name: string;
      category: string;
      brand_model: string;
      serial_number: string;
      purchase_date: string;
      status: DeviceStatus;
      project_id: number;
      notes: string;
    }[] = [];

    rawRows.forEach((rawRow, idx) => {
      const excelRow = idx + 2;
      const normalized: Record<string, string> = {};
      for (const [k, v] of Object.entries(rawRow)) {
        normalized[normalizeHeader(k)] = String(v ?? "").trim();
      }

      const hasAnyValue = Object.values(normalized).some((v) => v !== "");
      if (!hasAnyValue) return;

      const rowErrors: string[] = [];

      const code = getField(normalized, ["ma_thiet_bi", "ma_tb", "ma", "code"]);
      const name = getField(normalized, ["ten_thiet_bi", "ten_tb", "ten", "name"]);
      const category = getField(normalized, ["loai", "loai_thiet_bi", "category"]);
      const brand_model = getField(normalized, [
        "hang_model",
        "hang",
        "model",
        "brand_model",
      ]);
      const serial_number = getField(normalized, [
        "so_serial",
        "serial",
        "serial_number",
        "s_n",
      ]);
      const rawDate = getField(normalized, ["ngay_mua", "purchase_date"]);
      const rawStatus = getField(normalized, ["tinh_trang", "trang_thai", "status"]);
      const rawLocation = getField(normalized, [
        "vi_tri_hien_tai",
        "vi_tri",
        "du_an",
        "project",
      ]);
      const notes = getField(normalized, ["ghi_chu", "notes", "note"]);

      if (!code) rowErrors.push("Thiếu Mã thiết bị");
      if (!name) rowErrors.push("Thiếu Tên thiết bị");
      if (!category) rowErrors.push("Thiếu Loại thiết bị");

      if (code) {
        const lowerCode = code.toLowerCase();
        if (existingCodes.has(lowerCode)) {
          rowErrors.push(`Mã "${code}" đã tồn tại trong hệ thống`);
        } else if (seenInFile.has(lowerCode)) {
          rowErrors.push(`Mã "${code}" bị trùng lặp trong file`);
        } else {
          seenInFile.add(lowerCode);
        }
      }

      const parsedDate = parseDate(rawDate);
      if (!parsedDate.valid) {
        rowErrors.push(
          `Ngày mua "${rawDate}" không hợp lệ (dùng YYYY-MM-DD hoặc DD/MM/YYYY)`
        );
      }

      const status = normalizeStatus(rawStatus);
      if (!status) {
        rowErrors.push(
          `Tình trạng "${rawStatus}" không hợp lệ (chỉ nhận: Tốt, Đang sửa, Hỏng)`
        );
      }

      let projectId = Number(warehouse?.id ?? 0);
      if (rawLocation) {
        const matched = projectMap.get(rawLocation.toLowerCase());
        if (!matched) {
          rowErrors.push(
            `Vị trí / dự án "${rawLocation}" chưa có trong hệ thống`
          );
        } else {
          projectId = matched;
        }
      }

      if (rowErrors.length > 0) {
        errors.push({ row: excelRow, message: rowErrors.join("; ") });
      } else {
        validItems.push({
          code,
          name,
          category,
          brand_model,
          serial_number,
          purchase_date: parsedDate.value,
          status: status!,
          project_id: projectId,
          notes,
        });
      }
    });

    if (errors.length > 0) {
      return NextResponse.json(
        {
          error: `Phát hiện ${errors.length} dòng bị lỗi dữ liệu. Vui lòng kiểm tra và sửa lại file.`,
          errors,
        },
        { status: 400 }
      );
    }

    if (validItems.length === 0) {
      return NextResponse.json(
        { error: "Không tìm thấy dòng dữ liệu hợp lệ nào trong file." },
        { status: 400 }
      );
    }

    const today = new Date().toISOString().slice(0, 10);
    const stmts: { sql: string; args: (string | number)[] }[] = [];

    for (const item of validItems) {
      stmts.push({
        sql: `INSERT INTO devices (
                code, name, category, brand_model, serial_number,
                purchase_date, status, project_id, notes
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          item.code,
          item.name,
          item.category,
          item.brand_model,
          item.serial_number,
          item.purchase_date,
          item.status,
          item.project_id,
          item.notes,
        ],
      });
      stmts.push({
        sql: `INSERT INTO transfers (device_id, from_project_id, to_project_id, transfer_date, receiver, notes)
              VALUES ((SELECT id FROM devices WHERE code = ?), NULL, ?, ?, '', 'Nhập từ file Excel')`,
        args: [item.code, item.project_id, item.purchase_date || today],
      });
    }

    await db.batch(stmts, "write");

    return NextResponse.json({
      ok: true,
      imported: validItems.length,
    });
  } catch (err) {
    console.error("POST /api/devices/import error:", err);
    return NextResponse.json(
      { error: "Không thể đọc file. Vui lòng kiểm tra định dạng Excel/CSV." },
      { status: 500 }
    );
  }
}
