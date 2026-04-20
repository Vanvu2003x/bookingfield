import Link from "next/link";
import Image from "next/image";
import { SiteShell } from "@/components/site-shell";

export default function GioiThieuPage() {
  return (
    <SiteShell mode="marketing" hideStatusBar>
      <section className="page-hero animate-rise">
        <Image
          src="/branding/about-banner-ai.png"
          alt="Giới thiệu sân bóng đá phủi"
          fill
          className="page-hero__image"
          sizes="100vw"
        />
        <div className="page-hero__veil" />
        <div className="page-hero__content">
          <p className="brand-kicker">Giới thiệu</p>
          <h1>Sân bóng đá phủi giúp việc đặt sân trở nên đơn giản và đáng tin hơn.</h1>
          <p>
            Chúng tôi xây dựng sản phẩm tập trung vào 3 điều cốt lõi: nhìn lịch rõ,
            đặt sân nhanh và quản lý trạng thái đơn minh bạch cho cả người chơi lẫn chủ sân.
          </p>
        </div>
      </section>

      <section className="surface mission-grid animate-rise delay-2">
        <article>
          <h2 className="section-title">Điều chúng tôi theo đuổi</h2>
          <p className="muted">
            Giảm thời gian trao đổi thủ công, hạn chế đặt trùng giờ và giúp các đội bóng
            chốt lịch chắc chắn hơn trước giờ thi đấu.
          </p>
        </article>
        <article>
          <h3 className="section-title">Nguyên tắc vận hành</h3>
          <ul className="plain-list">
            <li>Hiển thị trạng thái sân rõ ràng theo từng khung giờ</li>
            <li>Trạng thái booking nhất quán từ giữ chỗ đến hoàn tất</li>
            <li>Phân quyền tách biệt giữa người dùng và quản trị</li>
          </ul>
        </article>
      </section>

      <section className="surface timeline animate-rise delay-3">
        <div className="section-head">
          <h2 className="section-title">Quy trình triển khai thực tế</h2>
        </div>
        <ol>
          <li>
            <strong>Khảo sát nhu cầu</strong>
            <p>Chốt cách vận hành lịch sân và luồng đặt phù hợp với cơ sở.</p>
          </li>
          <li>
            <strong>Thiết lập dữ liệu sân</strong>
            <p>Thêm sân, cấu hình giờ mở/đóng, thời lượng ca và giá thuê theo giờ.</p>
          </li>
          <li>
            <strong>Vận hành booking</strong>
            <p>Người dùng đặt sân, theo dõi trạng thái cọc, quản trị xử lý tập trung.</p>
          </li>
          <li>
            <strong>Tối ưu theo dữ liệu</strong>
            <p>Dựa vào lịch sử đơn để điều chỉnh khung giờ và năng lực phục vụ.</p>
          </li>
        </ol>
        <div className="hero__actions" style={{ marginTop: 12 }}>
          <Link href="/fields" className="button">
            Trải nghiệm đặt sân
          </Link>
          <Link href="/lien-he" className="button button--ghost">
            Nhận tư vấn
          </Link>
        </div>
      </section>
    </SiteShell>
  );
}
