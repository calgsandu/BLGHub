import { SkeletonHero, SkeletonBlock, SkeletonRows } from "../../components/Skeletons";

export default function Loading() {
  return (
    <>
      <SkeletonHero />
      <div className="ls-wrap">
        <SkeletonBlock height={340} />
        <SkeletonRows count={6} />
      </div>
    </>
  );
}
