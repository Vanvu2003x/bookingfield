"use client";

import { FormEvent, useState } from "react";
import { SiteShell } from "@/components/site-shell";
import { apiFetch } from "@/lib/api-client";
import { setAccessToken } from "@/lib/client-auth";
import { toast } from "@/lib/ui-toast";

type MockLoginResponse = {
  accessToken: string;
};

export default function MockLoginPage() {
  const [email, setEmail] = useState("admin@sanphui.vn");
  const [fullName, setFullName] = useState("Admin Sân Phủi");
  const [role, setRole] = useState<"user" | "admin">("admin");

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    try {
      const data = await apiFetch<MockLoginResponse>("/auth/mock-login", {
        method: "POST",
        body: JSON.stringify({ email, fullName, role })
      });
      setAccessToken(data.accessToken);
      toast.success("Mock login thành công.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Mock login thất bại.");
    }
  };

  return (
    <SiteShell>
      <section className="surface animate-rise" style={{ maxWidth: 560 }}>
        <div className="section-head">
          <h1 className="section-title">Mock Login (chỉ local)</h1>
        </div>

        <form className="app-stack" onSubmit={onSubmit}>
          <label className="control">
            Email
            <input value={email} onChange={(event) => setEmail(event.target.value)} />
          </label>

          <label className="control">
            Họ tên
            <input value={fullName} onChange={(event) => setFullName(event.target.value)} />
          </label>

          <label className="control">
            Vai trò
            <select value={role} onChange={(event) => setRole(event.target.value as typeof role)}>
              <option value="user">Người dùng</option>
              <option value="admin">Quản trị viên</option>
            </select>
          </label>

          <button className="button" type="submit">
            Đăng nhập
          </button>
        </form>
      </section>
    </SiteShell>
  );
}
