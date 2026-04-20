"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Alert } from "antd";
import { SiteShell } from "@/components/site-shell";
import { apiFetch } from "@/lib/api-client";
import { getAccessToken } from "@/lib/client-auth";
import { toast } from "@/lib/ui-toast";

type Me = {
  id: number;
  fullName: string;
  email: string;
  roleName: "user" | "admin";
};

const roleLabel: Record<Me["roleName"], string> = {
  user: "Người dùng",
  admin: "Quản trị viên"
};

export default function AccountPage() {
  const [me, setMe] = useState<Me | null>(null);
  const [fullName, setFullName] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [needLogin, setNeedLogin] = useState(false);

  useEffect(() => {
    const token = getAccessToken();
    if (!token) {
      setNeedLogin(true);
      toast.warning("Bạn cần đăng nhập để xem thông tin tài khoản.");
      return;
    }

    setLoading(true);
    apiFetch<Me>("/auth/me")
      .then((data) => {
        setMe(data);
        setFullName(data.fullName);
      })
      .catch((error) => {
        toast.error(error instanceof Error ? error.message : "Không tải được thông tin tài khoản.");
      })
      .finally(() => setLoading(false));
  }, []);

  const handleUpdateName = async () => {
    if (!me) return;

    const nextName = fullName.trim();
    if (nextName.length < 2) {
      toast.warning("Tên hiển thị phải có ít nhất 2 ký tự.");
      return;
    }

    if (nextName === me.fullName) {
      toast.info("Tên hiện tại chưa thay đổi.");
      return;
    }

    setSaving(true);
    try {
      const updated = await apiFetch<Me>("/auth/profile", {
        method: "PUT",
        body: JSON.stringify({ fullName: nextName })
      });
      setMe(updated);
      setFullName(updated.fullName);
      window.dispatchEvent(new Event("auth:profile-updated"));
      toast.success("Cập nhật tên thành công.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Không thể cập nhật tên.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <SiteShell>
      <section className="account-hero animate-rise">
        <div className="account-hero__veil" />
        <div className="account-hero__inner">
          <p className="account-hero__eyebrow">Hồ sơ người dùng</p>
          <h1>Quản lý tài khoản cá nhân</h1>
          <p>
            Cập nhật tên hiển thị để đồng bộ thông tin khi đặt sân, theo dõi đơn và nhận thông báo trong toàn bộ hệ thống.
          </p>
        </div>
      </section>

      <section className="account-grid animate-rise delay-2">
        <article className="surface account-panel account-panel--profile">
          <div className="account-profile-head">
            <div className="account-avatar" aria-hidden="true">
              {me?.fullName?.trim()?.charAt(0)?.toUpperCase() || "U"}
            </div>
            <div>
              <h2 className="section-title">Thông tin cơ bản</h2>
              <p className="muted">Thông tin này dùng cho các đơn đặt sân của bạn.</p>
            </div>
          </div>

          {loading ? (
            <p className="muted">Đang tải thông tin tài khoản...</p>
          ) : me ? (
            <div className="account-facts">
              <div>
                <span>Họ và tên</span>
                <strong>{me.fullName}</strong>
              </div>
              <div>
                <span>Email</span>
                <strong>{me.email}</strong>
              </div>
              <div>
                <span>Vai trò</span>
                <strong>{roleLabel[me.roleName]}</strong>
              </div>
            </div>
          ) : (
            <p className="muted">Chưa có dữ liệu tài khoản.</p>
          )}
        </article>

        <article className="surface account-panel">
          <div className="section-head">
            <h2 className="section-title">Cập nhật tên hiển thị</h2>
          </div>
          <p className="muted">Bạn có thể đổi tên bất kỳ lúc nào. Email và vai trò được hệ thống quản lý cố định.</p>

          <div className="app-stack">
            <label className="control">
              Tên mới
              <input
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                placeholder="Nhập họ và tên"
                disabled={!me || loading || saving}
              />
            </label>
            <div className="toolbar">
              <button
                type="button"
                className="button button--large"
                onClick={handleUpdateName}
                disabled={!me || loading || saving}
              >
                {saving ? "Đang lưu..." : "Lưu thay đổi"}
              </button>
              <button
                type="button"
                className="button button--ghost button--large"
                disabled={!me || loading || saving}
                onClick={() => setFullName(me?.fullName ?? "")}
              >
                Đặt lại
              </button>
            </div>
          </div>

          <div className="section-head" style={{ marginTop: 14 }}>
            <h2 className="section-title">Điều hướng nhanh</h2>
          </div>
          <div className="toolbar">
            <Link href="/my-bookings" className="button button--ghost">
              Booking của tôi
            </Link>
            <Link href="/change-password" className="button button--ghost">
              Đổi mật khẩu
            </Link>
            <Link href="/fields" className="button">
              Đặt sân ngay
            </Link>
            <Link href="/lien-he" className="button button--ghost">
              Liên hệ hỗ trợ
            </Link>
          </div>
        </article>
      </section>

      {needLogin ? (
        <Alert
          type="warning"
          showIcon
          message={
            <span>
              Bạn cần đăng nhập để xem thông tin tài khoản.{" "}
              <Link href="/login" className="auth-link">
                Đăng nhập ngay
              </Link>
            </span>
          }
        />
      ) : null}

      <section className="surface animate-rise delay-3">
        <div className="section-head">
          <h2 className="section-title">Bảo mật tài khoản</h2>
        </div>
        <p className="muted">
          Nếu nghi ngờ tài khoản bị lộ thông tin, hãy đổi mật khẩu ngay và đăng xuất trên các thiết bị khác.
        </p>
        <div className="toolbar">
          <Link href="/change-password" className="button">
            Đổi mật khẩu ngay
          </Link>
        </div>
      </section>
    </SiteShell>
  );
}
