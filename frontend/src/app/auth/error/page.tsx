"use client";

import Link from "next/link";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Alert } from "antd";

function OAuthErrorContent() {
  const searchParams = useSearchParams();
  const text = searchParams.get("message") || "Đăng nhập OAuth thất bại.";

  return (
    <section className="surface animate-rise">
      <div className="section-head">
        <h1 className="section-title">Đăng nhập OAuth thất bại</h1>
      </div>
      <Alert type="error" showIcon message={text} />
      <div className="toolbar" style={{ marginTop: 12 }}>
        <Link href="/login" className="button">
          Đến trang đăng nhập
        </Link>
        <Link href="/register" className="button button--ghost">
          Tạo tài khoản
        </Link>
        <Link href="/" className="button button--ghost">
          Trang chủ
        </Link>
      </div>
    </section>
  );
}

export default function OAuthErrorPage() {
  return (
    <main className="app-shell">
      <div className="container app-stack">
        <Suspense fallback={<section className="surface">Đang tải...</section>}>
          <OAuthErrorContent />
        </Suspense>
      </div>
    </main>
  );
}
