import { SkeletonHero, SkeletonBlock } from "../components/Skeletons";

export default function Loading() {
  return (
    <>
      <SkeletonHero />
      <div className="ls-wrap">
        <SkeletonBlock height={520} />
      </div>
    </>
  );
}
