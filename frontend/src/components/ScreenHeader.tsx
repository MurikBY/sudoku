import type { ReactElement, ReactNode } from "react";

type ScreenHeaderProps = {
  title?: string | ReactElement;
  left?: ReactNode;
  right?: ReactNode;
  children?: ReactNode;
};

function HeaderTitle({ title }: { title: ScreenHeaderProps["title"] }) {
  if (typeof title === "string") {
    return <h1 className="gazette-header-title">{title}</h1>;
  }
  return <div className="gazette-header-title">{title}</div>;
}

// One header for every screen but Home: the title centered, at most one action on each side.
// A wide side action pushes the title over instead of covering it.
export function ScreenHeader({ title, left, right, children }: ScreenHeaderProps) {
  return (
    <header className="gazette-header">
      <div className="gazette-header-row">
        <div className="gazette-header-side gazette-header-left">{left}</div>
        <HeaderTitle title={title} />
        <div className="gazette-header-side gazette-header-right">{right}</div>
      </div>
      {children}
      <div className="gazette-header-rule" aria-hidden="true" />
    </header>
  );
}
