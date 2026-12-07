"use client";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="shell state-page">
      <h1>Couldn’t load this page.</h1>
      <p>Try again to fetch the latest posts and comments.</p>
      <button className="button" type="button" onClick={reset}>Try again <span aria-hidden="true">↻</span></button>
    </div>
  );
}
