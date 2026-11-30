import Image from "next/image";
import { Reveal } from "@/components/Reveal";
import { BRAND } from "@/lib/brand";
import { DIFFERENCE_POINTS } from "@/lib/site";

export function Difference() {
  return (
    <section className="bg-cream-mist px-5 py-24 md:px-8 md:py-32">
      <div className="mx-auto max-w-6xl">
        <div className="grid items-stretch gap-10 md:grid-cols-[1.1fr_0.9fr]">
          <Reveal>
            <p className="font-display text-sm tracking-[0.22em] text-accent uppercase">
              Designed for Your Lifestyle
            </p>
            <h2 className="font-display mt-4 text-4xl leading-tight font-semibold text-accent-deep md:text-5xl">
              GUMO, On to GO.
            </h2>
            <p className="font-thai mt-4 text-xl text-accent">
              ทุกที่ ทุกเวลา ทุกไลฟ์สไตล์
            </p>
            <p className="font-thai mt-6 max-w-xl text-base leading-relaxed text-muted">
              เราออกแบบ GUMO ให้มาในรูปแบบซองพกพา
              โดยแบ่งปริมาณสำหรับการรับประทานในแต่ละวันไว้อย่างลงตัว
            </p>
          </Reveal>

          <Reveal delay={100} className="h-full">
            <div className="flex h-full items-center gap-6 border border-line bg-surface/70 px-6">
              <div className="relative h-36 w-28 shrink-0">
                <Image
                  src={BRAND.sachet}
                  alt="GUMO sachet"
                  fill
                  unoptimized
                  className="object-contain"
                  sizes="112px"
                />
              </div>
              <div>
                <p className="font-display text-2xl font-semibold text-accent-deep">
                  1 Sachet = 1 Portion
                </p>
                <p className="font-display mt-1 text-accent">(4 Gummies)</p>
                <p className="font-thai mt-4 text-sm text-muted">
                  เพียงหยิบ ฉีก และทานได้เลย
                </p>
              </div>
            </div>
          </Reveal>
        </div>

        <div className="mt-14 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {DIFFERENCE_POINTS.map((point, index) => (
            <Reveal key={point.title} delay={index * 70}>
              <div className="border-t border-accent pt-5">
                <h3 className="font-display text-xl font-semibold text-accent-deep">
                  {point.title}
                </h3>
                <p className="font-thai mt-3 text-sm leading-relaxed text-muted">
                  {point.description}
                </p>
              </div>
            </Reveal>
          ))}
        </div>

        <Reveal>
          <p className="font-display mt-14 text-2xl text-accent">
            Good habits go wherever you go.
          </p>
        </Reveal>
      </div>
    </section>
  );
}
