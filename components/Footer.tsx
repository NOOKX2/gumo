import { Logo } from "./Logo";

const EXPLORE_LINKS = [
  { href: "#about", label: "About Us" },
  { href: "#product", label: "Our Product" },
  { href: "#ingredients", label: "Our Ingredients" },
  { href: "#standards", label: "Our Standards" },
  { href: "#faqs", label: "FAQs" },
];

export function Footer() {
  return (
    <footer className="border-t border-line bg-cream-mist px-5 pt-16 pb-10 md:px-8">
      <div className="mx-auto grid max-w-6xl gap-12 md:grid-cols-[1.2fr_1fr_1fr]">
        <div>
          <div className="relative h-10 w-[160px]">
            <Logo variant="wordmark" />
          </div>
          <p className="font-display mt-4 text-accent">
            Everyday wellness, simplified.
          </p>
          <p className="font-thai mt-4 max-w-sm text-sm leading-relaxed text-muted">
            แบรนด์ที่อยากเป็นส่วนเล็กๆ ในทุกวัน
            เพื่อให้การดูแลตัวเองเป็นเรื่องง่ายขึ้น
          </p>
        </div>

        <div>
          <p className="font-display text-sm tracking-[0.18em] text-accent-deep uppercase">
            Explore
          </p>
          <ul className="mt-4 space-y-2">
            {EXPLORE_LINKS.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  className="text-sm text-muted transition-colors hover:text-accent-deep"
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="font-display text-sm tracking-[0.18em] text-accent-deep uppercase">
            Connect with us
          </p>
          <ul className="mt-4 space-y-2 text-sm text-muted">
            <li>Instagram</li>
            <li>TikTok</li>
            <li>LINE Official Account</li>
            <li>Email</li>
          </ul>

          <p className="font-display mt-8 text-sm tracking-[0.18em] text-accent-deep uppercase">
            Company Information
          </p>
          <ul className="font-thai mt-4 space-y-2 text-sm text-muted">
            <li>รอชื่อบริษัทจดทะเบียน</li>
            <li>รอที่อยู่ธุรกิจจดทะเบียน</li>
            <li>รออีเมลติดต่อ</li>
          </ul>
        </div>
      </div>

      <div className="mx-auto mt-14 max-w-6xl border-t border-line pt-8">
        <div className="flex flex-wrap gap-4 text-sm text-muted">
          <span>Privacy Policy</span>
          <span>|</span>
          <span>Terms of Use</span>
        </div>
        <p className="font-thai mt-5 max-w-3xl text-xs leading-relaxed text-muted">
          ผลิตภัณฑ์เสริมอาหาร ไม่มีผลในการป้องกันหรือรักษาโรค
          ควรรับประทานอาหารให้หลากหลายครบ 5 หมู่ ในสัดส่วนที่เหมาะสม
        </p>
        <p className="mt-5 text-xs text-muted">
          © 2026 GUMO. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
