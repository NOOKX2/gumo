import Image from "next/image";
import { CartIcon } from "@/components/CartIcon";
import { PouchViewer } from "@/components/PouchViewer";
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

            {/*
              Mobile pouch keeps the same width. PNG has ~13% transparent
              padding under the pouch, so translateY lines the visual base
              up with the button bottom.
            */}
            <div
              className="absolute right-0 bottom-0 aspect-square w-[36%] max-w-[150px] md:hidden"
              aria-hidden
              style={{ translate: "0 13%" }}
            >
              <PouchViewer>
                <Image
                  src={BRAND.pouch}
                  alt=""
                  fill
                  unoptimized
                  className="block object-contain drop-shadow-[0_20px_36px_rgba(37,60,31,0.2)]"
                />
              </PouchViewer>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
