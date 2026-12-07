import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Margin — The Reading Room", template: "%s | Margin" },
  description: "An open collection of posts and reader discussions.",
};

function Wordmark() {
  return (
    <Link href="/" className="wordmark" aria-label="Margin home">
      <svg viewBox="0 0 34 31" fill="currentColor" aria-hidden="true">
        <path d="M1 4 9 2l6 23-8 3zM11 4l7-3 6 23-7 3zM21 7l7-4 5 20-7 4z" />
      </svg>
      Margin
    </Link>
  );
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a className="skip-link" href="#main-content">Skip to content</a>
        <header className="masthead">
          <div className="shell masthead-inner">
            <Wordmark />
            <nav aria-label="Main navigation">
              <Link className="index-link" href="/#post-index">
                <span className="index-icon" aria-hidden="true" />
                Post index
              </Link>
            </nav>
          </div>
        </header>
        <main id="main-content" tabIndex={-1}>{children}</main>
        <footer className="site-footer">
          <div className="shell footer-inner">
            <Wordmark />
            <a className="back-link" href="#main-content">Back to top <span aria-hidden="true">↑</span></a>
          </div>
        </footer>
      </body>
    </html>
  );
}
