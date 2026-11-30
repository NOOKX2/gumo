import Image from "next/image";
import { Reveal } from "@/components/Reveal";
import { PLANTS } from "@/lib/site";

export function Ingredients() {
  return (
    <section
      id="ingredients"
      className="scroll-mt-24 bg-atmosphere px-5 py-24 md:px-8 md:py-32"
    >
      <div className="mx-auto max-w-6xl">
        <Reveal>
          <p className="font-display text-sm tracking-[0.22em] text-accent uppercase">
            What&apos;s Inside
          </p>
          <h2 className="font-display mt-4 text-4xl leading-tight font-semibold text-accent-deep md:text-5xl">
            Goodness in every color.
          </h2>
          <p className="font-thai mt-5 max-w-3xl text-base leading-relaxed text-muted">
            เราใส่ใจในการคัดเลือกส่วนประกอบ เพื่อให้ทุกซองของ GUMO
            เป็นส่วนหนึ่งของการดูแลตัวเองในชีวิตประจำวัน
          </p>
          <p className="font-thai mt-4 max-w-3xl text-base leading-relaxed text-muted">
            ด้วยส่วนประกอบจากพืชหลากหลายชนิด ผสานพรีไบโอติกจากธรรมชาติ
            ในรูปแบบกัมมี่ที่รับประทานง่าย
          </p>
        </Reveal>

        <div className="mt-14 grid gap-8 md:grid-cols-2">
          <Reveal>
            <article className="border-t border-accent pt-8">
              <p className="font-display text-xs tracking-[0.2em] text-accent uppercase">
                Key Ingredient 01
              </p>
              <h3 className="font-display mt-3 text-3xl font-semibold text-accent-deep">
                SUPERFINOL™
              </h3>
              <p className="font-display mt-2 text-lg text-accent">
                12 Plant Ingredients. 5 Colors.
              </p>
              <p className="font-thai mt-4 text-base leading-relaxed text-muted">
                ส่วนประกอบจากพืช 12 ชนิด 5 สี จากประเทศมาเลเซีย
                รวบรวมความหลากหลายของสารพฤกษเคมีจากพืชไว้ในหนึ่งสูตร
              </p>
            </article>
          </Reveal>

          <Reveal delay={100}>
            <article className="border-t border-accent pt-8">
              <p className="font-display text-xs tracking-[0.2em] text-accent uppercase">
                Key Ingredient 02
              </p>
              <h3 className="font-display mt-3 text-3xl font-semibold text-accent-deep">
                Orafti® Inulin
              </h3>
              <p className="font-display mt-2 text-lg text-accent">
                Naturally sourced prebiotic fiber.
              </p>
              <p className="font-thai mt-4 text-base leading-relaxed text-muted">
                พรีไบโอติกจากรากชิโครี จากประเทศชิลี
                เป็นใยอาหารชนิดหนึ่งที่สามารถเป็นอาหารให้กับจุลินทรีย์บางชนิดในลำไส้
              </p>
            </article>
          </Reveal>
        </div>

        <Reveal delay={80}>
          <h3 className="font-display mt-16 text-2xl font-semibold text-accent-deep">
            Our 12 Plant Ingredients
          </h3>
          <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 md:gap-4 lg:grid-cols-6">
            {PLANTS.map((plant, index) => (
              <article key={plant.en} className="group">
                <div className="relative aspect-[4/5] overflow-hidden bg-surface">
                  <Image
                    src={plant.image}
                    alt={`${plant.en} — ${plant.th}`}
                    fill
                    className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                    sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 16vw"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-accent-deep/80 via-accent-deep/35 to-transparent px-2.5 pt-12 pb-2.5">
                    <p className="font-display text-xs font-semibold text-cream-mist md:text-sm">
                      {plant.en}
                    </p>
                    <p className="font-thai mt-0.5 text-[11px] text-cream-mist/85">
                      {plant.th}
                    </p>
                  </div>
                  <span className="absolute top-2 right-2 font-display text-[10px] tracking-wide text-cream-mist/90">
                    {index + 1}/12
                  </span>
                </div>
              </article>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
