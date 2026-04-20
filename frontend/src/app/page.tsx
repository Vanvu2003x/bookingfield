import Link from "next/link";
import Image from "next/image";
import { SiteShell } from "@/components/site-shell";
import { Calendar, Clock, CheckCircle, ArrowRight, Map, Star } from "lucide-react";

export default function Home() {
  return (
    <SiteShell mode="marketing" hideStatusBar>
      {/* Hero Section */}
      <section className="brand-hero home-hero animate-rise">
        <Image
          src="/branding/hero-banner-ai.png"
          alt="Sân bóng đá phủi"
          fill
          priority
          className="brand-hero__image"
          sizes="100vw"
        />
        <div className="brand-hero__veil" />
        <div className="brand-hero__content">
          <div className="home-hero__panel">
            <span className="brand-kicker">
              <Star size={14} style={{ marginRight: 6 }} /> Hệ thống hiện đại
            </span>
            <h1 className="home-hero__title">
              Đặt sân bóng nhanh chóng,
              <br />
              rõ lịch trống tức thì
            </h1>
            <p className="home-hero__copy">
              Từ việc chọn khung giờ vàng cho đội bóng đến chốt cọc và theo dõi trạng thái, 
              mọi thao tác đều được tối ưu thông minh để tiết kiệm thời gian.
            </p>
            <div className="hero__actions home-hero__actions">
              <Link href="/fields" className="button button--large">
                <Calendar size={20} />
                Đặt sân ngay
              </Link>
              <Link href="/gioi-thieu" className="button button--ghost button--large home-hero__secondary">
                Tìm hiểu thêm
              </Link>
            </div>
            <div className="home-hero__meta">
              <div>
                <strong>Lịch trống realtime</strong>
                <span>Biết ngay sân nào còn ca đẹp để chốt lịch.</span>
              </div>
              <div>
                <strong>Cọc và trạng thái rõ ràng</strong>
                <span>Theo dõi booking xuyên suốt mà không cần nhắn tin thủ công.</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Bento Grid Features */}
      <section className="container animate-rise delay-2" style={{ marginTop: "60px", marginBottom: "40px" }}>
        <div className="section-head" style={{ justifyContent: "center", textAlign: "center", marginBottom: "20px" }}>
          <h2 className="section-title" style={{ fontSize: "clamp(1.75rem, 3vw, 2.25rem)" }}>Trải nghiệm đặt sân đẳng cấp</h2>
          <p className="muted" style={{ maxWidth: "600px", margin: "12px auto 0", fontSize: "1.1rem" }}>
            Khám phá lý do hàng trăm câu lạc bộ và đội nhóm lựa chọn nền tảng của chúng tôi mỗi ngày.
          </p>
        </div>
        
        <div className="bento-grid">
          <div className="bento-card primary">
            <div className="bento-content">
              <span className="brand-kicker" style={{ background: "#fff", marginBottom: "16px" }}>✨ Luồng mượt mà</span>
              <h3>Từ xem lịch đến xác nhận cọc</h3>
              <p style={{ marginTop: "12px", fontSize: "1.05rem" }}>
                Người dùng chỉ cần chọn sân, ngày, khung giờ là tạo booking ngay lập tức. 
                Trạng thái được cập nhật realtime để tránh trùng lịch.
              </p>
              <div style={{ marginTop: "20px" }}>
                <Link href="/fields" className="button">
                  Mở trang đặt sân <ArrowRight size={18} style={{ marginLeft: 6 }} />
                </Link>
              </div>
            </div>
            <div style={{ position: "relative", width: "45%", height: "220px", display: "flex", alignItems: "center" }}>
              <Image src="/branding/cta-banner-ai.png" alt="Minh họa luồng" fill style={{ objectFit: "contain" }} />
            </div>
          </div>

          <div className="bento-card">
            <div className="bento-icon-wrap"><Clock size={28} /></div>
            <h3>Lịch trống thời gian thực</h3>
            <p>Nhìn thấy ngay khung giờ nào có thể đặt, khung nào đang bảo trì cực kỳ trực quan ngay trên điện thoại.</p>
          </div>

          <div className="bento-card">
            <div className="bento-icon-wrap"><CheckCircle size={28} /></div>
            <h3>Trạng thái booking số hóa</h3>
            <p>Từ giữ chỗ, chờ cọc đến khi hoàn tất đều được tự động hóa. Không cần nhắn tin hỏi lịch thủ công.</p>
          </div>
          
          <div className="bento-card">
            <div className="bento-icon-wrap"><Map size={28} /></div>
            <h3>Khám phá các cụm sân xịn</h3>
            <p>Khám phá hình ảnh, bảng giá niêm yết, và các tiện ích sân rõ ràng trước khi quyết định xuống tiền.</p>
          </div>
        </div>
      </section>

      {/* CTA Band */}
      <section className="cta-band animate-rise delay-3" style={{ margin: "24px", borderRadius: "16px", background: "linear-gradient(135deg, var(--accent-dark) 0%, #1e4e8c 100%)" }}>
        <div className="cta-band__inner" style={{ padding: "60px 24px", textAlign: "center", color: "#fff" }}>
          <h2 style={{ fontSize: "2rem", margin: "0 0 16px 0", fontFamily: "var(--font-heading)" }}>Sẵn sàng ra sân hôm nay?</h2>
          <p style={{ color: "rgba(255,255,255,0.9)", fontSize: "1.1rem", marginBottom: "32px", maxWidth: "500px", margin: "0 auto 32px" }}>
            Tham gia cùng hàng nghìn cầu thủ đã tin tưởng sử dụng ứng dụng đặt lịch của chúng tôi.
          </p>
          <div>
            <Link href="/register" className="button button--large" style={{ background: "#fff", color: "var(--accent-dark)", boxShadow: "0 4px 14px rgba(0,0,0,0.1)" }}>
              Tạo tài khoản miễn phí <ArrowRight size={18} style={{ marginLeft: 6 }} />
            </Link>
          </div>
        </div>
      </section>
    </SiteShell>
  );
}
