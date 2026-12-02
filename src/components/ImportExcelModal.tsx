"use client";

import { useRef, useState } from "react";
import {
  AlertCircle,
  Download,
  FileSpreadsheet,
  Upload,
  X,
} from "lucide-react";
import type { ImportRowError } from "@/types";

interface ImportExcelModalProps {
  open: boolean;
  onClose: () => void;
  onImported: (message: string) => void;
}

export default function ImportExcelModal({
  open,
  onClose,
  onImported,
}: ImportExcelModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [rowErrors, setRowErrors] = useState<ImportRowError[]>([]);

  if (!open) return null;

  function handleResetAndClose() {
    setSelectedFile(null);
    setError("");
    setRowErrors([]);
    onClose();
  }

  async function handleImport() {
    if (!selectedFile) {
      setError("Vui lòng chọn file Excel hoặc CSV.");
      return;
    }

    setUploading(true);
    setError("");
    setRowErrors([]);

    try {
      const formData = new FormData();
      formData.append("file", selectedFile);

      const res = await fetch("/api/devices/import", {
        method: "POST",
        body: formData,
      });
      const json = await res.json();

      if (!res.ok) {
        setError(json.error || "Nhập dữ liệu thất bại.");
        setRowErrors(Array.isArray(json.errors) ? json.errors : []);
        setUploading(false);
        return;
      }

      setUploading(false);
      setSelectedFile(null);
      setRowErrors([]);
      onImported(`Đã nhập thành công ${json.imported} thiết bị từ file.`);
    } catch {
      setError("Không thể kết nối máy chủ.");
      setUploading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 p-0 sm:p-4"
      onClick={handleResetAndClose}
    >
      <div
        className="w-full sm:max-w-xl bg-white rounded-t-2xl sm:rounded-2xl shadow-xl border border-slate-200 max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 shrink-0">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5 text-emerald-600" />
            <h2 className="text-lg font-semibold text-slate-900">
              Nhập thiết bị từ Excel / CSV
            </h2>
          </div>
          <button
            type="button"
            onClick={handleResetAndClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="overflow-y-auto px-5 py-4 space-y-4">
          {/* Template download */}
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs sm:text-sm text-slate-600">
              <p className="font-medium text-slate-800">
                Chưa có file đúng định dạng?
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                Tải file mẫu có sẵn tiêu đề cột, ví dụ và sheet hướng dẫn.
              </p>
            </div>
            <a
              href="/api/devices/template"
              download
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition shrink-0"
            >
              <Download className="h-4 w-4 text-blue-600" />
              Tải file mẫu (.xlsx)
            </a>
          </div>

          {/* File picker */}
          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0] || null;
                setSelectedFile(f);
                setError("");
                setRowErrors([]);
              }}
            />
            <div
              onClick={() => fileInputRef.current?.click()}
              className="rounded-xl border-2 border-dashed border-slate-300 hover:border-blue-400 bg-slate-50/50 p-6 text-center cursor-pointer transition"
            >
              <Upload className="h-8 w-8 text-slate-400 mx-auto mb-2" />
              {selectedFile ? (
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {selectedFile.name}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {(selectedFile.size / 1024).toFixed(1)} KB — Bấm để chọn
                    file khác
                  </p>
                </div>
              ) : (
                <div>
                  <p className="text-sm font-medium text-slate-700">
                    Bấm để chọn file Excel (.xlsx, .xls) hoặc CSV
                  </p>
                  <p className="text-xs text-slate-400 mt-1">
                    Hệ thống sẽ kiểm tra toàn bộ dữ liệu và báo lỗi chi tiết
                    theo từng dòng nếu có sai sót.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Error summary & row errors */}
          {error && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 p-3.5 space-y-2.5">
              <div className="flex items-start gap-2 text-sm font-medium text-rose-800">
                <AlertCircle className="h-4 w-4 mt-0.5 shrink-0 text-rose-600" />
                <span>{error}</span>
              </div>

              {rowErrors.length > 0 && (
                <div className="max-h-48 overflow-y-auto rounded-lg bg-white border border-rose-200 divide-y divide-rose-100 text-xs">
                  {rowErrors.map((errItem, idx) => (
                    <div key={idx} className="px-3 py-2 flex items-start gap-2">
                      <span className="font-mono font-semibold text-rose-700 shrink-0">
                        Dòng {errItem.row}:
                      </span>
                      <span className="text-slate-700">{errItem.message}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2.5 px-5 py-3.5 border-t border-slate-200 shrink-0">
          <button
            type="button"
            onClick={handleResetAndClose}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Đóng
          </button>
          <button
            type="button"
            onClick={handleImport}
            disabled={uploading || !selectedFile}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            <Upload className="h-4 w-4" />
            {uploading ? "Đang nhập..." : "Nhập dữ liệu"}
          </button>
        </div>
      </div>
    </div>
  );
}
