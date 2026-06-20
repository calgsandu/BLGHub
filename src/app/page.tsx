import { Hero } from "./components/Hero";
import { Tournaments } from "./components/Tournaments";
import { LiveStrip } from "./components/LiveStrip";
import { Bracket } from "./components/Bracket";
import { Winners } from "./components/Winners";
import { BlogStrip } from "./components/BlogStrip";
import { Newsletter } from "./components/Newsletter";

export const dynamic = "force-dynamic";

export default function Home() {
  return (
    <>
      <Hero />
      <div className="ls-wrap">
        <Tournaments limit={4} />
        <LiveStrip />
        <Bracket />
        <Winners />
        <BlogStrip limit={3} />
        <Newsletter />
      </div>
    </>
  );
}
