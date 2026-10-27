import { SkeletonHero, SkeletonBlock, SkeletonCards } from "../../components/Skeletons";

export default function Loading() {
  return (
    <>
      <SkeletonHero />
      <div className="ls-wrap">
        <SkeletonBlock height={380} />
        <SkeletonCards count={6} height={300} />
      </div>
    </>
  );
}
