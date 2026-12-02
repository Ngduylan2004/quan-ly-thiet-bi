import { NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { getDb, rowsAs } from "@/lib/db";

export async function GET() {
  try {
    const db = await getDb();
    const rs = await db.execute(
      "SELECT name FROM projects ORDER BY is_warehouse DESC, name ASC"
    );
    const projectNames = rowsAs<{ name: string }>(rs).map((p) => p.name);

    const sampleRows = [
      {
        "Mã thiết bị": "TB-101",
        "Tên thiết bị": "Laptop kỹ thuật mẫu",
        Loại: "Máy tính",
        "Hãng / Model": "Dell Latitude 5540",
        "Số serial": "SN-DEMO-001",
        "Ngày mua": "2025-01-15",
        "Tình trạng": "Tốt",
        "Vị trí hiện tại": "Kho",
        "Ghi chú": "Xóa dòng mẫu này trước khi nhập dữ liệu thật",
      },
      {
        "Mã thiết bị": "TB-102",
        "Tên thiết bị": "Máy in văn phòng mẫu",
        Loại: "Máy in",
        "Hãng / Model": "Canon LBP 2900",
        "Số serial": "SN-DEMO-002",
        "Ngày mua": "15/02/2025",
        "Tình trạng": "Đang sửa",
        "Vị trí hiện tại": projectNames[1] || "Kho",
        "Ghi chú": "Có thể nhập ngày dạng YYYY-MM-DD hoặc DD/MM/YYYY",
      },
    ];

    const wsData = XLSX.utils.json_to_sheet(sampleRows);
    wsData["!cols"] = [
      { wch: 14 },
      { wch: 28 },
      { wch: 16 },
      { wch: 24 },
      { wch: 18 },
      { wch: 14 },
      { wch: 14 },
      { wch: 30 },
      { wch: 42 },
    ];

    const guideRows = [
      { Cột: "Mã thiết bị", "Bắt buộc": "Có", "Ghi chú": "Không được trùng lặp" },
      { Cột: "Tên thiết bị", "Bắt buộc": "Có", "Ghi chú": "Tên mô tả thiết bị" },
      { Cột: "Loại", "Bắt buộc": "Có", "Ghi chú": "VD: Máy tính, Màn hình, Máy in, Máy scan..." },
      { Cột: "Hãng / Model", "Bắt buộc": "Không", "Ghi chú": "VD: Dell Latitude 5540" },
      { Cột: "Số serial", "Bắt buộc": "Không", "Ghi chú": "Số serial / S/N trên máy" },
      { Cột: "Ngày mua", "Bắt buộc": "Không", "Ghi chú": "Định dạng YYYY-MM-DD hoặc DD/MM/YYYY" },
      { Cột: "Tình trạng", "Bắt buộc": "Không", "Ghi chú": "Một trong: Tốt, Đang sửa, Hỏng (mặc định: Tốt)" },
      {
        Cột: "Vị trí hiện tại",
        "Bắt buộc": "Không",
        "Ghi chú": `Để trống sẽ vào Kho. Hiện có: ${projectNames.join(", ")}`,
      },
      { Cột: "Ghi chú", "Bắt buộc": "Không", "Ghi chú": "Ghi chú bổ sung" },
    ];
    const wsGuide = XLSX.utils.json_to_sheet(guideRows);
    wsGuide["!cols"] = [{ wch: 18 }, { wch: 12 }, { wch: 65 }];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, wsData, "Danh sách thiết bị");
    XLSX.utils.book_append_sheet(wb, wsGuide, "Hướng dẫn");

    const buffer = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="mau-nhap-thiet-bi.xlsx"`,
      },
    });
  } catch (err) {
    console.error("GET /api/devices/template error:", err);
    return NextResponse.json(
      { error: "Không thể tạo file mẫu." },
      { status: 500 }
    );
  }
}
