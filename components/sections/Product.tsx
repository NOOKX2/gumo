import Image from "next/image";
import { CartIcon } from "@/components/CartIcon";
import { ProductVisual } from "@/components/ProductVisual";
import { Reveal } from "@/components/Reveal";
import { BRAND } from "@/lib/brand";
import { PRODUCT_POINTS, TIKTOK_SHOP_URL } from "@/lib/site";

export function Product() {
  return (
    <section
      id="product"
      className="scroll-mt-24 bg-cream-mist px-5 py-24 md:px-8 md:py-32"
    >
      <div className="mx-auto grid max-w-6xl items-center gap-12 md:grid-cols-2 md:gap-16">
        <Reveal className="hidden md:block">
          <ProductVisual compact className="min-h-[420px]" />
        </Reveal>

        <Reveal delay={100}>
          <p className="font-display text-sm tracking-[0.22em] text-accent uppercase">
            Meet Your New Daily Habit
          </p>
          <h2 className="font-display mt-4 text-4xl leading-tight font-semibold text-accent-deep md:text-5xl">
            GUMO Daily
          </h2>
          <p className="font-display mt-3 text-xl text-accent">
            Your daily greens, simplified.
          </p>
          <p className="font-thai mt-6 text-base leading-relaxed text-muted">
            กัมมี่ผักผลไม้รวม 12 ชนิด 5 สี พร้อมพรีไบโอติกจากรากชิโครี
            ในรสชาติองุ่นมัสแคท หอม อร่อย ไม่เหม็นเขียว
          </p>
          <p className="font-thai mt-4 text-base leading-relaxed text-muted">
            ออกแบบมาในรูปแบบซองพกพา เพื่อให้การดูแลตัวเองเป็นเรื่องง่าย
            ไม่ว่าคุณจะอยู่ที่ไหน
          </p>

          <ul className="mt-8 space-y-3 pr-[38%] md:pr-0">
            {PRODUCT_POINTS.map((point) => (
              <li
                key={point}
                className="font-thai flex items-start gap-3 text-base text-accent-deep"
              >
                <span className="mt-2 h-1.5 w-1.5 shrink-0 bg-accent" />
                {point}
              </li>
            ))}
          </ul>

          <div className="relative mt-10">
            <a
              href={TIKTOK_SHOP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl bg-accent-deep px-6 py-3.5 text-sm tracking-wide text-cream-mist transition-colors hover:bg-accent"
            >
              <CartIcon />
              Shop Now
              <span aria-hidden>↗</span>
            </a>

            {/*
              Mobile pouch keeps the same width. PNG has ~13% transparent
              padding under the pouch, so translateY lines the visual base
              up with the button bottom.
            */}
            <div
              className="pointer-events-none absolute right-0 bottom-0 w-[36%] max-w-[150px] md:hidden"
              aria-hidden
              style={{ translate: "0 13%" }}
            >
              <Image
                src={BRAND.pouch}
                alt=""
                width={150}
                height={150}
                unoptimized
                className="block h-auto w-full drop-shadow-[0_20px_36px_rgba(37,60,31,0.2)]"
              />
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
