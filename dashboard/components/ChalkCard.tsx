import { ReactNode } from "react";

export function ChalkCard({
  title,
  children,
  className = "",
}: {
  title?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`chalk-border p-4 md:p-5 chalk-erase ${className}`}
      style={{ minHeight: 80 }}
    >
      {title ? (
        <div className="mb-2 text-2xl chalk-glow tracking-wide">{title}</div>
      ) : null}
      {children}
    </div>
  );
}
