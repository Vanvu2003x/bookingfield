"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Alert } from "antd";
import { SiteShell } from "@/components/site-shell";
import { apiFetch } from "@/lib/api-client";
import { getAccessToken } from "@/lib/client-auth";
import { toast } from "@/lib/ui-toast";

type BookingStatus = "pending_deposit" | "deposited" | "completed" | "cancelled" | "forfeited";

type Booking = {
  id: number;
  fieldId: number;
  bookingDate: string;
  startTime: string;
  endTime: string;
  status: BookingStatus;
  basePrice: number;
  depositAmount: number;
  createdAt: string;
};

const statusLabel: Record<BookingStatus, string> = {
  pending_deposit: "Chờ cọc",
  deposited: "Đã cọc",
  completed: "Hoàn tất",
  cancelled: "Đã hủy",
  forfeited: "Bỏ cọc"
};

const statusClass: Record<BookingStatus, string> = {
  pending_deposit: "status-chip status-chip--warn",
  deposited: "status-chip status-chip--ok",
  completed: "status-chip status-chip--ok",
  cancelled: "status-chip status-chip--danger",
  forfeited: "status-chip status-chip--danger"
};

export default function MyBookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(false);
  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null);
  const [statusFilter, setStatusFilter] = useState<BookingStatus | "all">("all");
  const [needLogin, setNeedLogin] = useState(false);

  const loadBookings = async () => {
    setLoading(true);
    try {
      const data = await apiFetch<Booking[]>("/bookings/me");
      setBookings(data);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Không tải được danh sách booking.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const token = getAccessToken();
    if (!token) {
      setNeedLogin(true);
      toast.warning("Bạn cần đăng nhập để xem đơn đặt sân.");
      return;
    }
    void loadBookings();
  }, []);

  const filteredBookings = useMemo(() => {
    if (statusFilter === "all") return bookings;
    return bookings.filter((booking) => booking.status === statusFilter);
  }, [bookings, statusFilter]);

  const onCancel = async (bookingId: number) => {
    setActionLoadingId(bookingId);
    try {
      await apiFetch(`/bookings/${bookingId}/cancel`, { method: "POST" });
      toast.success("Hủy booking thành công.");
      await loadBookings();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Hủy booking thất bại.");
    } finally {
      setActionLoadingId(null);
    }
  };

  return (
    <SiteShell>
      <section className="ops-banner ops-banner--bookings animate-rise">
        <div className="ops-banner__inner">
          <h1>Đơn đặt sân của tôi</h1>
          <p>Theo dõi trạng thái cọc và thao tác nhanh trên từng booking.</p>
        </div>
      </section>

      <section className="surface animate-rise">
        <div className="section-head">
          <h2 className="section-title">Bộ lọc đơn đặt</h2>
          <div className="toolbar">
            <button className="button button--ghost" onClick={loadBookings} disabled={loading}>
              {loading ? "Đang tải..." : "Tải lại"}
            </button>
            <Link href="/change-password" className="button button--ghost">
              Đổi mật khẩu
            </Link>
          </div>
        </div>

        <label className="control" style={{ maxWidth: 260 }}>
          Trạng thái
          <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as BookingStatus | "all")}>
            <option value="all">Tất cả</option>
            <option value="pending_deposit">Chờ cọc</option>
            <option value="deposited">Đã cọc</option>
            <option value="completed">Hoàn tất</option>
            <option value="cancelled">Đã hủy</option>
            <option value="forfeited">Bỏ cọc</option>
          </select>
        </label>
      </section>

      <section className="surface animate-rise">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Ngày</th>
                <th>Khung giờ</th>
                <th>Tiền sân</th>
                <th>Tiền cọc</th>
                <th>Trạng thái</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {filteredBookings.length === 0 ? (
                <tr>
                  <td colSpan={7} className="muted">
                    Chưa có booking phù hợp với bộ lọc.
                  </td>
                </tr>
              ) : (
                filteredBookings.map((booking) => (
                  <tr key={booking.id}>
                    <td>#{booking.id}</td>
                    <td>{booking.bookingDate}</td>
                    <td>
                      {booking.startTime} - {booking.endTime}
                    </td>
                    <td>{booking.basePrice.toLocaleString("vi-VN")} VND</td>
                    <td>{booking.depositAmount.toLocaleString("vi-VN")} VND</td>
                    <td>
                      <span className={statusClass[booking.status]}>{statusLabel[booking.status]}</span>
                    </td>
                    <td>
                      <div className="toolbar">
                        {booking.status === "pending_deposit" || booking.status === "deposited" ? (
                          <button
                            className="button button--danger"
                            disabled={actionLoadingId === booking.id}
                            onClick={() => onCancel(booking.id)}
                          >
                            Hủy
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {needLogin ? (
        <Alert
          type="warning"
          showIcon
          message={
            <span>
              Bạn cần đăng nhập để xem đơn đặt sân.{' '}
              <Link href="/login" className="auth-link">
                Đăng nhập ngay
              </Link>
            </span>
          }
        />
      ) : null}
    </SiteShell>
  );
}
