"use client";

import { useState } from "react";
import { AlertTriangle, X } from "lucide-react";
import type { Device } from "@/types";

interface DeleteConfirmModalProps {
  device: Device | null;
  onClose: () => void;
  onDeleted: (message: string) => void;
}

export default function DeleteConfirmModal({
  device,
  onClose,
  onDeleted,
}: DeleteConfirmModalProps) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  if (!device) return null;

  async function handleConfirm() {
    setDeleting(true);
    setError("");
    try {
      const res = await fetch(`/api/devices/${device!.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Không thể xóa thiết bị.");
        setDeleting(false);
        return;
      }
      setDeleting(false);
      onDeleted(`Đã xóa thiết bị "${device!.code} - ${device!.name}".`);
    } catch {
      setError("Không thể kết nối máy chủ.");
      setDeleting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl border border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="h-10 w-10 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Xóa thiết bị?
              </h3>
              <p className="text-sm text-slate-600 mt-1">
                Bạn có chắc muốn xóa thiết bị{" "}
                <span className="font-semibold text-slate-900">
                  {device.code} - {device.name}
                </span>
                ? Thao tác này không thể hoàn tác.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {error && (
          <div className="mt-3 rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-sm text-rose-700">
            {error}
          </div>
        )}

        <div className="mt-5 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={deleting}
            className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60 cursor-pointer"
          >
            {deleting ? "Đang xóa..." : "Xóa thiết bị"}
          </button>
        </div>
      </div>
    </div>
  );
}
