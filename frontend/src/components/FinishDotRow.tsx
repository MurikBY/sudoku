import { Fragment, type ReactNode } from "react";

// A row of the finish screen breaks only after a dot: each item keeps its own dot with it and
// never wraps inside, so no line starts with a dot.
export function FinishDotRow({ className, items }: { className: string; items: ReactNode[] }) {
  const lastIndex = items.length - 1;
  return (
    <div className={className}>
      {items.map((item, index) => (
        <Fragment key={index}>
          <span className="gazette-finish-row-item">
            {item}
            {index < lastIndex && (
              <span className="gazette-finish-row-dot" aria-hidden="true">
                ·
              </span>
            )}
          </span>
          {index < lastIndex && " "}
        </Fragment>
      ))}
    </div>
  );
}
