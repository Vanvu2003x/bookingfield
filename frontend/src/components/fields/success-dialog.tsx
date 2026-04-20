"use client";

import { Alert } from "antd";
import { CheckCircle2, Wallet } from "lucide-react";
import { BookingSuccessData } from "./types";

type SuccessDialogProps = {
  data: BookingSuccessData;
  onClose: () => void;
};

export function SuccessDialog({ data, onClose }: SuccessDialogProps) {
  return (
    <div className="success-dialog animate-rise">
      <div style={{ textAlign: "center", padding: "20px 0" }}>
        <div className="status-chip status-chip--ok" style={{ fontSize: "1.1rem", padding: "8px 24px", marginBottom: 16 }}>
          <CheckCircle2 size={18} style={{ display: "inline", verticalAlign: "bottom", marginRight: 4 }} />
          Đặt Sân Thành Công
        </div>
        <p className="muted" style={{ margin: "0 0 16px" }}>
          Ngày: <strong>{data.date}</strong> | Giờ: <strong>{data.startTime} - {data.endTime}</strong>
        </p>

        <div className="surface surface--soft" style={{ display: "inline-block", padding: 20, borderRadius: 16, marginBottom: 20, maxWidth: "100%" }}>
          <p style={{ margin: "0 0 12px", fontWeight: 600 }}>
            <Wallet size={16} style={{ display: "inline", verticalAlign: "text-bottom", marginRight: 4 }} />
            Vui lòng quét QR bên dưới để cọc giữ chỗ
          </p>
          <img
            src={`https://img.vietqr.io/image/MB-0963575203-compact2.png?amount=${data.price}&addInfo=THANH TOAN SAN ${data.id}`}
            alt="VietQR MBBank"
            style={{ width: 220, height: 220, borderRadius: 12, border: "1px solid var(--line)" }}
          />
          <p style={{ margin: "12px 0 12px", fontSize: "1.1rem", color: "var(--accent-strong)", fontWeight: 800 }}>
            Số tiền: {Number(data.price).toLocaleString("vi-VN")} VND
          </p>
          <Alert
            type="warning"
            showIcon
            message="Lưu ý: Vui lòng đợi quản lý sân duyệt yêu cầu sau khi bạn đã thanh toán."
          />
        </div>
      </div>

      <div style={{ display: "flex", justifyContent: "center", gap: 12 }}>
        <button className="button button--large" onClick={onClose} style={{ background: "var(--ok)", borderColor: "var(--ok)" }}>
          Tôi đã thanh toán
        </button>
        <button className="button button--ghost button--large" onClick={onClose}>
          Đóng lệnh
        </button>
      </div>
    </div>
  );
}
