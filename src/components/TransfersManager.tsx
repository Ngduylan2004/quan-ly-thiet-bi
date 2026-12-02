"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  ArrowLeftRight,
  CheckCircle2,
  CheckSquare,
  MapPin,
  Search,
  Square,
  Warehouse,
} from "lucide-react";
import type { Device, Project, TransferRecord } from "@/types";
import StatusBadge from "./StatusBadge";

function formatDateVN(dateStr: string): string {
  if (!dateStr) return "—";
  const parts = dateStr.split("-");
  if (parts.length !== 3) return dateStr;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export default function TransfersManager() {
  const [devices, setDevices] = useState<Device[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [transfers, setTransfers] = useState<TransferRecord[]>([]);
  const [loading, setLoading] = useState(true);

  // Device picker filters
  const [searchDevice, setSearchDevice] = useState("");
  const [sourceFilter, setSourceFilter] = useState("");
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  // Transfer form
  const [toProjectId, setToProjectId] = useState<string>("");
  const [transferDate, setTransferDate] = useState<string>(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [receiver, setReceiver] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [toast, setToast] = useState("");

  // History search
  const [historySearch, setHistorySearch] = useState("");

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [devRes, projRes, transRes] = await Promise.all([
        fetch("/api/devices?sort_by=code&sort_dir=asc"),
        fetch("/api/projects"),
        fetch("/api/transfers?limit=100"),
      ]);
      if (devRes.ok) {
        const j = await devRes.json();
        setDevices(j.data || []);
      }
      if (projRes.ok) {
        const j = await projRes.json();
        setProjects(j.data || []);
      }
      if (transRes.ok) {
        const j = await transRes.json();
        setTransfers(j.data || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const filteredDevices = useMemo(() => {
    const q = searchDevice.trim().toLowerCase();
    return devices.filter((d) => {
      if (sourceFilter && String(d.project_id) !== sourceFilter) return false;
      if (!q) return true;
      return (
        d.code.toLowerCase().includes(q) ||
        d.name.toLowerCase().includes(q) ||
        d.category.toLowerCase().includes(q) ||
        (d.project_name || "").toLowerCase().includes(q)
      );
    });
  }, [devices, searchDevice, sourceFilter]);

  const filteredTransfers = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    if (!q) return transfers;
    return transfers.filter(
      (t) =>
        t.device_code.toLowerCase().includes(q) ||
        t.device_name.toLowerCase().includes(q) ||
        (t.from_project_name || "").toLowerCase().includes(q) ||
        t.to_project_name.toLowerCase().includes(q) ||
        t.receiver.toLowerCase().includes(q) ||
        t.notes.toLowerCase().includes(q)
    );
  }, [transfers, historySearch]);

  function toggleDevice(id: number) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  const allFilteredSelected =
    filteredDevices.length > 0 &&
    filteredDevices.every((d) => selectedIds.includes(d.id));

  function toggleSelectAllFiltered() {
    if (allFilteredSelected) {
      const filteredSet = new Set(filteredDevices.map((d) => d.id));
      setSelectedIds((prev) => prev.filter((id) => !filteredSet.has(id)));
    } else {
      setSelectedIds((prev) =>
        Array.from(new Set([...prev, ...filteredDevices.map((d) => d.id)]))
      );
    }
  }

  async function handleSubmitTransfer(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");

    if (selectedIds.length === 0) {
      setFormError("Vui lòng chọn ít nhất một thiết bị.");
      return;
    }
    if (!toProjectId) {
      setFormError("Vui lòng chọn nơi chuyển đến.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/transfers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          device_ids: selectedIds,
          to_project_id: Number(toProjectId),
          transfer_date: transferDate,
          receiver: receiver.trim(),
          notes: notes.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFormError(json.error || "Luân chuyển thất bại.");
        setSubmitting(false);
        return;
      }

      const skipNote =
        json.skipped > 0
          ? ` (bỏ qua ${json.skipped} thiết bị đã ở sẵn vị trí này)`
          : "";
      setToast(
        `Đã luân chuyển ${json.transferred} thiết bị đến "${json.destination}"${skipNote}.`
      );
      setSelectedIds([]);
      setReceiver("");
      setNotes("");
      setSubmitting(false);
      fetchAll();
    } catch {
      setFormError("Không thể kết nối máy chủ.");
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-medium text-white shadow-lg">
          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
          Luân chuyển thiết bị
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          Chọn một hoặc nhiều thiết bị, chọn nơi chuyển đến và xác nhận — vị trí
          sẽ được cập nhật ngay lập tức.
        </p>
      </div>

      {/* Main transfer workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Select devices */}
        <div className="lg:col-span-7 rounded-xl bg-white border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-4 py-3.5 border-b border-slate-200 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-slate-900">
                1. Chọn thiết bị
              </span>
              {selectedIds.length > 0 && (
                <span className="rounded-full bg-blue-600 px-2.5 py-0.5 text-xs font-semibold text-white">
                  Đã chọn {selectedIds.length}
                </span>
              )}
            </div>
            {selectedIds.length > 0 && (
              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className="text-xs font-medium text-slate-500 hover:text-rose-600 cursor-pointer self-start sm:self-auto"
              >
                Bỏ chọn tất cả
              </button>
            )}
          </div>

          <div className="p-3 border-b border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="relative">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchDevice}
                onChange={(e) => setSearchDevice(e.target.value)}
                placeholder="Tìm mã, tên thiết bị..."
                className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-1.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
            <select
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              <option value="">Tất cả vị trí hiện tại</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.is_warehouse ? "Kho" : p.name}
                </option>
              ))}
            </select>
          </div>

          {/* Select all bar */}
          <div className="px-4 py-2 bg-slate-50 border-b border-slate-100 flex items-center justify-between text-xs text-slate-600">
            <button
              type="button"
              onClick={toggleSelectAllFiltered}
              className="inline-flex items-center gap-2 font-medium hover:text-slate-900 cursor-pointer"
            >
              {allFilteredSelected ? (
                <CheckSquare className="h-4 w-4 text-blue-600" />
              ) : (
                <Square className="h-4 w-4 text-slate-400" />
              )}
              Chọn tất cả ({filteredDevices.length} thiết bị)
            </button>
          </div>

          <div className="max-h-[380px] overflow-y-auto divide-y divide-slate-100">
            {loading ? (
              <div className="p-8 text-center text-sm text-slate-400">
                Đang tải thiết bị...
              </div>
            ) : filteredDevices.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                Không có thiết bị phù hợp.
              </div>
            ) : (
              filteredDevices.map((d) => {
                const checked = selectedIds.includes(d.id);
                return (
                  <div
                    key={d.id}
                    onClick={() => toggleDevice(d.id)}
                    className={`px-4 py-3 flex items-center justify-between gap-3 cursor-pointer transition ${
                      checked ? "bg-blue-50/70" : "hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {checked ? (
                        <CheckSquare className="h-4 w-4 text-blue-600 shrink-0" />
                      ) : (
                        <Square className="h-4 w-4 text-slate-300 shrink-0" />
                      )}
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-semibold text-blue-700">
                            {d.code}
                          </span>
                          <span className="text-sm font-medium text-slate-900 truncate">
                            {d.name}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 mt-0.5 text-xs text-slate-500">
                          <span>{d.category}</span>
                          <span>•</span>
                          <span className="inline-flex items-center gap-1 text-slate-700">
                            {d.is_warehouse ? (
                              <Warehouse className="h-3 w-3 text-slate-400" />
                            ) : (
                              <MapPin className="h-3 w-3 text-blue-500" />
                            )}
                            {d.project_name}
                          </span>
                        </div>
                      </div>
                    </div>
                    <StatusBadge status={d.status} />
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Transfer form */}
        <form
          onSubmit={handleSubmitTransfer}
          className="lg:col-span-5 rounded-xl bg-white border border-slate-200 shadow-sm p-5 space-y-4"
        >
          <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
            <ArrowLeftRight className="h-4 w-4 text-blue-600" />
            <h2 className="text-sm font-semibold text-slate-900">
              2. Thông tin nơi chuyển đến
            </h2>
          </div>

          {formError && (
            <div className="rounded-lg bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-sm text-rose-700">
              {formError}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Chuyển đến (Kho / Dự án) <span className="text-rose-500">*</span>
            </label>
            <select
              value={toProjectId}
              onChange={(e) => setToProjectId(e.target.value)}
              required
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              <option value="">-- Chọn vị trí đích --</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.is_warehouse ? "Kho (mặc định)" : p.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Ngày luân chuyển <span className="text-rose-500">*</span>
              </label>
              <input
                type="date"
                value={transferDate}
                onChange={(e) => setTransferDate(e.target.value)}
                required
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Người nhận
              </label>
              <input
                type="text"
                value={receiver}
                onChange={(e) => setReceiver(e.target.value)}
                placeholder="VD: Nguyễn Văn B"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Ghi chú
            </label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Lý do chuyển, tình trạng bàn giao, phụ kiện đi kèm..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>

          <button
            type="submit"
            disabled={submitting || selectedIds.length === 0}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition cursor-pointer"
          >
            <ArrowLeftRight className="h-4 w-4" />
            {submitting
              ? "Đang xử lý..."
              : `Xác nhận luân chuyển (${selectedIds.length} thiết bị)`}
          </button>
        </form>
      </div>

      {/* Recent transfers history */}
      <div className="rounded-xl bg-white border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Lịch sử luân chuyển gần đây
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Hiển thị {filteredTransfers.length} lượt luân chuyển mới nhất
            </p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={historySearch}
              onChange={(e) => setHistorySearch(e.target.value)}
              placeholder="Lọc lịch sử..."
              className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-1.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>
        </div>

        {/* Desktop table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="px-4 py-3 whitespace-nowrap">Ngày</th>
                <th className="px-4 py-3 whitespace-nowrap">Thiết bị</th>
                <th className="px-4 py-3 whitespace-nowrap">Luân chuyển</th>
                <th className="px-4 py-3 whitespace-nowrap">Người nhận</th>
                <th className="px-4 py-3 whitespace-nowrap">Ghi chú</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredTransfers.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-10 text-center text-slate-500"
                  >
                    Chưa có lịch sử luân chuyển.
                  </td>
                </tr>
              ) : (
                filteredTransfers.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                      {formatDateVN(t.transfer_date)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="font-mono text-xs font-semibold text-blue-700 mr-2">
                        {t.device_code}
                      </span>
                      <span className="font-medium text-slate-900">
                        {t.device_name}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="inline-flex items-center gap-1.5 flex-wrap text-xs">
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-slate-600">
                          {t.from_project_name || "Nhập mới"}
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                        <span className="rounded bg-blue-50 px-2 py-0.5 font-medium text-blue-700">
                          {t.to_project_name}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-700 whitespace-nowrap">
                      {t.receiver || "—"}
                    </td>
                    <td className="px-4 py-3 text-slate-500 max-w-xs truncate">
                      <span title={t.notes || ""}>{t.notes || "—"}</span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile cards */}
        <div className="md:hidden divide-y divide-slate-100">
          {filteredTransfers.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Chưa có lịch sử luân chuyển.
            </div>
          ) : (
            filteredTransfers.map((t) => (
              <div key={t.id} className="p-4 space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono font-semibold text-blue-700">
                    {t.device_code}
                  </span>
                  <span className="text-slate-500">
                    {formatDateVN(t.transfer_date)}
                  </span>
                </div>
                <p className="text-sm font-semibold text-slate-900">
                  {t.device_name}
                </p>
                <div className="flex items-center gap-1.5 flex-wrap text-xs">
                  <span className="rounded bg-slate-100 px-2 py-0.5 text-slate-600">
                    {t.from_project_name || "Nhập mới"}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  <span className="rounded bg-blue-50 px-2 py-0.5 font-medium text-blue-700">
                    {t.to_project_name}
                  </span>
                </div>
                {(t.receiver || t.notes) && (
                  <div className="text-xs text-slate-500 space-y-0.5 pt-0.5">
                    {t.receiver && (
                      <p>
                        <span className="text-slate-400">Người nhận: </span>
                        <span className="text-slate-700">{t.receiver}</span>
                      </p>
                    )}
                    {t.notes && <p className="italic">“{t.notes}”</p>}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
