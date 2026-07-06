import { SkeletonHero, SkeletonBlock } from "../../components/Skeletons";

export default function Loading() {
  return (
    <>
      <SkeletonHero />
      <div className="ls-wrap">
        <SkeletonBlock height={340} />
        <SkeletonBlock height={400} />
      </div>
    </>
  );
}
