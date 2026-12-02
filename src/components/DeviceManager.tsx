"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  CheckCircle2,
  Clock,
  Download,
  MapPin,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Upload,
  Warehouse,
} from "lucide-react";
import { DEVICE_STATUSES, type Device, type Project } from "@/types";
import StatusBadge from "./StatusBadge";
import DeviceFormModal from "./DeviceFormModal";
import DeleteConfirmModal from "./DeleteConfirmModal";
import DeviceHistoryModal from "./DeviceHistoryModal";
import ImportExcelModal from "./ImportExcelModal";

type SortColumn =
  | "code"
  | "name"
  | "category"
  | "brand_model"
  | "purchase_date"
  | "status"
  | "project_name";

function formatDateVN(dateStr: string): string {
  if (!dateStr) return "—";
  const parts = dateStr.split("-");
  if (parts.length !== 3) return dateStr;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export default function DeviceManager() {
  const [devices, setDevices] = useState<Device[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Filters & sorting
  const [searchInput, setSearchInput] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [projectFilter, setProjectFilter] = useState("");
  const [sortBy, setSortBy] = useState<SortColumn>("code");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");

  // Modals & toast
  const [formOpen, setFormOpen] = useState(false);
  const [editingDevice, setEditingDevice] = useState<Device | null>(null);
  const [deletingDevice, setDeletingDevice] = useState<Device | null>(null);
  const [historyDevice, setHistoryDevice] = useState<Device | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [toast, setToast] = useState<string>("");

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchInput);
    }, 200);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  const fetchProjects = useCallback(async () => {
    try {
      const res = await fetch("/api/projects");
      if (res.ok) {
        const json = await res.json();
        setProjects(json.data || []);
      }
    } catch {
      // ignore
    }
  }, []);

  const fetchDevices = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      if (debouncedQuery) params.set("q", debouncedQuery);
      if (categoryFilter) params.set("category", categoryFilter);
      if (statusFilter) params.set("status", statusFilter);
      if (projectFilter) params.set("project_id", projectFilter);
      params.set("sort_by", sortBy);
      params.set("sort_dir", sortDir);

      const res = await fetch(`/api/devices?${params.toString()}`);
      if (!res.ok) {
        throw new Error("Không thể tải danh sách thiết bị.");
      }
      const json = await res.json();
      setDevices(json.data || []);
      setCategories(json.categories || []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Lỗi tải danh sách thiết bị."
      );
    } finally {
      setLoading(false);
    }
  }, [
    debouncedQuery,
    categoryFilter,
    statusFilter,
    projectFilter,
    sortBy,
    sortDir,
  ]);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  useEffect(() => {
    fetchDevices();
  }, [fetchDevices]);

  function handleSort(col: SortColumn) {
    if (sortBy === col) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(col);
      setSortDir("asc");
    }
  }

  function renderSortIcon(col: SortColumn) {
    if (sortBy !== col) {
      return <ArrowUpDown className="h-3.5 w-3.5 text-slate-400 shrink-0" />;
    }
    return sortDir === "asc" ? (
      <ArrowUp className="h-3.5 w-3.5 text-blue-600 shrink-0" />
    ) : (
      <ArrowDown className="h-3.5 w-3.5 text-blue-600 shrink-0" />
    );
  }

  const hasActiveFilters = Boolean(
    searchInput || categoryFilter || statusFilter || projectFilter
  );

  function resetFilters() {
    setSearchInput("");
    setDebouncedQuery("");
    setCategoryFilter("");
    setStatusFilter("");
    setProjectFilter("");
  }

  function getExportUrl() {
    const params = new URLSearchParams();
    if (debouncedQuery) params.set("q", debouncedQuery);
    if (categoryFilter) params.set("category", categoryFilter);
    if (statusFilter) params.set("status", statusFilter);
    if (projectFilter) params.set("project_id", projectFilter);
    const qs = params.toString();
    return qs ? `/api/devices/export?${qs}` : "/api/devices/export";
  }

  const countGood = devices.filter((d) => d.status === "Tốt").length;
  const countRepair = devices.filter((d) => d.status === "Đang sửa").length;
  const countBroken = devices.filter((d) => d.status === "Hỏng").length;

  return (
    <div className="space-y-4">
      {/* Toast notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-medium text-white shadow-lg">
          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Header row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
            Danh sách thiết bị
          </h1>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm text-slate-500 mt-1">
            <span>
              Hiển thị{" "}
              <strong className="text-slate-800">{devices.length}</strong> thiết
              bị
            </span>
            <span className="text-slate-300">•</span>
            <span className="text-emerald-700 font-medium">
              Tốt: {countGood}
            </span>
            <span className="text-amber-700 font-medium">
              Đang sửa: {countRepair}
            </span>
            <span className="text-rose-700 font-medium">
              Hỏng: {countBroken}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setImportOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition cursor-pointer"
          >
            <Upload className="h-4 w-4 text-emerald-600" />
            <span>Nhập Excel</span>
          </button>

          <a
            href={getExportUrl()}
            download
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition"
          >
            <Download className="h-4 w-4 text-blue-600" />
            <span>Xuất Excel</span>
          </a>

          <button
            type="button"
            onClick={() => {
              setEditingDevice(null);
              setFormOpen(true);
            }}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 shadow-sm transition cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Thêm thiết bị
          </button>
        </div>
      </div>

      {/* Filter bar */}
      <div className="rounded-xl bg-white border border-slate-200 p-3 sm:p-4 shadow-sm space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5">
          <div className="relative sm:col-span-2 lg:col-span-4">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Tìm mã, tên, hãng/model, serial, ghi chú..."
              className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>

          <div className="lg:col-span-2">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Lọc theo loại"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              <option value="">Tất cả loại</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Lọc theo tình trạng"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              <option value="">Tất cả tình trạng</option>
              {DEVICE_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2 lg:col-span-3">
            <select
              value={projectFilter}
              onChange={(e) => setProjectFilter(e.target.value)}
              aria-label="Lọc theo vị trí hoặc dự án"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              <option value="">Tất cả vị trí / dự án</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.is_warehouse ? "Kho" : p.name}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-1 flex items-center">
            <button
              type="button"
              onClick={resetFilters}
              disabled={!hasActiveFilters}
              title="Xóa bộ lọc"
              className="w-full inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              <span className="lg:hidden">Xóa lọc</span>
            </button>
          </div>
        </div>

        {/* Mobile sort selector */}
        <div className="flex md:hidden items-center gap-2 pt-1 border-t border-slate-100">
          <span className="text-xs text-slate-500 shrink-0">Sắp xếp:</span>
          <select
            value={`${sortBy}:${sortDir}`}
            onChange={(e) => {
              const [col, dir] = e.target.value.split(":") as [
                SortColumn,
                "asc" | "desc"
              ];
              setSortBy(col);
              setSortDir(dir);
            }}
            className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-700"
          >
            <option value="code:asc">Mã thiết bị (A → Z)</option>
            <option value="code:desc">Mã thiết bị (Z → A)</option>
            <option value="name:asc">Tên thiết bị (A → Z)</option>
            <option value="project_name:asc">Vị trí / Dự án (A → Z)</option>
            <option value="status:asc">Tình trạng</option>
            <option value="purchase_date:desc">Ngày mua (Mới nhất)</option>
            <option value="purchase_date:asc">Ngày mua (Cũ nhất)</option>
          </select>
        </div>
      </div>

      {/* Error state */}
      {error && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Desktop Table */}
      <div className="hidden md:block rounded-xl bg-white border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="px-3.5 py-3 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => handleSort("code")}
                    className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer whitespace-nowrap"
                  >
                    Mã TB {renderSortIcon("code")}
                  </button>
                </th>
                <th className="px-3.5 py-3 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => handleSort("name")}
                    className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer whitespace-nowrap"
                  >
                    Tên thiết bị {renderSortIcon("name")}
                  </button>
                </th>
                <th className="px-3.5 py-3 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => handleSort("category")}
                    className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer whitespace-nowrap"
                  >
                    Loại {renderSortIcon("category")}
                  </button>
                </th>
                <th className="px-3.5 py-3 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => handleSort("brand_model")}
                    className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer whitespace-nowrap"
                  >
                    Hãng / Model {renderSortIcon("brand_model")}
                  </button>
                </th>
                <th className="px-3.5 py-3 whitespace-nowrap">Số serial</th>
                <th className="px-3.5 py-3 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => handleSort("purchase_date")}
                    className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer whitespace-nowrap"
                  >
                    Ngày mua {renderSortIcon("purchase_date")}
                  </button>
                </th>
                <th className="px-3.5 py-3 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => handleSort("status")}
                    className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer whitespace-nowrap"
                  >
                    Tình trạng {renderSortIcon("status")}
                  </button>
                </th>
                <th className="px-3.5 py-3 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => handleSort("project_name")}
                    className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer whitespace-nowrap"
                  >
                    Vị trí hiện tại {renderSortIcon("project_name")}
                  </button>
                </th>
                <th className="px-3.5 py-3 whitespace-nowrap">Ghi chú</th>
                <th className="px-3.5 py-3 text-right whitespace-nowrap">
                  Thao tác
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td
                    colSpan={10}
                    className="px-4 py-12 text-center text-slate-400"
                  >
                    Đang tải dữ liệu...
                  </td>
                </tr>
              ) : devices.length === 0 ? (
                <tr>
                  <td
                    colSpan={10}
                    className="px-4 py-12 text-center text-slate-500"
                  >
                    {hasActiveFilters
                      ? "Không tìm thấy thiết bị nào khớp với bộ lọc."
                      : 'Chưa có thiết bị nào. Bấm "Thêm thiết bị" để bắt đầu.'}
                  </td>
                </tr>
              ) : (
                devices.map((device) => (
                  <tr
                    key={device.id}
                    className="hover:bg-slate-50/80 transition-colors"
                  >
                    <td className="px-3.5 py-3 font-mono text-xs font-semibold text-blue-700 whitespace-nowrap">
                      {device.code}
                    </td>
                    <td className="px-3.5 py-3 font-medium text-slate-900 min-w-[160px]">
                      {device.name}
                    </td>
                    <td className="px-3.5 py-3 text-slate-600 whitespace-nowrap">
                      {device.category}
                    </td>
                    <td className="px-3.5 py-3 text-slate-600 min-w-[140px]">
                      {device.brand_model || "—"}
                    </td>
                    <td className="px-3.5 py-3 font-mono text-xs text-slate-500 whitespace-nowrap">
                      {device.serial_number || "—"}
                    </td>
                    <td className="px-3.5 py-3 text-slate-600 whitespace-nowrap">
                      {formatDateVN(device.purchase_date)}
                    </td>
                    <td className="px-3.5 py-3 whitespace-nowrap">
                      <StatusBadge status={device.status} />
                    </td>
                    <td className="px-3.5 py-3 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-md max-w-[220px] ${
                          device.is_warehouse
                            ? "bg-slate-100 text-slate-700"
                            : "bg-blue-50 text-blue-700"
                        }`}
                        title={device.project_name}
                      >
                        {device.is_warehouse ? (
                          <Warehouse className="h-3.5 w-3.5 shrink-0" />
                        ) : (
                          <MapPin className="h-3.5 w-3.5 shrink-0" />
                        )}
                        <span className="truncate">{device.project_name}</span>
                      </span>
                    </td>
                    <td className="px-3.5 py-3 text-slate-500 max-w-[180px] truncate">
                      <span title={device.notes || ""}>
                        {device.notes || "—"}
                      </span>
                    </td>
                    <td className="px-3.5 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-0.5">
                        <button
                          type="button"
                          onClick={() => setHistoryDevice(device)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition cursor-pointer"
                          title="Xem lịch sử luân chuyển"
                        >
                          <Clock className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingDevice(device);
                            setFormOpen(true);
                          }}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-blue-50 hover:text-blue-600 transition cursor-pointer"
                          title="Sửa thiết bị"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingDevice(device)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 transition cursor-pointer"
                          title="Xóa thiết bị"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Cards */}
      <div className="md:hidden space-y-3">
        {loading ? (
          <div className="rounded-xl bg-white border border-slate-200 p-8 text-center text-sm text-slate-400">
            Đang tải dữ liệu...
          </div>
        ) : devices.length === 0 ? (
          <div className="rounded-xl bg-white border border-slate-200 p-8 text-center text-sm text-slate-500">
            {hasActiveFilters
              ? "Không tìm thấy thiết bị nào khớp với bộ lọc."
              : "Chưa có thiết bị nào."}
          </div>
        ) : (
          devices.map((device) => (
            <div
              key={device.id}
              className="rounded-xl bg-white border border-slate-200 p-4 shadow-sm space-y-2.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-blue-700">
                      {device.code}
                    </span>
                    <span className="text-xs text-slate-400">•</span>
                    <span className="text-xs text-slate-600">
                      {device.category}
                    </span>
                  </div>
                  <h3 className="font-semibold text-slate-900 mt-0.5 truncate">
                    {device.name}
                  </h3>
                </div>
                <StatusBadge status={device.status} />
              </div>

              <div className="flex items-center gap-1.5 text-xs font-medium">
                <span
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-md ${
                    device.is_warehouse
                      ? "bg-slate-100 text-slate-700"
                      : "bg-blue-50 text-blue-700"
                  }`}
                >
                  {device.is_warehouse ? (
                    <Warehouse className="h-3.5 w-3.5 shrink-0" />
                  ) : (
                    <MapPin className="h-3.5 w-3.5 shrink-0" />
                  )}
                  {device.project_name}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs text-slate-600 pt-1">
                <div>
                  <span className="text-slate-400">Hãng/Model: </span>
                  {device.brand_model || "—"}
                </div>
                <div>
                  <span className="text-slate-400">Ngày mua: </span>
                  {formatDateVN(device.purchase_date)}
                </div>
                <div className="col-span-2">
                  <span className="text-slate-400">Serial: </span>
                  <span className="font-mono">
                    {device.serial_number || "—"}
                  </span>
                </div>
                {device.notes && (
                  <div className="col-span-2 text-slate-500">
                    <span className="text-slate-400">Ghi chú: </span>
                    {device.notes}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setHistoryDevice(device)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <Clock className="h-3.5 w-3.5" />
                  Lịch sử
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingDevice(device);
                    setFormOpen(true);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Sửa
                </button>
                <button
                  type="button"
                  onClick={() => setDeletingDevice(device)}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Xóa
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Add / Edit Modal */}
      <DeviceFormModal
        open={formOpen}
        device={editingDevice}
        projects={projects}
        existingCategories={categories}
        onClose={() => setFormOpen(false)}
        onSaved={(msg) => {
          setFormOpen(false);
          setToast(msg);
          fetchDevices();
          fetchProjects();
        }}
      />

      {/* Delete Modal */}
      <DeleteConfirmModal
        device={deletingDevice}
        onClose={() => setDeletingDevice(null)}
        onDeleted={(msg) => {
          setDeletingDevice(null);
          setToast(msg);
          fetchDevices();
          fetchProjects();
        }}
      />

      {/* History Modal */}
      <DeviceHistoryModal
        device={historyDevice}
        onClose={() => setHistoryDevice(null)}
      />

      {/* Import Excel Modal */}
      <ImportExcelModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImported={(msg) => {
          setImportOpen(false);
          setToast(msg);
          fetchDevices();
          fetchProjects();
        }}
      />
    </div>
  );
}
