import Image from "next/image";
import { Reveal } from "@/components/Reveal";
import { AUDIENCES } from "@/lib/site";

const AUDIENCE = AUDIENCES[0];
const CARD_IMAGE = "/brand/audience/audience-wellness-man.jpg";

export function Audience() {
  return (
    <section className="bg-atmosphere px-5 py-24 md:px-8 md:py-32">
      <div className="mx-auto grid max-w-6xl gap-12 md:grid-cols-2 md:items-start md:gap-16">
        <Reveal>
          <p className="font-display text-sm tracking-[0.22em] text-accent uppercase">
            Made for Real Life
          </p>
          <h2 className="font-display mt-4 text-4xl leading-tight font-semibold text-accent-deep md:text-5xl">
            Made for people like you.
          </h2>
          <p className="font-thai mt-5 text-base leading-relaxed text-muted">
            ไม่ว่าแต่ละวันของคุณจะเป็นแบบไหน
            การดูแลตัวเองก็ไม่จำเป็นต้องเป็นเรื่องยาก
          </p>
        </Reveal>

        <Reveal delay={100} className="flex justify-center">
          <article className="w-[280px] max-w-full">
            <div className="group relative aspect-[4/5] overflow-hidden bg-surface-strong">
              <Image
                src={CARD_IMAGE}
                alt={AUDIENCE.title}
                fill
                className="object-cover transition-transform duration-700 group-hover:scale-105"
                sizes="280px"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-accent-deep/65 via-transparent to-transparent" />
              <p className="absolute bottom-4 left-4 font-thai text-sm text-cream-mist">
                {AUDIENCE.tone}
              </p>
            </div>
            <h3 className="font-display mt-5 text-xl font-semibold text-accent-deep">
              {AUDIENCE.title}
            </h3>
            <p className="font-thai mt-3 text-sm leading-relaxed text-muted">
              {AUDIENCE.description}
            </p>
          </article>
        </Reveal>
      </div>
    </section>
  );
}
