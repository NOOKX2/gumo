import { Logo } from "@/components/Logo";
import { ProductVisual } from "@/components/ProductVisual";
import { TIKTOK_SHOP_URL } from "@/lib/site";

export function Hero() {
  return (
    <section
      id="home"
      className="relative overflow-hidden bg-cream-mist md:min-h-[100svh]"
    >
      {/* Desktop product — right half background */}
      <div className="absolute inset-y-0 right-0 hidden w-[58%] md:block lg:w-[60%]">
        <ProductVisual className="h-full min-h-[100svh]" />
      </div>
      <div className="pointer-events-none absolute inset-y-0 left-0 hidden w-[50%] bg-gradient-to-r from-cream-mist via-cream-mist/75 to-transparent md:block" />

      <div className="relative mx-auto flex max-w-6xl flex-col px-5 pt-24 pb-12 md:min-h-[100svh] md:justify-center md:px-8 md:pt-32 md:pb-20">
        <div className="max-w-xl">
          <div className="animate-rise relative h-12 w-[200px] sm:h-14 sm:w-[240px] md:h-20 md:w-[320px]">
            <Logo variant="wordmark" priority />
          </div>

          <h1 className="animate-rise-delay-1 font-display mt-6 text-3xl leading-[1.1] font-semibold tracking-tight text-accent-deep sm:text-4xl md:mt-8 md:text-5xl">
            EVERYDAY WELLNESS,
            <br />
            SIMPLIFIED.
          </h1>

          <p className="animate-rise-delay-2 font-display mt-4 text-xl text-accent md:text-2xl">
            Good habits. Made easy.
          </p>
          <p className="animate-rise-delay-2 font-thai mt-3 text-lg text-muted">
            ดูแลตัวเองให้ง่าย เหมือนกินขนม
          </p>
          <p className="animate-rise-delay-2 font-thai mt-5 text-base leading-relaxed text-muted">
            กัมมี่ผักผลไม้ 12 ชนิด 5 สี พร้อมพรีไบโอติก ในรูปแบบซองพกพา
            ออกแบบมาให้เข้ากับไลฟ์สไตล์ของคุณในทุกวัน
          </p>

          <div className="animate-rise-delay-3 mt-8 flex flex-wrap items-center gap-3 md:mt-9">
            <a
              href={TIKTOK_SHOP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 bg-accent-deep px-6 py-3.5 text-sm tracking-wide text-cream-mist transition-colors hover:bg-accent"
            >
              Shop Now
              <span aria-hidden>↗</span>
            </a>
            <a
              href="#product"
              className="inline-flex items-center gap-2 border border-accent-deep/25 bg-cream-mist/70 px-6 py-3.5 text-sm tracking-wide text-accent-deep transition-colors hover:border-accent-deep hover:bg-cream-mist"
            >
              Discover GUMO
            </a>
          </div>
        </div>

        {/* Mobile product — normal image below copy */}
        <div className="animate-rise-delay-3 mt-10 md:hidden">
          <ProductVisual compact className="min-h-[420px] rounded-none" />
        </div>
      </div>
    </section>
  );
}
