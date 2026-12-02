export type DeviceStatus = "Tốt" | "Đang sửa" | "Hỏng";

export const DEVICE_STATUSES: DeviceStatus[] = ["Tốt", "Đang sửa", "Hỏng"];

export const DEFAULT_CATEGORIES: string[] = [
  "Máy tính",
  "Màn hình",
  "Máy in",
  "Máy scan",
  "Thiết bị mạng",
  "Máy chiếu",
  "Khác",
];

export interface Project {
  id: number;
  name: string;
  location: string;
  manager: string;
  notes: string;
  is_warehouse: number;
  created_at: string;
  device_count?: number;
}

export interface ProjectInput {
  name: string;
  location?: string;
  manager?: string;
  notes?: string;
}

export interface Device {
  id: number;
  code: string;
  name: string;
  category: string;
  brand_model: string;
  serial_number: string;
  purchase_date: string;
  status: DeviceStatus;
  project_id: number;
  project_name?: string;
  is_warehouse?: number;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface DeviceInput {
  code: string;
  name: string;
  category: string;
  brand_model?: string;
  serial_number?: string;
  purchase_date?: string;
  status: DeviceStatus;
  project_id: number;
  notes?: string;
}

export interface TransferRecord {
  id: number;
  device_id: number;
  device_code: string;
  device_name: string;
  from_project_id: number | null;
  from_project_name: string | null;
  to_project_id: number;
  to_project_name: string;
  transfer_date: string;
  receiver: string;
  notes: string;
  created_at: string;
}

export interface DeviceHistoryItem {
  id: number;
  project_id: number;
  project_name: string;
  is_warehouse: number;
  from_project_name: string | null;
  from_date: string;
  to_date: string | null; // null means "Hiện tại"
  receiver: string;
  notes: string;
}

export interface DashboardStats {
  total_devices: number;
  total_projects: number;
  by_status: { status: DeviceStatus; count: number }[];
  by_category: { category: string; count: number }[];
  by_project: {
    id: number;
    name: string;
    is_warehouse: number;
    count: number;
  }[];
  recent_transfers: TransferRecord[];
}

export interface ImportRowError {
  row: number;
  message: string;
}
