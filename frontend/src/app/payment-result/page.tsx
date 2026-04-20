"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Alert } from "antd";

function PaymentResultInner() {
  const params = useSearchParams();
  const status = params.get("status");
  const message = params.get("message");
  const bookingId = params.get("bookingId");

  return (
    <section className="surface animate-rise">
      <div className="section-head">
        <h1 className="section-title">Kết quả thanh toán</h1>
      </div>

      <Alert
        type={status === "success" ? "success" : "warning"}
        showIcon
        message={`Trạng thái: ${status ?? "Không xác định"}`}
        description={message ?? undefined}
      />

      {bookingId ? <p style={{ marginTop: 12 }}>Mã booking: #{bookingId}</p> : null}

      <div className="toolbar" style={{ marginTop: 12 }}>
        <Link href="/fields" className="button">
          Tiếp tục đặt sân
        </Link>
        <Link href="/" className="button button--ghost">
          Về trang chủ
        </Link>
      </div>
    </section>
  );
}

export default function PaymentResultPage() {
  return (
    <main className="app-shell">
      <div className="container app-stack">
        <Suspense fallback={<section className="surface">Đang tải...</section>}>
          <PaymentResultInner />
        </Suspense>
      </div>
    </main>
  );
}
