import Link from 'next/link';

export function LoginRequired() {
  return (
    <section className="card" data-testid="login-required">
      <p>You need to be logged in to see this page.</p>
      <Link href="/login" className="btn btn-primary" data-testid="login-required-link">
        Log in
      </Link>
    </section>
  );
}
