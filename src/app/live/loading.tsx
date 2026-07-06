import { SkeletonHero, SkeletonCards } from "../components/Skeletons";

export default function Loading() {
  return (
    <>
      <SkeletonHero />
      <div className="ls-wrap">
        <SkeletonCards count={4} height={240} />
      </div>
    </>
  );
}
