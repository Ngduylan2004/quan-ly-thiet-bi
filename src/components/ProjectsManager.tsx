"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeftRight,
  CheckCircle2,
  Clock,
  FolderKanban,
  MapPin,
  Pencil,
  Plus,
  Trash2,
  User,
  Warehouse,
  X,
} from "lucide-react";
import type { Device, Project } from "@/types";
import StatusBadge from "./StatusBadge";
import DeviceHistoryModal from "./DeviceHistoryModal";

export default function ProjectsManager() {
  const devicesPanelRef = useRef<HTMLDivElement | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [selectedDevices, setSelectedDevices] = useState<Device[]>([]);
  const [historyDevice, setHistoryDevice] = useState<Device | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingDevices, setLoadingDevices] = useState(false);
  const [toast, setToast] = useState("");
  const [error, setError] = useState("");

  // Add/Edit modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const [manager, setManager] = useState("");
  const [notes, setNotes] = useState("");
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  // Delete modal
  const [deletingProject, setDeletingProject] = useState<Project | null>(null);
  const [deleteError, setDeleteError] = useState("");
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  const fetchProjects = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/projects");
      if (!res.ok) throw new Error("Không thể tải danh sách dự án.");
      const json = await res.json();
      const list: Project[] = json.data || [];
      setProjects(list);
      setSelectedId((prev) => {
        if (prev && list.some((p) => p.id === prev)) return prev;
        return list[0]?.id ?? null;
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Lỗi tải dự án.");
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchProjectDevices = useCallback(async (projectId: number) => {
    setLoadingDevices(true);
    try {
      const res = await fetch(`/api/projects/${projectId}`);
      if (res.ok) {
        const json = await res.json();
        setSelectedDevices(json.data?.devices || []);
      }
    } catch {
      // ignore
    } finally {
      setLoadingDevices(false);
    }
  }, []);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  useEffect(() => {
    if (selectedId !== null) {
      fetchProjectDevices(selectedId);
    } else {
      setSelectedDevices([]);
    }
  }, [selectedId, fetchProjectDevices]);

  function openAddModal() {
    setEditingProject(null);
    setName("");
    setLocation("");
    setManager("");
    setNotes("");
    setFormError("");
    setModalOpen(true);
  }

  function openEditModal(project: Project) {
    setEditingProject(project);
    setName(project.name);
    setLocation(project.location || "");
    setManager(project.manager || "");
    setNotes(project.notes || "");
    setFormError("");
    setModalOpen(true);
  }

  async function handleSaveProject(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");
    setSaving(true);
    try {
      const url = editingProject
        ? `/api/projects/${editingProject.id}`
        : "/api/projects";
      const method = editingProject ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          location: location.trim(),
          manager: manager.trim(),
          notes: notes.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFormError(json.error || "Không thể lưu dự án.");
        setSaving(false);
        return;
      }
      setSaving(false);
      setModalOpen(false);
      setToast(
        editingProject
          ? `Đã cập nhật "${json.data.name}".`
          : `Đã thêm dự án "${json.data.name}".`
      );
      await fetchProjects();
      if (!editingProject && json.data?.id) {
        setSelectedId(json.data.id);
      }
    } catch {
      setFormError("Không thể kết nối máy chủ.");
      setSaving(false);
    }
  }

  async function handleDeleteProject() {
    if (!deletingProject) return;
    setDeleting(true);
    setDeleteError("");
    try {
      const res = await fetch(`/api/projects/${deletingProject.id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok) {
        setDeleteError(json.error || "Không thể xóa dự án.");
        setDeleting(false);
        return;
      }
      const deletedName = deletingProject.name;
      const deletedId = deletingProject.id;
      setDeleting(false);
      setDeletingProject(null);
      setToast(`Đã xóa dự án "${deletedName}".`);
      if (selectedId === deletedId) {
        setSelectedId(null);
      }
      fetchProjects();
    } catch {
      setDeleteError("Không thể kết nối máy chủ.");
      setDeleting(false);
    }
  }

  const selectedProject = projects.find((p) => p.id === selectedId) || null;
  const totalDevices = projects.reduce(
    (sum, p) => sum + Number(p.device_count || 0),
    0
  );

  return (
    <div className="space-y-4">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-medium text-white shadow-lg">
          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
            Dự án &amp; Kho
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Tổng <strong className="text-slate-800">{projects.length}</strong>{" "}
            vị trí (gồm Kho mặc định) •{" "}
            <strong className="text-slate-800">{totalDevices}</strong> thiết bị
            đang quản lý
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 shadow-sm transition cursor-pointer shrink-0"
        >
          <Plus className="h-4 w-4" />
          Thêm dự án
        </button>
      </div>

      {error && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Split layout: Left project cards, Right devices in selected project */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Project list */}
        <div className="lg:col-span-5 space-y-2.5">
          {loading ? (
            <div className="rounded-xl bg-white border border-slate-200 p-8 text-center text-sm text-slate-400">
              Đang tải dự án...
            </div>
          ) : (
            projects.map((p) => {
              const isSelected = p.id === selectedId;
              return (
                <div
                  key={p.id}
                  onClick={() => {
                    setSelectedId(p.id);
                    if (
                      typeof window !== "undefined" &&
                      window.innerWidth < 1024
                    ) {
                      setTimeout(() => {
                        devicesPanelRef.current?.scrollIntoView({
                          behavior: "smooth",
                          block: "start",
                        });
                      }, 80);
                    }
                  }}
                  className={`rounded-xl border p-4 transition cursor-pointer ${
                    isSelected
                      ? "bg-blue-50/60 border-blue-400 ring-1 ring-blue-400/30 shadow-sm"
                      : "bg-white border-slate-200 hover:border-slate-300 shadow-sm"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <div
                        className={`h-9 w-9 rounded-lg flex items-center justify-center shrink-0 ${
                          p.is_warehouse
                            ? "bg-slate-100 text-slate-700"
                            : "bg-blue-100 text-blue-700"
                        }`}
                      >
                        {p.is_warehouse ? (
                          <Warehouse className="h-5 w-5" />
                        ) : (
                          <FolderKanban className="h-5 w-5" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h2 className="font-semibold text-slate-900 truncate">
                            {p.name}
                          </h2>
                          {p.is_warehouse === 1 && (
                            <span className="text-[11px] font-medium bg-slate-200/80 text-slate-700 px-2 py-0.5 rounded-full">
                              Mặc định
                            </span>
                          )}
                        </div>
                        {p.location && (
                          <p className="text-xs text-slate-500 flex items-center gap-1 mt-1">
                            <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                            <span className="truncate">{p.location}</span>
                          </p>
                        )}
                        {p.manager && (
                          <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                            <User className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                            <span>Phụ trách: {p.manager}</span>
                          </p>
                        )}
                      </div>
                    </div>

                    <span className="inline-flex items-center rounded-full bg-white border border-slate-200 px-2.5 py-0.5 text-xs font-semibold text-slate-700 shrink-0">
                      {p.device_count ?? 0} TB
                    </span>
                  </div>

                  {p.notes && (
                    <p className="text-xs text-slate-500 mt-2 line-clamp-2">
                      {p.notes}
                    </p>
                  )}

                  <div
                    className="flex items-center justify-end gap-1.5 mt-3 pt-2.5 border-t border-slate-100"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => openEditModal(p)}
                      className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-white hover:text-blue-600 transition cursor-pointer"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Sửa
                    </button>
                    {!p.is_warehouse && (
                      <button
                        type="button"
                        onClick={() => {
                          setDeleteError("");
                          setDeletingProject(p);
                        }}
                        className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-rose-50 hover:text-rose-600 transition cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Xóa
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Selected project devices */}
        <div
          ref={devicesPanelRef}
          className="lg:col-span-7 rounded-xl bg-white border border-slate-200 shadow-sm overflow-hidden scroll-mt-20"
        >
          {selectedProject ? (
            <>
              <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-50/70">
                <div>
                  <h3 className="font-semibold text-slate-900">
                    Thiết bị đang ở: {selectedProject.name}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {selectedDevices.length} thiết bị
                    {selectedProject.manager
                      ? ` • Phụ trách: ${selectedProject.manager}`
                      : ""}
                  </p>
                </div>
                <Link
                  href="/transfers"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 transition shrink-0 self-start sm:self-auto"
                >
                  <ArrowLeftRight className="h-3.5 w-3.5" />
                  Luân chuyển thiết bị
                </Link>
              </div>

              {loadingDevices ? (
                <div className="p-10 text-center text-sm text-slate-400">
                  Đang tải thiết bị...
                </div>
              ) : selectedDevices.length === 0 ? (
                <div className="p-10 text-center text-sm text-slate-500">
                  Hiện chưa có thiết bị nào tại{" "}
                  <strong>{selectedProject.name}</strong>.
                </div>
              ) : (
                <>
                  {/* Desktop table */}
                  <div className="hidden md:block overflow-x-auto">
                    <table className="w-full text-left border-collapse text-sm">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                          <th className="px-4 py-2.5 whitespace-nowrap">
                            Mã TB
                          </th>
                          <th className="px-4 py-2.5 whitespace-nowrap">
                            Tên thiết bị
                          </th>
                          <th className="px-4 py-2.5 whitespace-nowrap">
                            Loại
                          </th>
                          <th className="px-4 py-2.5 whitespace-nowrap">
                            Hãng / Model
                          </th>
                          <th className="px-4 py-2.5 whitespace-nowrap">
                            Tình trạng
                          </th>
                          <th className="px-4 py-2.5 text-right whitespace-nowrap">
                            Lịch sử
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {selectedDevices.map((d) => (
                          <tr key={d.id} className="hover:bg-slate-50/70">
                            <td className="px-4 py-3 font-mono text-xs font-semibold text-blue-700 whitespace-nowrap">
                              {d.code}
                            </td>
                            <td className="px-4 py-3 font-medium text-slate-900">
                              {d.name}
                            </td>
                            <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                              {d.category}
                            </td>
                            <td className="px-4 py-3 text-slate-600">
                              {d.brand_model || "—"}
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap">
                              <StatusBadge status={d.status} />
                            </td>
                            <td className="px-4 py-3 text-right whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => setHistoryDevice(d)}
                                title="Xem lịch sử luân chuyển"
                                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                              >
                                <Clock className="h-4 w-4" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile cards */}
                  <div className="md:hidden divide-y divide-slate-100">
                    {selectedDevices.map((d) => (
                      <div key={d.id} className="p-4 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 text-xs">
                              <span className="font-mono font-semibold text-blue-700">
                                {d.code}
                              </span>
                              <span className="text-slate-300">•</span>
                              <span className="text-slate-600">
                                {d.category}
                              </span>
                            </div>
                            <p className="font-semibold text-slate-900 text-sm mt-0.5 truncate">
                              {d.name}
                            </p>
                          </div>
                          <StatusBadge status={d.status} />
                        </div>
                        <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                          <span className="truncate">
                            {d.brand_model || "Chưa rõ hãng/model"}
                          </span>
                          <button
                            type="button"
                            onClick={() => setHistoryDevice(d)}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 shrink-0 cursor-pointer"
                          >
                            <Clock className="h-3.5 w-3.5" />
                            Lịch sử
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </>
          ) : (
            <div className="p-10 text-center text-sm text-slate-500">
              Chọn một dự án bên trái để xem danh sách thiết bị.
            </div>
          )}
        </div>
      </div>

      {/* Add / Edit Project Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 p-0 sm:p-4"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl bg-white shadow-xl border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
              <h2 className="text-lg font-semibold text-slate-900">
                {editingProject ? "Sửa thông tin dự án" : "Thêm dự án mới"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProject} className="p-5 space-y-4">
              {formError && (
                <div className="rounded-lg bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-sm text-rose-700">
                  {formError}
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Tên dự án <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  disabled={Boolean(editingProject?.is_warehouse)}
                  placeholder="VD: Dự án Cao tốc Biên Hòa - Vũng Tàu"
                  required
                  autoFocus
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100 disabled:text-slate-500 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
                {editingProject?.is_warehouse === 1 && (
                  <p className="text-xs text-slate-400 mt-1">
                    Không thể đổi tên vị trí Kho mặc định.
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Địa điểm
                  </label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="VD: Quận 7, TP.HCM"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Người phụ trách
                  </label>
                  <input
                    type="text"
                    value={manager}
                    onChange={(e) => setManager(e.target.value)}
                    placeholder="VD: Trần Minh Khoa"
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
                  placeholder="Thông tin bổ sung về dự án..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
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
                    : editingProject
                    ? "Lưu thay đổi"
                    : "Thêm dự án"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Project Modal */}
      {deletingProject && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          onClick={() => setDeletingProject(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="h-10 w-10 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  Xóa dự án?
                </h3>
                <p className="text-sm text-slate-600 mt-1">
                  Bạn có chắc muốn xóa dự án{" "}
                  <strong className="text-slate-900">
                    {deletingProject.name}
                  </strong>
                  ?
                </p>
              </div>
            </div>

            {deleteError && (
              <div className="mt-3 rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-sm text-rose-700">
                {deleteError}
              </div>
            )}

            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDeletingProject(null)}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleDeleteProject}
                disabled={deleting}
                className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60 cursor-pointer"
              >
                {deleting ? "Đang xóa..." : "Xóa dự án"}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Device History Modal */}
      <DeviceHistoryModal
        device={historyDevice}
        onClose={() => setHistoryDevice(null)}
      />
    </div>
  );
}
