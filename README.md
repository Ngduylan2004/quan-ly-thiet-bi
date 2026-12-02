# Quản lý thiết bị — 24HCV

Web app tiếng Việt đơn giản, nhanh gọn, tối ưu cho cả **máy tính và điện thoại**, dùng để quản lý thiết bị thay thế file Excel.

## Tính năng
- **Tổng quan (`/dashboard`):** Thống kê theo tình trạng, loại, Kho/dự án và danh sách luân chuyển gần đây.
- **Danh sách thiết bị (`/`):** Tìm kiếm nhanh, lọc theo loại / tình trạng / vị trí, sắp xếp cột, thêm / sửa / xóa, xem lịch sử từng thiết bị.
- **Dự án & Kho (`/projects`):** Quản lý Kho mặc định và các dự án; bấm vào dự án xem ngay thiết bị đang ở đó.
- **Luân chuyển (`/transfers`):** Chọn 1 hoặc nhiều thiết bị → chọn nơi chuyển đến → nhập ngày, người nhận, ghi chú → xác nhận là cập nhật ngay, tự lưu lịch sử (từ ngày nào đến ngày nào).
- **Nhập / Xuất Excel:** Xuất danh sách `.xlsx`, tải file mẫu `.xlsx`, nhập từ Excel/CSV có báo lỗi theo từng dòng.
- **Đăng nhập đơn giản:** Mật khẩu dùng chung (mặc định `admin123`), không cần phân quyền phức tạp.

## Chạy trên máy tính (Local)
```bash
npm install
npm run dev
```
Mở `http://localhost:3000` (mật khẩu mặc định: `admin123`).
Khi chạy local không cấu hình Turso, ứng dụng tự lưu dữ liệu vào file SQLite `data/quanlithietbi.db`.

## Deploy miễn phí lên Vercel + Turso (dùng chung cho cả công ty)
1. **Tạo database trên Turso (`turso.tech`):**
   - Đăng nhập bằng GitHub → **Create Database** (chọn Region: **Singapore**).
   - Lấy `TURSO_DATABASE_URL` và `TURSO_AUTH_TOKEN`.
2. **Đẩy code lên GitHub** (tạo repo **Private**).
3. **Deploy trên Vercel (`vercel.com`):**
   - **Add New → Project** → chọn repo GitHub vừa tạo.
   - Thêm 4 biến trong **Environment Variables**:
     - `TURSO_DATABASE_URL`
     - `TURSO_AUTH_TOKEN`
     - `APP_PASSWORD` (mật khẩu công ty, VD: `24HCV@ThietBi2026`)
     - `AUTH_SECRET` (chuỗi ngẫu nhiên 64 ký tự)
     - *(Tùy chọn)* `DISABLE_SEED=true` nếu muốn bắt đầu trống (chỉ có Kho mặc định).
   - Bấm **Deploy** là hoàn tất!
