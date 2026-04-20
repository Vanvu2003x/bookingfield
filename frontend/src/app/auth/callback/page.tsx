"use client";

import Link from "next/link";
import { Suspense, useEffect, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Alert } from "antd";
import { setAccessToken } from "@/lib/client-auth";
import { toast } from "@/lib/ui-toast";

function CallbackInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = useMemo(() => searchParams.get("accessToken"), [searchParams]);

  useEffect(() => {
    if (!token) return;
    setAccessToken(token);
    toast.success("Đăng nhập OAuth thành công.");
    router.replace("/fields");
  }, [token, router]);

  if (!token) {
    return (
      <Alert
        type="warning"
        showIcon
        message={
          <span>
            Callback OAuth thiếu access token. Quay lại <Link href="/login">trang đăng nhập</Link>.
          </span>
        }
      />
    );
  }

  return <Alert type="info" showIcon message="Đang xử lý đăng nhập OAuth..." />;
}

export default function OAuthCallbackPage() {
  return (
    <main className="app-shell">
      <div className="container app-stack">
        <Suspense fallback={<section className="surface">Đang tải...</section>}>
          <CallbackInner />
        </Suspense>
      </div>
    </main>
  );
}
