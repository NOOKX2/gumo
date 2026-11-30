import { Reveal } from "@/components/Reveal";
import { STANDARDS } from "@/lib/site";

const CERTIFICATION_LABELS = [
  "Thai FDA",
  "GHP / GMP",
  "HACCP",
  "ISO",
  "Laboratory testing",
  "Manufacturing facility",
];

export function Standards() {
  return (
    <section
      id="standards"
      className="scroll-mt-24 bg-atmosphere px-5 py-24 md:px-8 md:py-32"
    >
      <div className="mx-auto max-w-6xl">
        <Reveal>
          <p className="font-display text-sm tracking-[0.22em] text-accent uppercase">
            Our Commitment to Quality
          </p>
          <h2 className="font-display mt-4 max-w-2xl text-4xl leading-tight font-semibold text-accent-deep md:text-5xl">
            Quality in every detail.
          </h2>
          <p className="font-thai mt-5 max-w-3xl text-base leading-relaxed text-muted">
            เราเชื่อว่าความไว้วางใจเริ่มต้นจากความโปร่งใส
          </p>
          <p className="font-thai mt-4 max-w-3xl text-base leading-relaxed text-muted">
            ตั้งแต่การคัดเลือกวัตถุดิบ การพัฒนาสูตร กระบวนการผลิต
            ไปจนถึงการออกแบบบรรจุภัณฑ์ GUMO
            ให้ความสำคัญกับคุณภาพและรายละเอียดของผลิตภัณฑ์
          </p>
          <p className="font-thai mt-4 max-w-3xl text-base leading-relaxed text-muted">
            เพราะทุกสิ่งที่คุณเลือกรับประทานในแต่ละวันควรมาพร้อมกับข้อมูลที่ชัดเจนและตรวจสอบได้
          </p>
        </Reveal>

        <div className="mt-14 grid gap-8 sm:grid-cols-2">
          {STANDARDS.map((item, index) => (
            <Reveal key={item.title} delay={index * 60}>
              <article className="border-t border-line pt-6">
                <h3 className="font-display text-xl font-semibold text-accent-deep">
                  {item.title}
                </h3>
                <p className="font-thai mt-3 text-sm leading-relaxed text-muted">
                  {item.description}
                </p>
              </article>
            </Reveal>
          ))}
        </div>

        <Reveal>
          <div className="mt-14 border border-dashed border-accent/30 bg-surface/50 px-6 py-8 md:px-8">
            <p className="font-display text-sm tracking-[0.18em] text-accent uppercase">
              Certification information
            </p>
            <p className="font-thai mt-4 max-w-2xl text-sm leading-relaxed text-muted">
              ข้อมูลใบรับรอง เลขสารบบอาหาร และมาตรฐานการผลิตจะเผยแพร่เมื่อมีการตรวจสอบเอกสารและได้รับอนุญาตให้ใช้เครื่องหมายอย่างถูกต้องแล้ว
            </p>
            <dl className="mt-6 grid gap-4 sm:grid-cols-2">
              {CERTIFICATION_LABELS.map((label) => (
                <div key={label} className="border-t border-line pt-3">
                  <dt className="font-display text-sm text-accent-deep">
                    {label}
                  </dt>
                  <dd className="font-thai mt-1 text-sm text-muted">
                    รอข้อมูลที่ยืนยันแล้ว
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
