"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { SiteShell } from "@/components/site-shell";
import { apiFetch } from "@/lib/api-client";
import { toast } from "@/lib/ui-toast";

type ResetPasswordResponse = {
  message: string;
};

export default function ResetPasswordPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);

    try {
      const data = await apiFetch<ResetPasswordResponse>("/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({ email, resetToken, newPassword })
      });
      toast.success(data.message);
      setTimeout(() => router.push("/login"), 900);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Đặt lại mật khẩu thất bại.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SiteShell mode="app" hideStatusBar>
      <section className="surface animate-rise" style={{ maxWidth: 560, margin: "0 auto" }}>
        <div className="section-head">
          <h1 className="section-title">Đặt lại mật khẩu</h1>
        </div>

        <form className="app-stack" onSubmit={handleSubmit}>
          <label className="control">
            Email
            <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
          </label>

          <label className="control">
            Mã đặt lại
            <input value={resetToken} onChange={(event) => setResetToken(event.target.value)} required />
          </label>

          <label className="control">
            Mật khẩu mới
            <input type="password" minLength={8} value={newPassword} onChange={(event) => setNewPassword(event.target.value)} required />
          </label>

          <button className="button button--large" type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Đang đặt lại..." : "Đặt lại mật khẩu"}
          </button>
        </form>

        <div className="auth-bottom-links">
          <p>
            Quay lại{' '}
            <Link href="/login" className="auth-link">
              Đăng nhập
            </Link>
          </p>
        </div>
      </section>
    </SiteShell>
  );
}
