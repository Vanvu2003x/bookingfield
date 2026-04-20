import Link from "next/link";
import Image from "next/image";
import { SiteShell } from "@/components/site-shell";

export default function LienHePage() {
  return (
    <SiteShell mode="marketing" hideStatusBar>
      <section className="page-hero animate-rise">
        <Image
          src="/branding/contact-banner-ai.png"
          alt="Liên hệ sân bóng đá phủi"
          fill
          className="page-hero__image"
          sizes="100vw"
        />
        <div className="page-hero__veil" />
        <div className="page-hero__content">
          <p className="brand-kicker">Liên hệ</p>
          <h1>Kết nối với chúng tôi để triển khai đặt sân cho cơ sở của bạn.</h1>
          <p>
            Bạn có thể liên hệ để được tư vấn luồng booking phù hợp,
            cách quản lý bảo trì sân và phân quyền vận hành cho đội ngũ.
          </p>
        </div>
      </section>

      <section className="contact-layout animate-rise delay-2">
        <article className="surface">
          <h2 className="section-title">Thông tin liên hệ</h2>
          <div className="contact-list">
            <p><strong>Hotline:</strong> 0963 575 203</p>
            <p><strong>Email:</strong> sales@sanbongdaphui.vn</p>
            <p><strong>Thời gian hỗ trợ:</strong> 08:00 - 22:00 (Thứ 2 - Chủ nhật)</p>
            <p><strong>Địa chỉ:</strong> 123 Nguyễn Văn Linh, Quận 7, TP.HCM</p>
          </div>
          <div className="hero__actions" style={{ marginTop: 10 }}>
            <a href="tel:0963575203" className="button">Gọi ngay</a>
            <a href="mailto:sales@sanbongdaphui.vn" className="button button--ghost">Gửi email</a>
          </div>
        </article>

        <article className="surface contact-form-wrap">
          <h2 className="section-title">Để lại nhu cầu</h2>
          <form className="app-stack" action="mailto:sales@sanbongdaphui.vn" method="post" encType="text/plain">
            <label className="control">
              Họ và tên
              <input name="fullName" placeholder="Ví dụ: Nguyễn Văn A" required />
            </label>
            <label className="control">
              Số điện thoại
              <input name="phone" placeholder="09xx xxx xxx" required />
            </label>
            <label className="control">
              Nhu cầu
              <textarea name="need" rows={4} placeholder="Mô tả số lượng sân, cách vận hành hiện tại..." required />
            </label>
            <button type="submit" className="button button--large">Gửi thông tin</button>
          </form>
          <p className="muted text-sm" style={{ marginTop: 10 }}>
            Chúng tôi sẽ phản hồi trong vòng 24 giờ làm việc.
          </p>
        </article>
      </section>

      <section className="surface animate-rise delay-3">
        <div className="section-head">
          <h2 className="section-title">Bạn muốn bắt đầu ngay?</h2>
        </div>
        <p className="muted">Bạn có thể trải nghiệm luồng đặt sân trực tiếp trước khi quyết định triển khai.</p>
        <div className="hero__actions">
          <Link href="/fields" className="button">Mở trang đặt sân</Link>
          <Link href="/gioi-thieu" className="button button--ghost">Xem thêm giới thiệu</Link>
        </div>
      </section>
    </SiteShell>
  );
}
