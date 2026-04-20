"use client";

import Link from "next/link";
import { ChangeEvent, FormEvent, useEffect, useMemo, useState } from "react";
import { Modal } from "antd";
import {
  CalendarCheck,
  Map,
  Pencil,
  RefreshCw,
  Trash2,
  Users,
  Wrench,
} from "lucide-react";
import { SiteShell } from "@/components/site-shell";
import { apiFetch } from "@/lib/api-client";
import { getAccessToken } from "@/lib/client-auth";
import { toast } from "@/lib/ui-toast";

type Field = {
  id: number;
  name: string;
  description: string;
  address: string;
  pricePerHour: number;
  imageUrl: string;
  openTime: string;
  closeTime: string;
  slotMinutes: number;
};
type FieldPayload = {
  name: string;
  description: string;
  address: string;
  pricePerHour: number;
  imageUrl: string;
  openTime: string;
  closeTime: string;
  slotMinutes: number;
};
type UploadImageResponse = { imageUrl: string };
type Me = { id: number; roleName: "user" | "admin" };
type MaintenanceMode = "day" | "time_range";
type Maintenance = {
  id: number;
  fieldId: number;
  fieldName: string;
  date: string;
  mode: MaintenanceMode;
  startTime: string | null;
  endTime: string | null;
  note: string;
};
type MaintenancePayload = {
  fieldId: number;
  date: string;
  mode: MaintenanceMode;
  startTime?: string;
  endTime?: string;
  note: string;
};
type RiskLevel = "low" | "medium" | "high";
type AttentionType = "high_risk" | "overdue_unresolved" | null;
type AdminBookingStatus =
  | "pending_deposit"
  | "deposited"
  | "completed"
  | "cancelled"
  | "forfeited";
type AdminBooking = {
  id: number;
  userId: number;
  fieldId: number;
  bookingDate: string;
  startTime: string;
  endTime: string;
  status: AdminBookingStatus;
  depositAmount: number;
  riskScore: number;
  riskLevel: RiskLevel;
  riskReasons: string[];
  needsAttention: boolean;
  attentionType: AttentionType;
};
type BookingRiskFilter = "all" | "attention" | RiskLevel;
type MaintenanceSaveResponse = {
  maintenance: Maintenance;
  conflictedBookings: Array<{ id: number }>;
};
type AdminUserRole = "user" | "admin";
type AdminUser = {
  id: number;
  fullName: string;
  email: string;
  roleName: AdminUserRole;
  provider?: string;
  createdAt?: string;
};
type Tab = "fields" | "bookings" | "users";
type FieldDialogMode = "create" | "edit" | "delete" | "maintenance" | null;

const initialFieldForm: FieldPayload = {
  name: "",
  description: "",
  address: "",
  pricePerHour: 350000,
  imageUrl: "/images/pitch-01.jpg",
  openTime: "06:00",
  closeTime: "22:30",
  slotMinutes: 90,
};
const initialMaintenanceForm: MaintenancePayload = {
  fieldId: 0,
  date: "",
  mode: "day",
  startTime: "08:00",
  endTime: "10:00",
  note: "",
};
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const bookingStatusLabel: Record<AdminBookingStatus, string> = {
  pending_deposit: "Chờ cọc",
  deposited: "Đã cọc",
  completed: "Hoàn tất",
  cancelled: "Đã hủy",
  forfeited: "Bỏ cọc",
};
const userRoleLabel: Record<AdminUserRole, string> = {
  user: "Người dùng",
  admin: "Quản trị viên",
};
const riskLevelLabel: Record<RiskLevel, string> = {
  low: "Thấp",
  medium: "Trung bình",
  high: "Cao",
};
const bookingStatusClassName = (status: AdminBookingStatus) =>
  status === "completed"
    ? "status-chip status-chip--ok"
    : status === "cancelled" || status === "forfeited"
      ? "status-chip status-chip--danger"
      : "status-chip status-chip--warn";
const riskLevelClassName = (riskLevel: RiskLevel) =>
  riskLevel === "high"
    ? "status-chip status-chip--danger"
    : riskLevel === "medium"
      ? "status-chip status-chip--warn"
      : "status-chip status-chip--ok";
const bookingRowClassName = (booking: AdminBooking) =>
  booking.needsAttention
    ? "admin-booking-row admin-booking-row--attention"
    : booking.riskLevel === "high"
      ? "admin-booking-row admin-booking-row--high-risk"
      : "admin-booking-row";
const formatRiskPercent = (score: number) => `${Math.round(score * 100)}%`;
const bookingQuickActionOptions: Array<{
  value: AdminBookingStatus;
  label: string;
}> = [
  { value: "deposited", label: "Đã cọc" },
  { value: "forfeited", label: "Bỏ cọc" },
  { value: "completed", label: "Hoàn thành" },
  { value: "cancelled", label: "Hủy" },
];

export default function AdminPage() {
  const [tab, setTab] = useState<Tab>("fields");
  const [fields, setFields] = useState<Field[]>([]);
  const [maintenances, setMaintenances] = useState<Maintenance[]>([]);
  const [bookings, setBookings] = useState<AdminBooking[]>([]);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [fieldForm, setFieldForm] = useState<FieldPayload>(initialFieldForm);
  const [maintenanceForm, setMaintenanceForm] = useState<MaintenancePayload>(
    initialMaintenanceForm,
  );
  const [editingMaintenanceId, setEditingMaintenanceId] = useState<
    number | null
  >(null);
  const [fieldDialogMode, setFieldDialogMode] = useState<FieldDialogMode>(null);
  const [activeField, setActiveField] = useState<Field | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const [maintenanceConflict, setMaintenanceConflict] = useState("");
  const [access, setAccess] = useState<"checking" | "granted" | "denied">(
    "checking",
  );
  const [accessMessage, setAccessMessage] = useState("");
  const [bookingDateFilter, setBookingDateFilter] = useState("");
  const [bookingStatusFilter, setBookingStatusFilter] = useState("");
  const [bookingFieldFilter, setBookingFieldFilter] = useState("");
  const [bookingRiskFilter, setBookingRiskFilter] =
    useState<BookingRiskFilter>("all");
  const [userKeyword, setUserKeyword] = useState("");
  const [userRoleFilter, setUserRoleFilter] = useState<AdminUserRole | "all">(
    "all",
  );
  const [userPage, setUserPage] = useState(1);

  const loadFields = async () => {
    const data = await apiFetch<Field[]>("/fields");
    setFields(data);
    if (!maintenanceForm.fieldId && data[0])
      setMaintenanceForm((prev) => ({
        ...prev,
        fieldId: data[0].id,
        date: today(),
      }));
  };
  const loadMaintenances = async () =>
    setMaintenances(await apiFetch<Maintenance[]>("/admin/maintenances"));
  const loadUsers = async () => setUsers(await apiFetch<AdminUser[]>("/users"));
  const loadBookings = async () => {
    const params = new URLSearchParams();
    if (bookingDateFilter) params.set("date", bookingDateFilter);
    if (bookingStatusFilter) params.set("status", bookingStatusFilter);
    if (bookingFieldFilter) params.set("fieldId", bookingFieldFilter);
    const path = params.size
      ? `/admin/bookings?${params.toString()}`
      : "/admin/bookings";
    setBookings(await apiFetch<AdminBooking[]>(path));
  };

  const refreshAll = async () => {
    setLoading(true);
    try {
      await Promise.all([
        loadFields(),
        loadMaintenances(),
        loadBookings(),
        loadUsers(),
      ]);
      setMessage("");
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Không tải được dữ liệu.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const token = getAccessToken();
    if (!token) {
      setAccess("denied");
      setAccessMessage("Bạn cần đăng nhập bằng tài khoản admin.");
      return;
    }
    apiFetch<Me>("/auth/me")
      .then((me) => {
        if (me.roleName !== "admin") {
          setAccess("denied");
          setAccessMessage("Tài khoản hiện tại không có quyền truy cập.");
          return;
        }
        setAccess("granted");
        void refreshAll();
      })
      .catch(() => {
        setAccess("denied");
        setAccessMessage("Phiên đăng nhập không hợp lệ.");
      });
  }, []);

  useEffect(() => {
    if (message) {
      toast.info(message);
      setMessage("");
    }
  }, [message]);
  useEffect(() => {
    if (maintenanceConflict) {
      toast.warning(maintenanceConflict);
      setMaintenanceConflict("");
    }
  }, [maintenanceConflict]);

  const closeFieldDialog = () => {
    setFieldDialogMode(null);
    setActiveField(null);
  };
  const openCreateField = () => {
    setFieldForm(initialFieldForm);
    setActiveField(null);
    setFieldDialogMode("create");
  };
  const openEditField = (field: Field) => {
    setActiveField(field);
    setFieldForm({
      name: field.name,
      description: field.description,
      address: field.address,
      pricePerHour: field.pricePerHour,
      imageUrl: field.imageUrl,
      openTime: field.openTime,
      closeTime: field.closeTime,
      slotMinutes: field.slotMinutes,
    });
    setFieldDialogMode("edit");
  };
  const openDeleteField = (field: Field) => {
    setActiveField(field);
    setFieldDialogMode("delete");
  };
  const openMaintenanceDialog = (field: Field) => {
    setActiveField(field);
    setEditingMaintenanceId(null);
    setMaintenanceForm({
      fieldId: field.id,
      date: today(),
      mode: "day",
      startTime: "08:00",
      endTime: "10:00",
      note: "",
    });
    setFieldDialogMode("maintenance");
  };
  const resetMaintenanceForm = () => {
    setEditingMaintenanceId(null);
    setMaintenanceForm({
      fieldId: activeField?.id ?? 0,
      date: today(),
      mode: "day",
      startTime: "08:00",
      endTime: "10:00",
      note: "",
    });
  };
  const startEditMaintenance = (item: Maintenance) => {
    setEditingMaintenanceId(item.id);
    setMaintenanceForm({
      fieldId: item.fieldId,
      date: item.date,
      mode: item.mode,
      startTime: item.startTime ?? "08:00",
      endTime: item.endTime ?? "10:00",
      note: item.note,
    });
  };

  const sortedFields = useMemo(
    () => [...fields].sort((a, b) => a.name.localeCompare(b.name, "vi")),
    [fields],
  );
  const filteredBookings = useMemo(() => {
    if (bookingRiskFilter === "all") return bookings;
    if (bookingRiskFilter === "attention")
      return bookings.filter(
        (booking) =>
          booking.needsAttention || booking.attentionType === "high_risk",
      );
    return bookings.filter(
      (booking) => booking.riskLevel === bookingRiskFilter,
    );
  }, [bookings, bookingRiskFilter]);
  const attentionCount = useMemo(
    () =>
      filteredBookings.filter(
        (booking) => booking.needsAttention || booking.riskLevel === "high",
      ).length,
    [filteredBookings],
  );
  const filteredUsers = useMemo(() => {
    const keyword = userKeyword.trim().toLowerCase();
    return users
      .filter((user) => {
        if (userRoleFilter !== "all" && user.roleName !== userRoleFilter)
          return false;
        if (!keyword) return true;
        return `${user.fullName} ${user.email}`.toLowerCase().includes(keyword);
      })
      .sort((a, b) => b.id - a.id);
  }, [users, userKeyword, userRoleFilter]);
  const ITEMS_PER_PAGE = 8;
  const userTotalPages = Math.max(
    1,
    Math.ceil(filteredUsers.length / ITEMS_PER_PAGE),
  );
  const paginatedUsers = useMemo(
    () =>
      filteredUsers.slice(
        (userPage - 1) * ITEMS_PER_PAGE,
        (userPage - 1) * ITEMS_PER_PAGE + ITEMS_PER_PAGE,
      ),
    [filteredUsers, userPage],
  );

  const saveField = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    try {
      const body = JSON.stringify(fieldForm);
      if (fieldDialogMode === "edit" && activeField) {
        await apiFetch(`/fields/${activeField.id}`, { method: "PUT", body });
      } else {
        await apiFetch("/fields", { method: "POST", body });
      }
      setMessage("Lưu sân thành công.");
      await loadFields();
      closeFieldDialog();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Lưu sân thất bại.");
    } finally {
      setSaving(false);
    }
  };

  const deleteField = async () => {
    if (!activeField) return;
    setSaving(true);
    try {
      await apiFetch(`/fields/${activeField.id}`, { method: "DELETE" });
      setMessage("Xóa sân thành công.");
      await loadFields();
      closeFieldDialog();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Xóa sân thất bại.");
    } finally {
      setSaving(false);
    }
  };

  const uploadImage = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("image", file);
      const data = await apiFetch<UploadImageResponse>("/uploads/image", {
        method: "POST",
        body: formData,
      });
      setFieldForm((prev) => ({ ...prev, imageUrl: data.imageUrl }));
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Upload ảnh thất bại.",
      );
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  };

  const saveMaintenance = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setMaintenanceConflict("");
    try {
      const payload: MaintenancePayload = {
        fieldId: maintenanceForm.fieldId,
        date: maintenanceForm.date,
        mode: maintenanceForm.mode,
        note: maintenanceForm.note,
        startTime:
          maintenanceForm.mode === "time_range"
            ? maintenanceForm.startTime
            : undefined,
        endTime:
          maintenanceForm.mode === "time_range"
            ? maintenanceForm.endTime
            : undefined,
      };
      const data =
        editingMaintenanceId !== null
          ? await apiFetch<MaintenanceSaveResponse>(
              `/admin/maintenances/${editingMaintenanceId}`,
              { method: "PUT", body: JSON.stringify(payload) },
            )
          : await apiFetch<MaintenanceSaveResponse>("/admin/maintenances", {
              method: "POST",
              body: JSON.stringify(payload),
            });
      if (data.conflictedBookings.length > 0) {
        setMaintenanceConflict(
          `Có ${data.conflictedBookings.length} booking bị trùng bảo trì: ${data.conflictedBookings.map((item) => `#${item.id}`).join(", ")}`,
        );
      }
      setMessage("Lưu lịch bảo trì thành công.");
      await loadMaintenances();
      resetMaintenanceForm();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Lưu lịch bảo trì thất bại.",
      );
    } finally {
      setSaving(false);
    }
  };

  const deleteMaintenance = async (id: number) => {
    setSaving(true);
    try {
      await apiFetch(`/admin/maintenances/${id}`, { method: "DELETE" });
      setMessage("Xóa lịch bảo trì thành công.");
      await loadMaintenances();
      if (editingMaintenanceId === id) resetMaintenanceForm();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Xóa lịch bảo trì thất bại.",
      );
    } finally {
      setSaving(false);
    }
  };

  const updateUserRole = async (userId: number, roleName: AdminUserRole) => {
    setSaving(true);
    try {
      await apiFetch(`/users/${userId}/role`, {
        method: "PUT",
        body: JSON.stringify({ roleName }),
      });
      setMessage("Cập nhật vai trò thành công.");
      await loadUsers();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Cập nhật vai trò thất bại.",
      );
    } finally {
      setSaving(false);
    }
  };

  const updateBookingStatus = async (
    bookingId: number,
    status: AdminBookingStatus,
  ) => {
    setSaving(true);
    try {
      await apiFetch(`/admin/bookings/${bookingId}/status`, {
        method: "PUT",
        body: JSON.stringify({ status }),
      });
      setMessage("Cập nhật trạng thái booking thành công.");
      await loadBookings();
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Cập nhật trạng thái booking thất bại.",
      );
    } finally {
      setSaving(false);
    }
  };

  const showBookingRiskDetail = (booking: AdminBooking) => {
    const user = users.find((item) => item.id === booking.userId);
    const field = fields.find((item) => item.id === booking.fieldId);
    const attentionLabel = booking.needsAttention
      ? "Booking đã quá hạn xử lý."
      : booking.attentionType === "high_risk"
        ? "Booking đang được gắn cờ nguy cơ cao."
        : "Chưa có cảnh báo đặc biệt.";
    Modal.info({
      title: `Chi tiết rủi ro booking #${booking.id}`,
      okText: "Đóng",
      width: 560,
      content: (
        <div className="app-stack text-sm">
          <div className="booking-risk-detail-grid">
            <div>
              <strong>Người đặt</strong>
              <div>{user?.fullName ?? `User #${booking.userId}`}</div>
            </div>
            <div>
              <strong>Sân</strong>
              <div>{field?.name ?? `Sân #${booking.fieldId}`}</div>
            </div>
            <div>
              <strong>Khung giờ</strong>
              <div>
                {booking.bookingDate} • {booking.startTime} - {booking.endTime}
              </div>
            </div>
            <div>
              <strong>Mức rủi ro</strong>
              <div>
                {riskLevelLabel[booking.riskLevel]} (
                {formatRiskPercent(booking.riskScore)})
              </div>
            </div>
          </div>
          <div className="surface surface--soft">
            <strong>Cảnh báo hiện tại</strong>
            <p style={{ margin: "8px 0 0" }}>{attentionLabel}</p>
          </div>
          <div>
            <strong>Nguyên nhân chấm điểm</strong>
            {booking.riskReasons.length > 0 ? (
              <ul className="plain-list" style={{ marginTop: 10 }}>
                {booking.riskReasons.map((reason) => (
                  <li key={reason}>{reason}</li>
                ))}
              </ul>
            ) : (
              <p style={{ margin: "8px 0 0" }}>Chưa có lý do rủi ro nổi bật.</p>
            )}
          </div>
        </div>
      ),
    });
  };

  const deleteUser = async (userId: number) => {
    const confirmed = await new Promise<boolean>((resolve) => {
      Modal.confirm({
        title: "Xác nhận xóa người dùng",
        content: "Bạn có chắc muốn xóa người dùng này không?",
        okText: "Xóa",
        okType: "danger",
        cancelText: "Hủy",
        onOk: () => resolve(true),
        onCancel: () => resolve(false),
      });
    });
    if (!confirmed) return;
    setSaving(true);
    try {
      await apiFetch(`/users/${userId}`, { method: "DELETE" });
      setMessage("Xóa người dùng thành công.");
      await loadUsers();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Xóa người dùng thất bại.",
      );
    } finally {
      setSaving(false);
    }
  };

  if (access === "checking")
    return (
      <SiteShell>
        <section className="surface">
          <h1 className="section-title">Đang xác minh quyền quản trị...</h1>
        </section>
      </SiteShell>
    );
  if (access === "denied")
    return (
      <SiteShell>
        <section className="surface">
          <h1 className="section-title">Không có quyền truy cập</h1>
          <p className="muted">{accessMessage}</p>
          <div className="toolbar">
            <Link href="/fields" className="button">
              Về danh sách sân
            </Link>
            <Link href="/login" className="button button--ghost">
              Đăng nhập lại
            </Link>
          </div>
        </section>
      </SiteShell>
    );

  return (
    <SiteShell>
      <section className="ops-banner ops-banner--admin animate-rise">
        <div className="ops-banner__inner">
          <h1>Quản trị sân bóng</h1>
          <p>
            Quản lý sân, lịch bảo trì và theo dõi rủi ro bỏ cọc của các booking.
          </p>
        </div>
      </section>
      <section className="surface">
        <div className="section-head">
          <h2 className="section-title">Điều hướng quản trị</h2>
          <div className="toolbar">
            <button
              className="button button--ghost"
              onClick={refreshAll}
              disabled={loading}
              style={{ display: "flex", gap: 6, alignItems: "center" }}
            >
              <RefreshCw size={16} />
              {loading ? "Đang tải..." : "Tải lại dữ liệu"}
            </button>
          </div>
        </div>
        <div className="admin-tab-grid">
          <button
            type="button"
            className={`admin-tab ${tab === "fields" ? "admin-tab--active" : ""}`}
            onClick={() => setTab("fields")}
          >
            <strong>
              <Map size={18} /> Sân bóng
            </strong>
            <small>Thêm, sửa, xóa và cấu hình</small>
          </button>
          <button
            type="button"
            className={`admin-tab ${tab === "bookings" ? "admin-tab--active" : ""}`}
            onClick={() => setTab("bookings")}
          >
            <strong>
              <CalendarCheck size={18} /> Booking
            </strong>
            <small>Chấm điểm rủi ro, xử lý bỏ cọc</small>
          </button>
          <button
            type="button"
            className={`admin-tab ${tab === "users" ? "admin-tab--active" : ""}`}
            onClick={() => setTab("users")}
          >
            <strong>
              <Users size={18} /> User
            </strong>
            <small>Danh sách người dùng và phân quyền</small>
          </button>
        </div>
      </section>
      {tab === "fields" ? (
        <section className="surface">
          <div className="section-head">
            <h2 className="section-title">Danh sách sân</h2>
            <button className="button" onClick={openCreateField}>
              Thêm sân mới
            </button>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Sân</th>
                  <th>Mô tả</th>
                  <th>Giờ hoạt động</th>
                  <th>Giá/giờ</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {sortedFields.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="muted">
                      Chưa có sân trong hệ thống.
                    </td>
                  </tr>
                ) : (
                  sortedFields.map((field) => (
                    <tr key={field.id}>
                      <td>{field.name}</td>
                      <td>{field.description}</td>
                      <td>
                        {field.openTime} - {field.closeTime} (
                        {field.slotMinutes} phút/ca)
                      </td>
                      <td>{field.pricePerHour.toLocaleString("vi-VN")} VND</td>
                      <td>
                        <div className="toolbar">
                          <button
                            className="button button--ghost button--icon"
                            title="Bảo trì"
                            onClick={() => openMaintenanceDialog(field)}
                          >
                            <Wrench size={16} />
                          </button>
                          <button
                            className="button button--ghost button--icon"
                            title="Sửa"
                            onClick={() => openEditField(field)}
                          >
                            <Pencil size={16} />
                          </button>
                          <button
                            className="button button--danger button--icon"
                            title="Xóa"
                            onClick={() => openDeleteField(field)}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}
      {tab === "bookings" ? (
        <section className="surface">
          <div className="section-head">
            <div>
              <h2 className="section-title">Theo dõi booking</h2>
              <p className="muted" style={{ margin: "6px 0 0" }}>
                Lọc nhanh booking cần chú ý, xem chi tiết nguy cơ bằng nút{" "}
                <strong>!</strong> và xử lý trạng thái ngay trong dropdown.
              </p>
            </div>
            <span
              className={`status-chip ${attentionCount > 0 ? "status-chip--danger" : "status-chip--ok"}`}
            >
              Cần xử lý: {attentionCount}
            </span>
          </div>
          <div className="control-grid control-grid--5">
            <label className="control">
              Sân
              <select
                value={bookingFieldFilter}
                onChange={(event) => setBookingFieldFilter(event.target.value)}
              >
                <option value="">Tất cả sân</option>
                {fields.map((field) => (
                  <option key={field.id} value={field.id}>
                    {field.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="control">
              Ngày
              <input
                type="date"
                value={bookingDateFilter}
                onChange={(event) => setBookingDateFilter(event.target.value)}
              />
            </label>
            <label className="control">
              Trạng thái
              <select
                value={bookingStatusFilter}
                onChange={(event) => setBookingStatusFilter(event.target.value)}
              >
                <option value="">Tất cả</option>
                <option value="pending_deposit">Chờ cọc</option>
                <option value="deposited">Đã cọc</option>
                <option value="completed">Hoàn tất</option>
                <option value="cancelled">Đã hủy</option>
                <option value="forfeited">Bỏ cọc</option>
              </select>
            </label>
            <label className="control">
              Nguy cơ
              <select
                value={bookingRiskFilter}
                onChange={(event) =>
                  setBookingRiskFilter(event.target.value as BookingRiskFilter)
                }
              >
                <option value="all">Tất cả mức</option>
                <option value="attention">Cần chú ý</option>
                <option value="high">Cao</option>
                <option value="medium">Trung bình</option>
                <option value="low">Thấp</option>
              </select>
            </label>
            <div className="control">
              <span>Thao tác</span>
              <button className="button button--ghost" onClick={loadBookings}>
                Tải dữ liệu
              </button>
            </div>
          </div>
          <div className="status-bar booking-status-bar">
            <span className="status-chip">
              {filteredBookings.length} booking
            </span>
            <span className="status-chip status-chip--danger">
              {
                filteredBookings.filter((booking) => booking.needsAttention)
                  .length
              }{" "}
              quá hạn
            </span>
            <span className="status-chip status-chip--warn">
              {
                filteredBookings.filter(
                  (booking) => booking.riskLevel === "high",
                ).length
              }{" "}
              nguy cơ cao
            </span>
          </div>
          <div
            className="table-wrap booking-admin-table-wrap"
            style={{ marginTop: 12 }}
          >
            <table className="booking-admin-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Người đặt</th>
                  <th>Sân</th>
                  <th>Ngày</th>
                  <th>Khung giờ</th>
                  <th>Rủi ro</th>
                  <th>Trạng thái</th>
                  <th>Cọc</th>
                  <th>Thao tác nhanh</th>
                </tr>
              </thead>
              <tbody>
                {filteredBookings.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="muted">
                      Không có booking phù hợp.
                    </td>
                  </tr>
                ) : (
                  filteredBookings.map((booking) => {
                    const user = users.find(
                      (item) => item.id === booking.userId,
                    );
                    const field = fields.find(
                      (item) => item.id === booking.fieldId,
                    );
                    return (
                      <tr
                        key={booking.id}
                        className={bookingRowClassName(booking)}
                      >
                        <td>#{booking.id}</td>
                        <td>
                          <div className="booking-user-cell">
                            <div className="booking-user-avatar">
                              {user?.fullName?.charAt(0).toUpperCase() ?? "U"}
                            </div>
                            <div className="booking-user-info">
                              <strong>
                                {user?.fullName ?? `User #${booking.userId}`}
                              </strong>
                              <span className="muted text-sm">
                                {user?.email ?? "Không có email"}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td>
                          <strong>
                            {field?.name ?? `Sân #${booking.fieldId}`}
                          </strong>
                        </td>
                        <td>{booking.bookingDate}</td>
                        <td>
                          {booking.startTime} - {booking.endTime}
                        </td>
                        <td>
                          <div className="booking-risk-cell">
                            <div className="booking-risk-main">
                              <span
                                className={riskLevelClassName(
                                  booking.riskLevel,
                                )}
                              >
                                {formatRiskPercent(booking.riskScore)} •{" "}
                                {riskLevelLabel[booking.riskLevel]}
                              </span>
                              <button
                                type="button"
                                className="risk-detail-button"
                                onClick={() => showBookingRiskDetail(booking)}
                                aria-label={`Xem chi tiết rủi ro booking ${booking.id}`}
                              >
                                !
                              </button>
                            </div>
                            {booking.needsAttention ? (
                              <span className="status-chip status-chip--danger">
                                Quá hạn xử lý
                              </span>
                            ) : booking.attentionType === "high_risk" ? (
                              <span className="status-chip status-chip--warn">
                                Nguy cơ cao
                              </span>
                            ) : (
                              <span className="muted text-sm">Ổn định</span>
                            )}
                          </div>
                        </td>
                        <td>
                          <span
                            className={bookingStatusClassName(booking.status)}
                          >
                            {bookingStatusLabel[booking.status]}
                          </span>
                        </td>
                        <td>
                          {booking.depositAmount.toLocaleString("vi-VN")} VND
                        </td>
                        <td>
                          <select
                            className="admin-action-select"
                            disabled={saving}
                            defaultValue=""
                            onChange={(event) => {
                              const status = event.target.value as
                                | AdminBookingStatus
                                | "";
                              if (!status) return;
                              void updateBookingStatus(booking.id, status);
                              event.currentTarget.value = "";
                            }}
                          >
                            <option value="">Chọn thao tác</option>
                            {bookingQuickActionOptions
                              .filter(
                                (option) => option.value !== booking.status,
                              )
                              .map((option) => (
                                <option key={option.value} value={option.value}>
                                  {option.label}
                                </option>
                              ))}
                          </select>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}
      {tab === "users" ? (
        <section className="surface">
          <div className="section-head">
            <h2 className="section-title">Quản lý người dùng</h2>
            <span className="status-chip status-chip--ok">
              {filteredUsers.length} tài khoản
            </span>
          </div>
          <div className="control-grid control-grid--4">
            <label className="control">
              Tìm user
              <input
                placeholder="Tên hoặc email"
                value={userKeyword}
                onChange={(event) => {
                  setUserKeyword(event.target.value);
                  setUserPage(1);
                }}
              />
            </label>
            <label className="control">
              Vai trò
              <select
                value={userRoleFilter}
                onChange={(event) => {
                  setUserRoleFilter(
                    event.target.value as AdminUserRole | "all",
                  );
                  setUserPage(1);
                }}
              >
                <option value="all">Tất cả</option>
                <option value="user">Người dùng</option>
                <option value="admin">Quản trị viên</option>
              </select>
            </label>
            <div className="control">
              <span style={{ visibility: "hidden" }}>Thao tác</span>
              <button
                className="button button--ghost"
                onClick={loadUsers}
                disabled={loading}
              >
                Tải lại user
              </button>
            </div>
          </div>
          <div className="table-wrap" style={{ marginTop: 12 }}>
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Họ tên</th>
                  <th>Email</th>
                  <th>Vai trò</th>
                  <th>Đăng nhập</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {paginatedUsers.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="muted">
                      Không có user phù hợp.
                    </td>
                  </tr>
                ) : (
                  paginatedUsers.map((user) => (
                    <tr key={user.id}>
                      <td>#{user.id}</td>
                      <td>{user.fullName}</td>
                      <td>{user.email}</td>
                      <td>
                        <span className="status-chip">
                          {userRoleLabel[user.roleName]}
                        </span>
                      </td>
                      <td>{user.provider ?? "password"}</td>
                      <td>
                        <div className="toolbar" style={{ flexWrap: "nowrap" }}>
                          <select
                            className="admin-action-select"
                            value={user.roleName}
                            onChange={(event) =>
                              updateUserRole(
                                user.id,
                                event.target.value as AdminUserRole,
                              )
                            }
                            disabled={saving}
                          >
                            <option value="user">Người dùng</option>
                            <option value="admin">Quản trị viên</option>
                          </select>
                          <button
                            className="button button--danger button--icon"
                            title="Xóa"
                            onClick={() => deleteUser(user.id)}
                            disabled={saving}
                            style={{ flexShrink: 0 }}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          {userTotalPages > 1 ? (
            <div
              style={{
                display: "flex",
                gap: 10,
                justifyContent: "center",
                padding: 16,
                borderTop: "1px solid var(--line)",
              }}
            >
              <button
                className="button button--ghost"
                disabled={userPage === 1}
                onClick={() => setUserPage((value) => Math.max(1, value - 1))}
              >
                Trang trước
              </button>
              <span
                style={{
                  display: "flex",
                  alignItems: "center",
                  fontSize: "0.95rem",
                }}
              >
                Trang {userPage} / {userTotalPages}
              </span>
              <button
                className="button button--ghost"
                disabled={userPage === userTotalPages}
                onClick={() =>
                  setUserPage((value) => Math.min(userTotalPages, value + 1))
                }
              >
                Trang sau
              </button>
            </div>
          ) : null}
        </section>
      ) : null}
      {fieldDialogMode ? (
        <div className="modal-backdrop" onClick={closeFieldDialog}>
          <section
            className="modal-card"
            onClick={(event) => event.stopPropagation()}
          >
            {fieldDialogMode === "create" || fieldDialogMode === "edit" ? (
              <form className="admin-field-form" onSubmit={saveField}>
                <div className="section-head">
                  <h2 className="section-title">
                    {fieldDialogMode === "edit" ? "Sửa sân" : "Thêm sân mới"}
                  </h2>
                </div>
                <label className="control">
                  Tên sân
                  <input
                    value={fieldForm.name}
                    onChange={(event) =>
                      setFieldForm((prev) => ({
                        ...prev,
                        name: event.target.value,
                      }))
                    }
                    required
                  />
                </label>
                <label className="control">
                  Địa chỉ
                  <input
                    value={fieldForm.address}
                    onChange={(event) =>
                      setFieldForm((prev) => ({
                        ...prev,
                        address: event.target.value,
                      }))
                    }
                    required
                  />
                </label>
                <label className="control control--span-2">
                  Mô tả
                  <textarea
                    rows={3}
                    value={fieldForm.description}
                    onChange={(event) =>
                      setFieldForm((prev) => ({
                        ...prev,
                        description: event.target.value,
                      }))
                    }
                    required
                  />
                </label>
                <label className="control">
                  Giá/giờ
                  <input
                    type="number"
                    min={100000}
                    step={10000}
                    value={fieldForm.pricePerHour}
                    onChange={(event) =>
                      setFieldForm((prev) => ({
                        ...prev,
                        pricePerHour: Number(event.target.value),
                      }))
                    }
                    required
                  />
                </label>
                <label className="control">
                  Thời lượng ca (phút)
                  <input
                    type="number"
                    min={15}
                    step={15}
                    value={fieldForm.slotMinutes}
                    onChange={(event) =>
                      setFieldForm((prev) => ({
                        ...prev,
                        slotMinutes: Number(event.target.value),
                      }))
                    }
                    required
                  />
                </label>
                <label className="control">
                  Giờ mở
                  <input
                    type="time"
                    value={fieldForm.openTime}
                    onChange={(event) =>
                      setFieldForm((prev) => ({
                        ...prev,
                        openTime: event.target.value,
                      }))
                    }
                    required
                  />
                </label>
                <label className="control">
                  Giờ đóng
                  <input
                    type="time"
                    value={fieldForm.closeTime}
                    onChange={(event) =>
                      setFieldForm((prev) => ({
                        ...prev,
                        closeTime: event.target.value,
                      }))
                    }
                    required
                  />
                </label>
                <label className="control control--span-2">
                  Upload ảnh
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={uploadImage}
                  />
                </label>
                <div className="modal-actions control--span-2">
                  <button
                    className="button button--ghost"
                    type="button"
                    onClick={closeFieldDialog}
                  >
                    Hủy
                  </button>
                  <button
                    className="button"
                    type="submit"
                    disabled={saving || uploading}
                  >
                    {saving ? "Đang lưu..." : "Lưu"}
                  </button>
                </div>
              </form>
            ) : null}
            {fieldDialogMode === "delete" && activeField ? (
              <>
                <h2 className="section-title">Xóa sân</h2>
                <p className="muted">
                  Xác nhận xóa sân <strong>{activeField.name}</strong>?
                </p>
                <div className="modal-actions">
                  <button
                    className="button button--ghost"
                    onClick={closeFieldDialog}
                  >
                    Hủy
                  </button>
                  <button
                    className="button button--danger"
                    onClick={deleteField}
                    disabled={saving}
                  >
                    {saving ? "Đang xóa..." : "Xóa"}
                  </button>
                </div>
              </>
            ) : null}
            {fieldDialogMode === "maintenance" && activeField ? (
              <div style={{ width: 800, maxWidth: "100%" }}>
                <div className="section-head">
                  <h2 className="section-title">
                    Bảo trì sân: {activeField.name}
                  </h2>
                  <div className="toolbar">
                    {editingMaintenanceId !== null ? (
                      <button
                        type="button"
                        className="button button--ghost"
                        onClick={resetMaintenanceForm}
                      >
                        Hủy sửa
                      </button>
                    ) : null}
                    <button
                      type="button"
                      className="button button--ghost"
                      onClick={closeFieldDialog}
                    >
                      Đóng
                    </button>
                  </div>
                </div>
                <form
                  className="admin-field-form"
                  onSubmit={saveMaintenance}
                  style={{
                    paddingBottom: 24,
                    marginBottom: 24,
                    borderBottom: "1px solid var(--line)",
                  }}
                >
                  <label className="control">
                    Ngày
                    <input
                      type="date"
                      value={maintenanceForm.date}
                      onChange={(event) =>
                        setMaintenanceForm((prev) => ({
                          ...prev,
                          date: event.target.value,
                        }))
                      }
                      required
                    />
                  </label>
                  <label className="control">
                    Kiểu bảo trì
                    <select
                      value={maintenanceForm.mode}
                      onChange={(event) =>
                        setMaintenanceForm((prev) => ({
                          ...prev,
                          mode: event.target.value as MaintenanceMode,
                        }))
                      }
                    >
                      <option value="day">Theo ngày</option>
                      <option value="time_range">Theo giờ</option>
                    </select>
                  </label>
                  {maintenanceForm.mode === "time_range" ? (
                    <>
                      <label className="control">
                        Từ giờ
                        <input
                          type="time"
                          value={maintenanceForm.startTime ?? ""}
                          onChange={(event) =>
                            setMaintenanceForm((prev) => ({
                              ...prev,
                              startTime: event.target.value,
                            }))
                          }
                          required
                        />
                      </label>
                      <label className="control">
                        Đến giờ
                        <input
                          type="time"
                          value={maintenanceForm.endTime ?? ""}
                          onChange={(event) =>
                            setMaintenanceForm((prev) => ({
                              ...prev,
                              endTime: event.target.value,
                            }))
                          }
                          required
                        />
                      </label>
                    </>
                  ) : null}
                  <label className="control control--span-2">
                    Ghi chú
                    <textarea
                      rows={2}
                      value={maintenanceForm.note}
                      onChange={(event) =>
                        setMaintenanceForm((prev) => ({
                          ...prev,
                          note: event.target.value,
                        }))
                      }
                    />
                  </label>
                  <div className="modal-actions control--span-2">
                    <button className="button" type="submit" disabled={saving}>
                      {saving
                        ? "Đang lưu..."
                        : editingMaintenanceId !== null
                          ? "Cập nhật bảo trì"
                          : "Tạo lịch bảo trì"}
                    </button>
                  </div>
                </form>
                <div className="section-head">
                  <h3 className="section-title" style={{ fontSize: "1.1rem" }}>
                    Lịch bảo trì
                  </h3>
                </div>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Ngày</th>
                        <th>Kiểu</th>
                        <th>Thời gian</th>
                        <th>Ghi chú</th>
                        <th>Thao tác</th>
                      </tr>
                    </thead>
                    <tbody>
                      {maintenances.filter(
                        (item) => item.fieldId === activeField.id,
                      ).length === 0 ? (
                        <tr>
                          <td colSpan={5} className="muted">
                            Chưa có lịch bảo trì.
                          </td>
                        </tr>
                      ) : (
                        maintenances
                          .filter((item) => item.fieldId === activeField.id)
                          .map((item) => (
                            <tr key={item.id}>
                              <td>{item.date}</td>
                              <td>
                                {item.mode === "day" ? "Theo ngày" : "Theo giờ"}
                              </td>
                              <td>
                                {item.mode === "day"
                                  ? "Cả ngày"
                                  : `${item.startTime} - ${item.endTime}`}
                              </td>
                              <td>{item.note || "-"}</td>
                              <td>
                                <div className="toolbar">
                                  <button
                                    type="button"
                                    className="button button--ghost button--icon"
                                    title="Sửa"
                                    onClick={() => startEditMaintenance(item)}
                                  >
                                    <Pencil size={16} />
                                  </button>
                                  <button
                                    type="button"
                                    className="button button--danger button--icon"
                                    title="Xóa"
                                    onClick={() => deleteMaintenance(item.id)}
                                  >
                                    <Trash2 size={16} />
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
            ) : null}
          </section>
        </div>
      ) : null}
    </SiteShell>
  );
}
