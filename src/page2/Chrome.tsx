import { useState } from 'react';
import './footer.css';
import { AccountHeader } from '../account/AccountHeader';
export function Header({ className }: { className?: string }) {
  return <AccountHeader className={className}/>;
}

export function Footer({ className }: { className?: string }) {
  const [instagramNotice, setInstagramNotice] = useState(0);
  return (
    <footer className={`store-footer ${className || ''}`} data-node-id="166:129" data-name="footer">
      <div className="footer-navigation" data-node-id="159:2375" data-name="Footer navigation">
        <div className="footer-brand" data-node-id="159:2376" data-name="Brand story">
          <a href="/" aria-label="Trang chủ Little Gems" className="footer-logo"><img src="/assets/account/Header-imgLittle.svg" alt="Little" /><img src="/assets/account/Header-imgGems.svg" alt="Gems" /></a>
          <p className="footer-story" data-node-id="159:2378">Trang sức được chế tác tỉ mỉ, tô điểm cuộc sống và lưu giữ giá trị theo thời gian.</p>
          <div className="footer-social" data-node-id="159:2379" data-name="Social links">
            <button type="button" aria-label="Instagram" data-node-id="159:2489" data-name="instagram" onClick={() => setInstagramNotice(value => value + 1)}><img src="/assets/footer/instagram.svg" alt="" /></button>
            <a href="https://www.facebook.com/share/1C62TCTZhX/?mibextid=wwXIfr" target="_blank" rel="noopener noreferrer" aria-label="Facebook" data-node-id="2199:1027" data-name="facebook"><img src="/assets/footer/facebook.svg" alt="" /></a>
            <span className="footer-social-status" role="status" aria-live="polite">{instagramNotice > 0 && <span key={instagramNotice} className="footer-coming-soon" onAnimationEnd={() => setInstagramNotice(0)}>Sẽ cập nhật sớm</span>}</span>
          </div>
          <a className="footer-contact" href="tel:+84339355333" data-node-id="2201:1116" data-name="phone"><img src="/assets/footer/phone.svg" alt="" /><span>84 339 355 333</span></a>
          <a className="footer-contact" href="mailto:focusvietnam65620@gmail.com" data-node-id="2201:1153" data-name="mail"><img src="/assets/footer/mail.svg" alt="" /><span>focusvietnam65620@gmail.com</span></a>
        </div>
        <div className="footer-links" data-node-id="159:2382" data-name="Footer links">
          <h2>CỬA HÀNG</h2>
          <a href="/collections/necklace">Dây chuyền</a>
          <a href="/collections/bracelet">Vòng tay</a>
          <a href="/collections/earrings">Bông tai</a>
        </div>
        <div className="footer-links" data-node-id="159:2390" data-name="Footer links">
          <h2>HỖ TRỢ</h2>
          <a href="mailto:focusvietnam65620@gmail.com">Liên hệ</a>
          <p>Giao hàng và đổi trả</p>
          <p>Hướng dẫn bảo quản</p>
          <p>Chính sách bảo hành</p>
          <p>Câu hỏi thường gặp</p>
        </div>
        <div className="footer-links" data-node-id="159:2398" data-name="Footer links">
          <h2>VỀ CHÚNG TÔI</h2>
          <p>Câu chuyện Little Gems</p>
          <p>Thẻ quà tặng</p>
        </div>
      </div>
      <div className="footer-legal" data-node-id="159:2406" data-name="Legal and payments">
        <p>© 2026 Little Gems. Bảo lưu mọi quyền.</p>
        <div data-name="Legal links"><p>Chính sách bảo mật</p><p>Điều khoản sử dụng</p><p>Việt Nam · VND ₫</p></div>
        <div data-name="Payment methods"><p>Thanh toán khi nhận hàng</p><p>COD</p></div>
      </div>
    </footer>
  );
}
