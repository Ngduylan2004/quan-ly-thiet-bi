"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import {
  DEFAULT_CATEGORIES,
  DEVICE_STATUSES,
  type Device,
  type DeviceInput,
  type DeviceStatus,
  type Project,
} from "@/types";

interface DeviceFormModalProps {
  open: boolean;
  device: Device | null;
  projects: Project[];
  existingCategories: string[];
  onClose: () => void;
  onSaved: (message: string) => void;
}

export default function DeviceFormModal({
  open,
  device,
  projects,
  existingCategories,
  onClose,
  onSaved,
}: DeviceFormModalProps) {
  const isEdit = Boolean(device);
  const warehouseProject = projects.find((p) => p.is_warehouse === 1);
  const defaultProjectId = warehouseProject?.id ?? projects[0]?.id ?? 0;

  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [category, setCategory] = useState("Máy tính");
  const [brandModel, setBrandModel] = useState("");
  const [serialNumber, setSerialNumber] = useState("");
  const [purchaseDate, setPurchaseDate] = useState("");
  const [status, setStatus] = useState<DeviceStatus>("Tốt");
  const [projectId, setProjectId] = useState<number>(defaultProjectId);
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const categorySuggestions = Array.from(
    new Set([...DEFAULT_CATEGORIES, ...existingCategories])
  );

  useEffect(() => {
    if (!open) return;
    setError("");
    if (device) {
      setCode(device.code);
      setName(device.name);
      setCategory(device.category);
      setBrandModel(device.brand_model || "");
      setSerialNumber(device.serial_number || "");
      setPurchaseDate(device.purchase_date || "");
      setStatus(device.status);
      setProjectId(device.project_id);
      setNotes(device.notes || "");
    } else {
      setCode("");
      setName("");
      setCategory("Máy tính");
      setBrandModel("");
      setSerialNumber("");
      setPurchaseDate(new Date().toISOString().slice(0, 10));
      setStatus("Tốt");
      setProjectId(defaultProjectId);
      setNotes("");
    }
  }, [open, device, defaultProjectId]);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);

    const payload: DeviceInput = {
      code: code.trim(),
      name: name.trim(),
      category: category.trim(),
      brand_model: brandModel.trim(),
      serial_number: serialNumber.trim(),
      purchase_date: purchaseDate,
      status,
      project_id: Number(projectId),
      notes: notes.trim(),
    };

    try {
      const url = isEdit ? `/api/devices/${device!.id}` : "/api/devices";
      const method = isEdit ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Có lỗi xảy ra, vui lòng thử lại.");
        setSaving(false);
        return;
      }

      setSaving(false);
      onSaved(
        isEdit
          ? `Đã cập nhật thiết bị "${payload.code}".`
          : `Đã thêm thiết bị "${payload.code}".`
      );
    } catch {
      setError("Không thể kết nối máy chủ.");
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-xl bg-white rounded-t-2xl sm:rounded-2xl shadow-xl border border-slate-200 max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 shrink-0">
          <h2 className="text-lg font-semibold text-slate-900">
            {isEdit ? "Sửa thông tin thiết bị" : "Thêm thiết bị mới"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
            aria-label="Đóng"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="overflow-y-auto px-5 py-4 space-y-4"
        >
          {error && (
            <div className="rounded-lg bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-sm text-rose-700">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Mã thiết bị <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="VD: TB-015"
                required
                autoFocus
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Loại thiết bị <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                list="device-category-list"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="VD: Máy tính, Máy in..."
                required
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
              <datalist id="device-category-list">
                {categorySuggestions.map((cat) => (
                  <option key={cat} value={cat} />
                ))}
              </datalist>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Tên thiết bị <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="VD: Laptop kỹ thuật 04"
              required
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Hãng / Model
              </label>
              <input
                type="text"
                value={brandModel}
                onChange={(e) => setBrandModel(e.target.value)}
                placeholder="VD: Dell Latitude 5540"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Số serial
              </label>
              <input
                type="text"
                value={serialNumber}
                onChange={(e) => setSerialNumber(e.target.value)}
                placeholder="VD: DL5540-9821A"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Ngày mua
              </label>
              <input
                type="date"
                value={purchaseDate}
                onChange={(e) => setPurchaseDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Tình trạng <span className="text-rose-500">*</span>
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as DeviceStatus)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              >
                {DEVICE_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Vị trí hiện tại <span className="text-rose-500">*</span>
              </label>
              <select
                value={projectId}
                onChange={(e) => setProjectId(Number(e.target.value))}
                required
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.is_warehouse ? "Kho (mặc định)" : p.name}
                  </option>
                ))}
              </select>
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
              placeholder="Ghi chú thêm về cấu hình, phụ kiện, tình trạng..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60 cursor-pointer"
            >
              {saving
                ? "Đang lưu..."
                : isEdit
                ? "Lưu thay đổi"
                : "Thêm thiết bị"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
