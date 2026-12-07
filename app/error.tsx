"use client";

export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <div className="shell state-page">
      <h1>Couldn’t load this page.</h1>
      <p>Try again to fetch the latest posts and comments.</p>
      <button className="button" type="button" onClick={retry}>Try again <span aria-hidden="true">↻</span></button>
    </div>
  );
}
