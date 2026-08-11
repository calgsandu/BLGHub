export default function AccountLoading() {
  return (
    <div className="aw-page aw-loading" aria-label="Se încarcă spațiul de cont">
      <span className="aw-loading-line aw-loading-line-short" />
      <span className="aw-loading-line aw-loading-line-title" />
      <div className="aw-loading-hero">
        <span className="aw-loading-avatar" />
        <div><span /><span /><span /></div>
      </div>
      <div className="aw-loading-grid"><span /><span /><span /></div>
    </div>
  );
}
