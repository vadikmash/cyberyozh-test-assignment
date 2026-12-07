"use client";

import Link from "next/link";
import type { ReactNode } from "react";

// Keep the App Router's history entry and move keyboard focus to the destination.
export function FragmentLink({ target, className, children }: {
  target: string;
  className: string;
  children: ReactNode;
}) {
  function focusTarget() {
    const element = document.getElementById(target);
    element?.focus({ preventScroll: true });
    element?.scrollIntoView();
  }

  return (
    <Link href={`#${target}`} className={className} scroll={false} onNavigate={focusTarget}>
      {children}
    </Link>
  );
}
