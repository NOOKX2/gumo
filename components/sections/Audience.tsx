import Image from "next/image";
import { Reveal } from "@/components/Reveal";
import { AUDIENCES } from "@/lib/site";

const CARD_IMAGES = [
  "/brand/audience/audience-busy-man.jpg",
  "/brand/audience/audience-picky-man.jpg",
  "/brand/audience/audience-onthego-man.jpg",
  "/brand/audience/audience-wellness-man.jpg",
];

export function Audience() {
  return (
    <section className="bg-atmosphere px-5 py-24 md:px-8 md:py-32">
      <div className="mx-auto max-w-6xl">
        <Reveal>
          <p className="font-display text-sm tracking-[0.22em] text-accent uppercase">
            Made for Real Life
          </p>
          <h2 className="font-display mt-4 max-w-2xl text-4xl leading-tight font-semibold text-accent-deep md:text-5xl">
            Made for people like you.
          </h2>
          <p className="font-thai mt-5 max-w-2xl text-base leading-relaxed text-muted">
            ไม่ว่าแต่ละวันของคุณจะเป็นแบบไหน
            การดูแลตัวเองก็ไม่จำเป็นต้องเป็นเรื่องยาก
          </p>
        </Reveal>

        <div className="mt-14 grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {AUDIENCES.map((audience, index) => (
            <Reveal key={audience.title} delay={index * 80}>
              <article className="group">
                <div className="relative mb-5 aspect-[4/5] overflow-hidden bg-surface-strong">
                  <Image
                    src={CARD_IMAGES[index]}
                    alt={audience.title}
                    fill
                    className="object-cover transition-transform duration-700 group-hover:scale-105"
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-accent-deep/65 via-transparent to-transparent" />
                  <p className="absolute bottom-4 left-4 font-display text-xs tracking-[0.18em] text-cream-mist uppercase">
                    {audience.tone}
                  </p>
                </div>
                <h3 className="font-display text-xl font-semibold text-accent-deep">
                  {audience.title}
                </h3>
                <p className="font-thai mt-3 text-sm leading-relaxed text-muted">
                  {audience.description}
                </p>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
