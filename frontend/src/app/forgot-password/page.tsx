"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { Alert } from "antd";
import { SiteShell } from "@/components/site-shell";
import { apiFetch } from "@/lib/api-client";
import { toast } from "@/lib/ui-toast";

type ForgotPasswordResponse = {
  message: string;
  resetToken: string | null;
  expiresAt: string | null;
};

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [feedback, setFeedback] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setResetToken("");
    setFeedback("");
    setIsSubmitting(true);

    try {
      const data = await apiFetch<ForgotPasswordResponse>("/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify({ email })
      });
      setFeedback(data.message);
      if (data.resetToken) {
        setResetToken(data.resetToken);
      }
      toast.success(data.message);
    } catch (error) {
      const text = error instanceof Error ? error.message : "Không thể xử lý yêu cầu quên mật khẩu.";
      setFeedback(text);
      toast.error(text);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SiteShell mode="app" hideStatusBar>
      <section className="surface animate-rise" style={{ maxWidth: 560, margin: "0 auto" }}>
        <div className="section-head">
          <h1 className="section-title">Quên mật khẩu</h1>
        </div>

        <p className="muted">Nhập email để nhận mã đặt lại mật khẩu.</p>

        <form className="app-stack" onSubmit={handleSubmit}>
          <label className="control">
            Email
            <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
          </label>

          <button className="button button--large" type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Đang gửi..." : "Gửi mã xác minh"}
          </button>
        </form>

        <div className="auth-bottom-links">
          <p>
            Đã có mã?{' '}
            <Link href="/reset-password" className="auth-link">
              Đặt lại mật khẩu
            </Link>
          </p>
          <p>
            Quay lại{' '}
            <Link href="/login" className="auth-link">
              Đăng nhập
            </Link>
          </p>
        </div>
      </section>

      {feedback ? (
        <Alert
          style={{ maxWidth: 560, margin: "0 auto" }}
          type={resetToken ? "success" : "warning"}
          showIcon
          message={feedback}
          description={
            resetToken ? (
              <span>
                Reset token (dev): <code>{resetToken}</code>
              </span>
            ) : undefined
          }
        />
      ) : null}
    </SiteShell>
  );
}
