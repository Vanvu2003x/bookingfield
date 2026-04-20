"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { SiteShell } from "@/components/site-shell";
import { apiFetch, backendAuthUrl } from "@/lib/api-client";
import { setAccessToken } from "@/lib/client-auth";
import { toast } from "@/lib/ui-toast";
import { LogIn, Shield } from "lucide-react";

type LoginResponse = {
  accessToken: string;
  user: {
    id: number;
    fullName: string;
    email: string;
    roleName: "user" | "admin";
  };
};

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const googleAuthHref = backendAuthUrl("/auth/oauth/google/start");

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);

    try {
      const data = await apiFetch<LoginResponse>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password })
      });
      setAccessToken(data.accessToken);
      toast.success("Đăng nhập thành công!");
      router.push("/fields");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Đăng nhập thất bại.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SiteShell mode="app" hideStatusBar>
      <section className="auth-stage animate-rise">
        <div className="auth-stage__visual auth-stage__visual--login">
          <p className="auth-stage__eyebrow">⚽ Sân bóng đá phủi</p>
          <h1 className="auth-stage__title">Chào mừng bạn quay trở lại!</h1>
          <p className="auth-stage__copy">
            Đăng nhập để đặt sân nhanh chóng và theo dõi lịch booking của bạn mọi lúc mọi nơi.
          </p>
          <ul className="auth-stage__list">
            <li>Xem khung giờ trống theo thời gian thực</li>
            <li>Theo dõi lịch sử đặt sân và trạng thái cọc</li>
            <li>Cập nhật hoặc hủy lịch linh hoạt khi cần</li>
          </ul>
        </div>

        <div className="auth-stage__form">
          <div className="section-head">
            <h2 className="section-title">Đăng nhập tài khoản</h2>
          </div>
          
          <div style={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: 8, 
            padding: '12px 14px',
            background: 'var(--accent-lighter)',
            borderRadius: 'var(--radius-sm)',
            fontSize: '0.9rem',
            color: 'var(--accent-dark)'
          }}>
            <Shield size={18} />
            <span>Đăng nhập bằng email hoặc Google OAuth</span>
          </div>

          <form className="app-stack" onSubmit={handleSubmit}>
            <label className="control">
              <strong>Email</strong>
              <input 
                type="email" 
                value={email} 
                onChange={(event) => setEmail(event.target.value)} 
                placeholder="your@email.com"
                required 
              />
            </label>

            <label className="control">
              <strong>Mật khẩu</strong>
              <input 
                type="password" 
                value={password} 
                onChange={(event) => setPassword(event.target.value)} 
                placeholder="••••••••"
                required 
              />
            </label>

            <button 
              className="button button--large" 
              type="submit" 
              disabled={isSubmitting}
              style={{ marginTop: 8 }}
            >
              {isSubmitting ? (
                <>Đang đăng nhập...</>
              ) : (
                <>
                  <LogIn size={18} />
                  Đăng nhập
                </>
              )}
            </button>
          </form>

          <a 
            className="button button--ghost button--large auth-oauth-btn" 
            href={googleAuthHref}
            style={{ marginTop: 4 }}
          >
            <span className="google-icon" aria-hidden="true">
              <img src="/icons/google.svg" alt="" width="18" height="18" />
            </span>
            Đăng nhập bằng Google
          </a>

          <div className="auth-bottom-links">
            <p>
              Chưa có tài khoản?{' '}
              <Link href="/register" className="auth-link">
                Đăng ký ngay
              </Link>
            </p>
            <p>
              Quên mật khẩu?{' '}
              <Link href="/forgot-password" className="auth-link">
                Khôi phục
              </Link>
            </p>
          </div>
        </div>
      </section>
    </SiteShell>
  );
}
