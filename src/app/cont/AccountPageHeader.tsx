import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export function AccountPageHeader({
  title,
  description,
  backHref,
  actions,
}: {
  title: string;
  description?: string;
  backHref?: string;
  actions?: React.ReactNode;
}) {
  return (
    <header className="aw-page-head">
      <div className="aw-page-copy">
        {backHref && (
          <Link href={backHref} className="aw-back-link">
            <ArrowLeft size={14} aria-hidden /> Înapoi
          </Link>
        )}
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {actions && <div className="aw-page-actions">{actions}</div>}
    </header>
  );
}
