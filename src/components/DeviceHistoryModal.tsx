"use client";

import { useEffect, useState } from "react";
import { Calendar, Clock, MapPin, User, Warehouse, X } from "lucide-react";
import type { Device, DeviceHistoryItem } from "@/types";

interface DeviceHistoryModalProps {
  device: Device | null;
  onClose: () => void;
}

function formatDateVN(dateStr: string | null): string {
  if (!dateStr) return "Hiện tại";
  const parts = dateStr.split("-");
  if (parts.length !== 3) return dateStr;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export default function DeviceHistoryModal({
  device,
  onClose,
}: DeviceHistoryModalProps) {
  const [history, setHistory] = useState<DeviceHistoryItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!device) return;
    let active = true;
    setLoading(true);
    setError("");

    fetch(`/api/devices/${device.id}/history`)
      .then((res) => res.json().then((json) => ({ ok: res.ok, json })))
      .then(({ ok, json }) => {
        if (!active) return;
        if (!ok) {
          setError(json.error || "Không thể tải lịch sử.");
        } else {
          setHistory(json.data?.history || []);
        }
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setError("Không thể kết nối máy chủ.");
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [device]);

  if (!device) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg bg-white rounded-t-2xl sm:rounded-2xl shadow-xl border border-slate-200 max-h-[88vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-slate-200 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-blue-600 shrink-0" />
              <h2 className="text-base font-semibold text-slate-900 truncate">
                Lịch sử luân chuyển
              </h2>
            </div>
            <p className="text-xs text-slate-500 mt-0.5 truncate">
              <span className="font-mono font-semibold text-blue-700">
                {device.code}
              </span>{" "}
              — {device.name}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="overflow-y-auto px-5 py-4">
          {loading ? (
            <div className="py-10 text-center text-sm text-slate-400">
              Đang tải lịch sử...
            </div>
          ) : error ? (
            <div className="rounded-lg bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-sm text-rose-700">
              {error}
            </div>
          ) : history.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500">
              Chưa có lịch sử luân chuyển cho thiết bị này.
            </div>
          ) : (
            <ol className="relative border-l-2 border-slate-200 ml-3 space-y-5">
              {history.map((item, idx) => {
                const isCurrent = item.to_date === null;
                return (
                  <li key={item.id} className="ml-5">
                    <span
                      className={`absolute -left-[9px] flex h-4 w-4 items-center justify-center rounded-full ring-4 ring-white ${
                        isCurrent ? "bg-blue-600" : "bg-slate-300"
                      }`}
                    />
                    <div
                      className={`rounded-xl border p-3.5 ${
                        isCurrent
                          ? "bg-blue-50/60 border-blue-200"
                          : "bg-white border-slate-200"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                          {item.is_warehouse ? (
                            <Warehouse className="h-4 w-4 text-slate-500" />
                          ) : (
                            <MapPin className="h-4 w-4 text-blue-600" />
                          )}
                          {item.project_name}
                        </span>
                        {isCurrent && idx === 0 && (
                          <span className="text-[11px] font-semibold bg-blue-600 text-white px-2 py-0.5 rounded-full">
                            Đang ở đây
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 text-xs text-slate-600 mt-1.5">
                        <Calendar className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                        <span>
                          Từ <strong>{formatDateVN(item.from_date)}</strong> đến{" "}
                          <strong>{formatDateVN(item.to_date)}</strong>
                        </span>
                      </div>

                      {item.from_project_name && (
                        <p className="text-xs text-slate-500 mt-1">
                          Chuyển từ:{" "}
                          <span className="text-slate-700">
                            {item.from_project_name}
                          </span>
                        </p>
                      )}

                      {item.receiver && (
                        <div className="flex items-center gap-1.5 text-xs text-slate-600 mt-1">
                          <User className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                          <span>Người nhận: {item.receiver}</span>
                        </div>
                      )}

                      {item.notes && (
                        <p className="text-xs text-slate-500 mt-1.5 italic">
                          “{item.notes}”
                        </p>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </div>
      </div>
    </div>
  );
}
