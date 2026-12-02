import type { DeviceStatus } from "@/types";

const STATUS_STYLES: Record<DeviceStatus, string> = {
  Tốt: "bg-emerald-50 text-emerald-700 border-emerald-200",
  "Đang sửa": "bg-amber-50 text-amber-700 border-amber-200",
  Hỏng: "bg-rose-50 text-rose-700 border-rose-200",
};

const DOT_STYLES: Record<DeviceStatus, string> = {
  Tốt: "bg-emerald-500",
  "Đang sửa": "bg-amber-500",
  Hỏng: "bg-rose-500",
};

export default function StatusBadge({ status }: { status: DeviceStatus }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${
        STATUS_STYLES[status] || "bg-slate-100 text-slate-700 border-slate-200"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          DOT_STYLES[status] || "bg-slate-400"
        }`}
      />
      {status}
    </span>
  );
}
