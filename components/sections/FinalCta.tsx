import { CartIcon } from "@/components/CartIcon";
import { Logo } from "@/components/Logo";
import { Reveal } from "@/components/Reveal";
import { TIKTOK_SHOP_URL } from "@/lib/site";

export function FinalCta() {
  return (
    <section className="relative overflow-hidden bg-accent-deep px-5 py-24 text-cream-mist md:px-8 md:py-32">
      <div className="absolute inset-0 bg-leaf-grid opacity-20" />
      <div className="animate-drift absolute -top-16 right-10 h-48 w-48 rounded-full bg-accent-soft/30 blur-3xl" />
      <div className="relative mx-auto max-w-4xl text-center">
        <Reveal>
          <div className="relative mx-auto mb-8 h-12 w-[200px]">
            <Logo variant="cream" className="object-center" />
          </div>
          <p className="font-display text-sm tracking-[0.22em] text-highlight uppercase">
            Your Daily Routine Starts Here
          </p>
          <h2 className="font-display mt-5 text-4xl leading-tight font-semibold md:text-6xl">
            A little better, every day.
          </h2>
          <p className="font-thai mx-auto mt-5 max-w-xl text-lg text-cream-mist/80">
            เริ่มต้นดูแลตัวเอง ด้วยเรื่องเล็กๆ ในทุกวัน
          </p>
          <a
            href={TIKTOK_SHOP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-10 inline-flex items-center gap-2 rounded-xl bg-cream-mist px-7 py-3.5 text-sm tracking-wide text-accent-deep transition-colors hover:bg-highlight"
          >
            <CartIcon />
            Shop Now
            <span aria-hidden>↗</span>
          </a>
          <p className="font-display mt-10 text-lg tracking-[0.12em]">
            GUMO, On to GO.
          </p>
        </Reveal>
      </div>
    </section>
  );
}
