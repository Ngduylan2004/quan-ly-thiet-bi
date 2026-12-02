"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeftRight,
  ArrowRight,
  CheckCircle2,
  FolderKanban,
  MapPin,
  MonitorSmartphone,
  Warehouse,
  Wrench,
} from "lucide-react";
import type { DashboardStats } from "@/types";

function formatDateVN(dateStr: string): string {
  if (!dateStr) return "—";
  const parts = dateStr.split("-");
  if (parts.length !== 3) return dateStr;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export default function DashboardView() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/dashboard")
      .then((res) => res.json().then((json) => ({ ok: res.ok, json })))
      .then(({ ok, json }) => {
        if (!ok) {
          setError(json.error || "Không thể tải tổng quan.");
        } else {
          setStats(json.data);
        }
        setLoading(false);
      })
      .catch(() => {
        setError("Không thể kết nối máy chủ.");
        setLoading(false);
      });
  }, []);

  if (loading) {
    return (
      <div className="rounded-xl bg-white border border-slate-200 p-12 text-center text-sm text-slate-400">
        Đang tải dữ liệu tổng quan...
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="rounded-xl bg-rose-50 border border-rose-200 p-4 text-sm text-rose-700">
        {error || "Không có dữ liệu."}
      </div>
    );
  }

  const countGood =
    stats.by_status.find((s) => s.status === "Tốt")?.count ?? 0;
  const countRepair =
    stats.by_status.find((s) => s.status === "Đang sửa")?.count ?? 0;
  const countBroken =
    stats.by_status.find((s) => s.status === "Hỏng")?.count ?? 0;

  const maxCategory = Math.max(
    1,
    ...stats.by_category.map((c) => c.count)
  );
  const maxProject = Math.max(1, ...stats.by_project.map((p) => p.count));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
            Tổng quan thiết bị
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Thống kê nhanh số lượng thiết bị theo tình trạng, loại, dự án và các
            lượt luân chuyển gần đây.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/transfers"
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-blue-700 shadow-sm transition"
          >
            <ArrowLeftRight className="h-4 w-4" />
            Luân chuyển
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition"
          >
            Danh sách thiết bị
          </Link>
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-xl bg-white border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              Tổng thiết bị
            </span>
            <div className="h-8 w-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <MonitorSmartphone className="h-4 w-4" />
            </div>
          </div>
          <p className="text-2xl sm:text-3xl font-bold text-slate-900 mt-2">
            {stats.total_devices}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Tại Kho &amp; {stats.total_projects} dự án
          </p>
        </div>

        <div className="rounded-xl bg-white border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Tốt</span>
            <div className="h-8 w-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="h-4 w-4" />
            </div>
          </div>
          <p className="text-2xl sm:text-3xl font-bold text-emerald-700 mt-2">
            {countGood}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {stats.total_devices > 0
              ? `${Math.round((countGood / stats.total_devices) * 100)}% tổng số`
              : "0%"}
          </p>
        </div>

        <div className="rounded-xl bg-white border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Đang sửa</span>
            <div className="h-8 w-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <Wrench className="h-4 w-4" />
            </div>
          </div>
          <p className="text-2xl sm:text-3xl font-bold text-amber-700 mt-2">
            {countRepair}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {stats.total_devices > 0
              ? `${Math.round((countRepair / stats.total_devices) * 100)}% tổng số`
              : "0%"}
          </p>
        </div>

        <div className="rounded-xl bg-white border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Hỏng</span>
            <div className="h-8 w-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
              <AlertTriangle className="h-4 w-4" />
            </div>
          </div>
          <p className="text-2xl sm:text-3xl font-bold text-rose-700 mt-2">
            {countBroken}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {stats.total_devices > 0
              ? `${Math.round((countBroken / stats.total_devices) * 100)}% tổng số`
              : "0%"}
          </p>
        </div>
      </div>

      {/* Breakdowns: By Category & By Project */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* By category */}
        <div className="rounded-xl bg-white border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-slate-900">
              Thiết bị theo loại
            </h2>
            <span className="text-xs text-slate-400">
              {stats.by_category.length} loại
            </span>
          </div>

          {stats.by_category.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">
              Chưa có thiết bị nào.
            </p>
          ) : (
            <div className="space-y-3">
              {stats.by_category.map((item) => {
                const pct = Math.round((item.count / maxCategory) * 100);
                return (
                  <div key={item.category} className="space-y-1">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium text-slate-700">
                        {item.category}
                      </span>
                      <span className="font-semibold text-slate-900">
                        {item.count}
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-blue-600 transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* By project */}
        <div className="rounded-xl bg-white border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-slate-900">
              Thiết bị theo Kho / Dự án
            </h2>
            <Link
              href="/projects"
              className="text-xs font-medium text-blue-600 hover:underline inline-flex items-center gap-1"
            >
              <FolderKanban className="h-3.5 w-3.5" />
              Xem dự án
            </Link>
          </div>

          <div className="space-y-3">
            {stats.by_project.map((proj) => {
              const pct = Math.round((proj.count / maxProject) * 100);
              return (
                <div key={proj.id} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span className="inline-flex items-center gap-1.5 font-medium text-slate-700 min-w-0">
                      {proj.is_warehouse ? (
                        <Warehouse className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                      ) : (
                        <MapPin className="h-3.5 w-3.5 text-blue-500 shrink-0" />
                      )}
                      <span className="truncate">{proj.name}</span>
                    </span>
                    <span className="font-semibold text-slate-900 shrink-0">
                      {proj.count}
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        proj.is_warehouse ? "bg-slate-500" : "bg-emerald-500"
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Recent transfers */}
      <div className="rounded-xl bg-white border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">
            Luân chuyển gần đây
          </h2>
          <Link
            href="/transfers"
            className="text-xs font-medium text-blue-600 hover:underline"
          >
            Xem tất cả →
          </Link>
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
              {stats.recent_transfers.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-8 text-center text-slate-500"
                  >
                    Chưa có hoạt động luân chuyển nào.
                  </td>
                </tr>
              ) : (
                stats.recent_transfers.map((t) => (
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
          {stats.recent_transfers.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Chưa có hoạt động luân chuyển nào.
            </div>
          ) : (
            stats.recent_transfers.map((t) => (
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
