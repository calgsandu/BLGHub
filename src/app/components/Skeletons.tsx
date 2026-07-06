/** CRT-themed skeleton primitives for route loading states. */

export function SkeletonHero() {
  return (
    <section className="page-hero" aria-busy="true">
      <div className="skel skel-hero-title" />
      <div className="skel skel-hero-sub" />
    </section>
  );
}

export function SkeletonCards({ count = 6, height = 260 }: { count?: number; height?: number }) {
  return (
    <div className="skel-grid" aria-busy="true">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="skel" style={{ height }} />
      ))}
    </div>
  );
}

export function SkeletonRows({ count = 10 }: { count?: number }) {
  return (
    <div className="skel-rows" aria-busy="true">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="skel" style={{ height: 56 }} />
      ))}
    </div>
  );
}

export function SkeletonBlock({ height = 420 }: { height?: number }) {
  return <div className="skel" style={{ height, marginBottom: 24 }} aria-busy="true" />;
}
