"use client";

import { Alert } from "antd";
import { Slot } from "./types";

type SlotGridProps = {
  slots: Slot[];
  slotLoading: boolean;
  bookingLoadingStart: string | null;
  handleSlotClick: (slot: Slot) => void;
  statusLabels: Record<string, string>;
};

export function SlotGrid({ slots, slotLoading, bookingLoadingStart, handleSlotClick, statusLabels }: SlotGridProps) {
  if (slotLoading && !slots.length) {
    return <Alert type="info" showIcon message="Đang kiểm tra khung giờ..." />;
  }

  if (!slots.length) {
    return <Alert type="warning" showIcon style={{ gridColumn: "1/-1" }} message="Chưa có dữ liệu khung giờ cho ngày này." />;
  }

  return (
    <div className="slot-grid">
      {slots.map((slot) => {
        const isAvailable = slot.status === "available";
        return (
          <button
            key={`${slot.startTime}-${slot.endTime}`}
            className={`slot-item slot-item--${slot.status}`}
            disabled={bookingLoadingStart === slot.startTime}
            style={{ cursor: "pointer" }}
            onClick={() => handleSlotClick(slot)}
          >
            <strong>
              {slot.startTime} - {slot.endTime}
            </strong>
            <span>{statusLabels[slot.status]}</span>
            {isAvailable ? <small>{bookingLoadingStart === slot.startTime ? "Đang đặt..." : "Bấm để đặt"}</small> : null}
          </button>
        );
      })}
    </div>
  );
}
