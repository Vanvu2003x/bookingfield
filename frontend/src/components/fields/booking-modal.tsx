"use client";

import Link from "next/link";
import { Alert } from "antd";
import { X, Clock, Calendar } from "lucide-react";
import { BookingSuccessData, Field, FieldSlotsResponse, Slot } from "./types";
import { SlotGrid } from "./slot-grid";
import { SuccessDialog } from "./success-dialog";
import { ConfirmDialog, WarningDialog } from "./dialogs";

type BookingModalProps = {
  isOpen: boolean;
  field: Field | null;
  selectedDate: string;
  setSelectedDate: (date: string) => void;
  slotsData: FieldSlotsResponse | null;
  slotLoading: boolean;
  bookingLoadingStart: string | null;
  bookingMessage: string;
  bookingSuccess: BookingSuccessData | null;
  confirmSlot: Slot | null;
  setConfirmSlot: (slot: Slot | null) => void;
  slotWarning: string | null;
  setSlotWarning: (msg: string | null) => void;
  onClose: () => void;
  onSlotClick: (slot: Slot) => void;
  onExecuteBooking: () => void;
  statusLabels: Record<string, string>;
};

export function BookingModal({
  isOpen,
  field,
  selectedDate,
  setSelectedDate,
  slotsData,
  slotLoading,
  bookingLoadingStart,
  bookingMessage,
  bookingSuccess,
  confirmSlot,
  setConfirmSlot,
  slotWarning,
  setSlotWarning,
  onClose,
  onSlotClick,
  onExecuteBooking,
  statusLabels
}: BookingModalProps) {
  if (!isOpen) return null;

  return (
    <>
      {field && (
        <div className="modal-backdrop" onClick={onClose} style={{ zIndex: 100 }}>
          <div className="modal-card animated-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 700 }}>
            <div className="booking-modal-head">
              <div>
                <h2 className="booking-modal-title">Lịch Đặt Sân: {field.name}</h2>
                <p className="booking-modal-subtitle">
                  <Clock size={15} /> Hoạt động từ {field.openTime} đến {field.closeTime}
                </p>
              </div>
              <button className="button--icon button--ghost" onClick={onClose} style={{ background: "#f0f0f0", border: "none" }}>
                <X size={20} />
              </button>
            </div>

            {bookingSuccess ? (
              <SuccessDialog data={bookingSuccess} onClose={onClose} />
            ) : (
              <>
                <div className="date-picker-wrap">
                  <label className="control">
                    <strong>
                      <Calendar size={18} style={{ display: "inline", verticalAlign: "middle", marginRight: 6 }} />
                      Chọn ngày đặt:
                    </strong>
                    <div style={{ display: "flex", gap: "10px" }}>
                      <input type="date" value={selectedDate} onChange={(event) => setSelectedDate(event.target.value)} style={{ maxWidth: 220 }} />
                      {slotLoading ? <span className="muted" style={{ alignSelf: "center" }}>Đang tải...</span> : null}
                    </div>
                  </label>
                </div>

                {bookingMessage ? <Alert type="warning" showIcon style={{ marginBottom: 16 }} message={bookingMessage} /> : null}

                <div style={{ marginBottom: 16 }}>
                  <strong>Khung giờ hiện có:</strong>
                  <div className="slot-legend" style={{ marginTop: 8 }}>
                    <span className="slot-pill slot-pill--available">Trống</span>
                    <span className="slot-pill slot-pill--booked">Đã đặt</span>
                    <span className="slot-pill slot-pill--maintenance">Bảo trì</span>
                  </div>
                </div>

                <SlotGrid
                  slots={slotsData?.slots || []}
                  slotLoading={slotLoading}
                  bookingLoadingStart={bookingLoadingStart}
                  handleSlotClick={onSlotClick}
                  statusLabels={statusLabels}
                />

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginTop: 24,
                    paddingTop: 16,
                    borderTop: "1px dashed #e2e8f0"
                  }}
                >
                  <p className="muted text-sm" style={{ margin: 0 }}>
                    Bạn cần{' '}
                    <Link href="/login" className="auth-link" style={{ padding: "2px 8px", fontSize: "0.8rem", borderRadius: "6px" }}>
                      đăng nhập
                    </Link>{' '}
                    để đặt sân
                  </p>
                  <button className="button button--ghost" onClick={onClose}>
                    Đóng
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {confirmSlot && !bookingSuccess ? (
        <ConfirmDialog slot={confirmSlot} loading={!!bookingLoadingStart} onCancel={() => setConfirmSlot(null)} onConfirm={onExecuteBooking} message={bookingMessage} />
      ) : null}

      {slotWarning ? <WarningDialog message={slotWarning} onClose={() => setSlotWarning(null)} /> : null}
    </>
  );
}
