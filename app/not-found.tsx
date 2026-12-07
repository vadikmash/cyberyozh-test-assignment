import Link from "next/link";

export default function NotFound() {
  return (
    <div className="shell state-page">
      <p className="eyebrow">404</p>
      <h1>Page not found.</h1>
      <p>Return to the index to find a post in the collection.</p>
      <Link href="/" className="button">Go to post index <span aria-hidden="true">→</span></Link>
    </div>
  );
}
