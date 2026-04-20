"use client";

import { AlertCircle } from "lucide-react";
import { Alert } from "antd";
import { Slot } from "./types";

type ConfirmDialogProps = {
  slot: Slot;
  loading: boolean;
  onCancel: () => void;
  onConfirm: () => void;
  message?: string;
};

export function ConfirmDialog({ slot, loading, onCancel, onConfirm, message }: ConfirmDialogProps) {
  return (
    <div className="modal-backdrop" style={{ zIndex: 110 }}>
      <div className="modal-card animated-modal" style={{ maxWidth: 420, textAlign: "center", padding: "30px 24px" }}>
        <AlertCircle size={52} style={{ color: "var(--accent)", margin: "0 auto 16px" }} />
        <h3 style={{ fontSize: "1.4rem", margin: "0 0 10px" }}>Xác nhận đặt sân</h3>
        <p className="muted" style={{ fontSize: "1.05rem", margin: "0 0 24px" }}>
          Bạn có chắc chắn muốn đặt sân lúc <strong>{slot.startTime} - {slot.endTime}</strong> không?
        </p>
        <div style={{ display: "flex", gap: "12px", justifyContent: "center" }}>
          <button className="button button--ghost" onClick={onCancel} disabled={loading}>
            Hủy bỏ
          </button>
          <button className="button" onClick={onConfirm} disabled={loading}>
            {loading ? "Đang xử lý..." : "Đồng ý đặt"}
          </button>
        </div>
        {message ? <Alert type="warning" showIcon style={{ marginTop: 16 }} message={message} /> : null}
      </div>
    </div>
  );
}

type WarningDialogProps = {
  message: string;
  onClose: () => void;
};

export function WarningDialog({ message, onClose }: WarningDialogProps) {
  return (
    <div className="modal-backdrop" style={{ zIndex: 110 }}>
      <div className="modal-card animated-modal" style={{ maxWidth: 420, textAlign: "center", padding: "30px 24px" }}>
        <AlertCircle size={52} style={{ color: "var(--danger)", margin: "0 auto 16px" }} />
        <h3 style={{ fontSize: "1.4rem", margin: "0 0 10px" }}>Không thể đặt</h3>
        <p className="muted" style={{ fontSize: "1.05rem", margin: "0 0 24px" }}>
          {message}
        </p>
        <div style={{ display: "flex", justifyContent: "center" }}>
          <button className="button button--danger" onClick={onClose}>
            Đã hiểu
          </button>
        </div>
      </div>
    </div>
  );
}
