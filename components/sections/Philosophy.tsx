import Image from "next/image";
import { Reveal } from "@/components/Reveal";
import { BRAND } from "@/lib/brand";

export function Philosophy() {
  return (
    <section
      id="about"
      className="scroll-mt-24 bg-cream-mist px-5 py-24 md:px-8 md:py-32"
    >
      <div className="mx-auto grid max-w-6xl gap-12 md:grid-cols-[0.9fr_1.1fr] md:items-center md:gap-16">
        <Reveal>
          <div className="relative flex min-h-[320px] items-center justify-center overflow-hidden bg-accent-deep md:min-h-[440px]">
            <div className="absolute inset-0 bg-leaf-grid opacity-20" />
            <div className="relative h-44 w-44 md:h-56 md:w-56">
              <Image
                src={BRAND.markCream}
                alt="GUMO mark"
                fill
                className="object-contain"
                sizes="224px"
              />
            </div>
            <div className="absolute right-6 bottom-6 left-6">
              <p className="font-display text-sm tracking-[0.2em] text-cream-mist uppercase">
                Everyday lifestyle
              </p>
              <p className="font-thai mt-2 text-cream-mist/90">
                Simple, effortless self-care.
              </p>
            </div>
          </div>
        </Reveal>

        <Reveal delay={120}>
          <p className="font-display text-sm tracking-[0.22em] text-accent uppercase">
            Our Philosophy
          </p>
          <h2 className="font-display mt-4 text-4xl leading-tight font-semibold text-accent-deep md:text-5xl">
            Self-care should be simple.
          </h2>
          <p className="font-thai mt-6 text-lg leading-relaxed text-muted">
            เราเชื่อว่าการดูแลตัวเองที่ดี ไม่จำเป็นต้องเริ่มจากการเปลี่ยนแปลงครั้งใหญ่
          </p>
          <p className="font-thai mt-5 text-base leading-relaxed text-muted">
            ในวันที่ชีวิตเต็มไปด้วยความเร่งรีบ
            การดูแลตัวเองมักกลายเป็นเรื่องที่ถูกมองข้าม GUMO
            จึงเกิดขึ้นจากความตั้งใจที่จะทำให้การดูแลตัวเองเป็นเรื่องง่าย สนุก
            และเข้ากับชีวิตประจำวันได้จริง
          </p>
          <p className="font-thai mt-5 text-base leading-relaxed text-muted">
            เราอยากเป็นส่วนเล็กๆ ใน Routine ของคุณ
            ที่ช่วยให้การดูแลตัวเองเป็นเรื่องง่ายขึ้นในทุกวัน
          </p>
          <p className="font-display mt-8 text-xl text-accent">
            A small part of your routine that makes self-care easier.
          </p>
        </Reveal>
      </div>
    </section>
  );
}
