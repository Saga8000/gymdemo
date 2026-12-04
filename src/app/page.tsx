import { Band } from "@/components/landing/Band";
import { Classes } from "@/components/landing/Classes";
import { Coaches } from "@/components/landing/Coaches";
import { FloorPlan } from "@/components/landing/Floor";
import { Gallery } from "@/components/landing/Gallery";
import { GlassEdge, SmoothScroll } from "@/components/landing/Glass";
import { Hero } from "@/components/landing/Hero";
import { Membership } from "@/components/landing/Membership";
import { Nav } from "@/components/landing/Nav";
import { Plans } from "@/components/landing/Plans";
import { Reviews } from "@/components/landing/Reviews";
import { Stats } from "@/components/landing/Stats";
import { TouchRipple } from "@/components/landing/TouchRipple";
import { TrialProvider } from "@/components/landing/trial";
import { Loader } from "@/components/loader/Loader";
import { Footer, Visit } from "@/components/landing/Visit";

export default function Home() {
  return (
    <TrialProvider>
      <Loader />
      <SmoothScroll />
      <GlassEdge />
      <TouchRipple />
      <a href="#floor" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-ink focus:px-4 focus:py-3 focus:text-bg">Skip to content</a>
      <Nav />
      <main id="top" className="overflow-x-clip">
        <Hero />
        <Stats />
        <FloorPlan />
        <Classes />
        <Band />
        <Coaches />
        <Gallery />
        <Membership />
        <Plans />
        <Reviews />
        <Visit />
      </main>
      <Footer />
    </TrialProvider>
  );
}
