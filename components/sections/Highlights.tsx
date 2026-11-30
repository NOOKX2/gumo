import { HIGHLIGHTS } from "@/lib/site";

export function Highlights() {
  return (
    <section className="border-y border-line bg-accent-deep text-cream-mist">
      <div className="mx-auto grid max-w-6xl grid-cols-2 gap-px sm:grid-cols-3 lg:grid-cols-6">
        {HIGHLIGHTS.map((item) => (
          <div key={item.label} className="px-5 py-8 text-center md:px-4 md:py-10">
            <p className="font-display text-3xl font-bold tracking-tight md:text-4xl">
              {item.value}
            </p>
            <p className="mt-2 text-xs tracking-[0.14em] text-cream-mist/70 uppercase">
              {item.label}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
