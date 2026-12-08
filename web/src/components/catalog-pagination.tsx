import type { ReactNode } from "react";

// Previous and next buttons around where the list stands (`children`), for the catalog lists.
export function CatalogPagination({
  className,
  label,
  previousLabel,
  nextLabel,
  hasPrevious,
  hasNext,
  onPrevious,
  onNext,
  children,
}: {
  className: string;
  label: string;
  previousLabel: string;
  nextLabel: string;
  hasPrevious: boolean;
  hasNext: boolean;
  onPrevious: () => void;
  onNext: () => void;
  children: ReactNode;
}) {
  return (
    <nav className={className} aria-label={label}>
      <button className="button" type="button" disabled={!hasPrevious} onClick={onPrevious}>
        {previousLabel}
      </button>
      {children}
      <button className="button" type="button" disabled={!hasNext} onClick={onNext}>
        {nextLabel}
      </button>
    </nav>
  );
}
