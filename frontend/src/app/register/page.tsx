"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { SiteShell } from "@/components/site-shell";
import { apiFetch } from "@/lib/api-client";
import { setAccessToken } from "@/lib/client-auth";
import { toast } from "@/lib/ui-toast";

type RegisterResponse = {
  accessToken: string;
  user: {
    id: number;
    fullName: string;
    email: string;
    roleName: "user" | "admin";
  };
};

export default function RegisterPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (password !== confirmPassword) {
      toast.error("Mật khẩu xác nhận không khớp.");
      return;
    }

    setIsSubmitting(true);
    try {
      const data = await apiFetch<RegisterResponse>("/auth/register", {
        method: "POST",
        body: JSON.stringify({ fullName, email, password })
      });
      setAccessToken(data.accessToken);
      toast.success("Đăng ký thành công.");
      router.push("/fields");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Đăng ký thất bại.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SiteShell mode="app" hideStatusBar>
      <section className="auth-stage animate-rise">
        <div className="auth-stage__visual auth-stage__visual--register">
          <p className="auth-stage__eyebrow">BẮT ĐẦU NGAY</p>
          <h1 className="auth-stage__title">Tạo tài khoản để đặt sân thuận tiện cho đội của bạn</h1>
          <p className="auth-stage__copy">
            Đăng ký trong vài bước để lưu thông tin, theo dõi lịch đã đặt và thao tác nhanh mỗi lần quay lại.
          </p>
          <ul className="auth-stage__list">
            <li>Lưu lịch sử đặt sân theo tài khoản cá nhân</li>
            <li>Nhận thông tin cập nhật trạng thái đơn đặt</li>
            <li>Quản lý lịch chơi linh hoạt theo từng tuần</li>
          </ul>
        </div>

        <div className="auth-stage__form">
          <div className="section-head">
            <h2 className="section-title">Đăng ký tài khoản</h2>
          </div>
          <p className="muted">Điền thông tin bên dưới để tạo tài khoản mới.</p>

          <form className="app-stack" onSubmit={handleSubmit}>
            <label className="control">
              Họ tên
              <input value={fullName} onChange={(event) => setFullName(event.target.value)} required />
            </label>

            <label className="control">
              Email
              <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
            </label>

            <label className="control">
              Mật khẩu
              <input type="password" minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} required />
            </label>

            <label className="control">
              Xác nhận mật khẩu
              <input
                type="password"
                minLength={8}
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                required
              />
            </label>

            <button className="button button--large" type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Đang tạo tài khoản..." : "Đăng ký"}
            </button>
          </form>

          <div className="auth-bottom-links">
            <p>
              Đã có tài khoản?{' '}
              <Link href="/login" className="auth-link">
                Đăng nhập ngay
              </Link>
            </p>
          </div>
        </div>
      </section>
    </SiteShell>
  );
}
