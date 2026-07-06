import { SkeletonHero, SkeletonRows } from "../components/Skeletons";

export default function Loading() {
  return (
    <>
      <SkeletonHero />
      <div className="ls-wrap">
        <SkeletonRows count={12} />
      </div>
    </>
  );
}
