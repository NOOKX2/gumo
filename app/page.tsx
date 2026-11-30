import { Faq } from "@/components/Faq";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { Audience } from "@/components/sections/Audience";
import { Difference } from "@/components/sections/Difference";
import { FinalCta } from "@/components/sections/FinalCta";
import { Hero } from "@/components/sections/Hero";
import { Highlights } from "@/components/sections/Highlights";
import { Ingredients } from "@/components/sections/Ingredients";
import { Philosophy } from "@/components/sections/Philosophy";
import { Product } from "@/components/sections/Product";
import { Standards } from "@/components/sections/Standards";

export default function Home() {
  return (
    <>
      <Header />

      <main>
        <Hero />
        <Highlights />
        <Philosophy />
        <Audience />
        <Product />
        <Ingredients />
        <Difference />
        <Standards />
        <Faq />
        <FinalCta />
      </main>

      <Footer />
    </>
  );
}
