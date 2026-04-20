"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { apiFetch } from "@/lib/api-client";
import { clearAccessToken, getAccessToken } from "@/lib/client-auth";
import { toast } from "@/lib/ui-toast";
import { LogOut, User, Settings } from "lucide-react";

type Me = {
  id: number;
  fullName: string;
  email: string;
  roleName: "user" | "admin";
};

type SiteShellProps = {
  children: React.ReactNode;
  mode?: "marketing" | "app";
  hideStatusBar?: boolean;
};

const roleLabel: Record<Me["roleName"], string> = {
  user: "Người dùng",
  admin: "Quản trị"
};

export const SiteShell = ({ children, mode = "app", hideStatusBar = false }: SiteShellProps) => {
  const pathname = usePathname();
  const [me, setMe] = useState<Me | null>(null);

  useEffect(() => {
    let mounted = true;

    const syncCurrentUser = () => {
      const token = getAccessToken();
      if (!token) {
        if (mounted) setMe(null);
        return;
      }

      apiFetch<Me>("/auth/me")
        .then((data) => {
          if (mounted) setMe(data);
        })
        .catch(() => {
          clearAccessToken();
          if (mounted) setMe(null);
          toast.warning("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.");
        });
    };

    syncCurrentUser();
    window.addEventListener("auth:profile-updated", syncCurrentUser);

    return () => {
      mounted = false;
      window.removeEventListener("auth:profile-updated", syncCurrentUser);
    };
  }, []);

  const handleLogout = async () => {
    try {
      await apiFetch("/auth/logout", { method: "POST" });
    } catch {
      // Keep logout smooth on client.
    }

    clearAccessToken();
    setMe(null);
    toast.success("Đã đăng xuất.");
  };

  const mainNav = [
    { href: "/", label: "Trang chủ" },
    { href: "/fields", label: "Đặt sân" },
    { href: "/gioi-thieu", label: "Giới thiệu" },
    { href: "/lien-he", label: "Liên hệ" }
  ];

  const isLinkActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <>
      <header className="site-header">
        <div className="container site-header__inner">
          <div className="brand-cluster">
            <Link href="/" className="brand">
              <Image
                src="/branding/logo-mark-ai.png"
                alt="Logo San Phui"
                width={34}
                height={34}
                className="brand__logo"
                priority
              />
              <span>Sân bóng phủi</span>
            </Link>
            <span className="brand-sub">Đặt sân thể thao</span>
          </div>

          <nav className="site-nav">
            {mainNav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`site-nav__link ${isLinkActive(item.href) ? "site-nav__link--active" : ""}`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="site-auth">
            {!me ? (
              <div className="toolbar">
                <Link className="button button--ghost" href="/login">
                  Đăng nhập
                </Link>
                <Link className="button" href="/register">
                  Đăng ký
                </Link>
              </div>
            ) : (
              <div className="toolbar">
                {me.roleName === "admin" ? (
                  <Link className="button button--ghost" href="/admin">
                    <Settings size={16} />
                    Quản trị
                  </Link>
                ) : (
                  <Link className="button button--ghost" href="/account">
                    <User size={16} />
                    Tài khoản
                  </Link>
                )}
                <button type="button" className="button button--ghost" onClick={handleLogout}>
                  <LogOut size={16} />
                  Đăng xuất
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="app-shell">
        <div className="container app-stack">
          {!hideStatusBar && mode === "app" ? (
            <>
              {me ? (
                <section className="surface surface--soft status-bar animate-rise">
                  <span className="status-chip status-chip--ok">{roleLabel[me.roleName]}</span>
                  <strong>{me.fullName}</strong>
                  <span className="muted">{me.email}</span>
                </section>
              ) : (
                <section className="surface surface--soft status-bar animate-rise">
                  <span className="status-chip">Khách</span>
                  <span className="muted">Bạn chưa đăng nhập.</span>
                </section>
              )}
            </>
          ) : null}
          {children}
        </div>
      </main>
    </>
  );
};
