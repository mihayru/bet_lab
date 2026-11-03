'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { apiFetch, errorCode, errorMessage } from '@/client/api';
import { useSession } from './SessionProvider';

interface AuthFormProps {
  mode: 'login' | 'register';
}

export function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const { refresh } = useSession();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<{ message: string; code?: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const isRegister = mode === 'register';

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await apiFetch(isRegister ? '/api/auth/register' : '/api/auth/login', {
        body: { email, password },
      });
      await refresh();
      // New players land on the wallet to see the welcome bonus offer.
      router.push(isRegister ? '/wallet' : '/');
    } catch (caught) {
      setError({ message: errorMessage(caught), code: errorCode(caught) });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="card auth-card">
      <h1 data-testid="auth-title">{isRegister ? 'Create account' : 'Log in'}</h1>
      <form onSubmit={handleSubmit} className="form" data-testid="auth-form" noValidate>
        <label>
          Email
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            data-testid="auth-email-input"
          />
        </label>
        <label>
          Password
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={isRegister ? 'new-password' : 'current-password'}
            data-testid="auth-password-input"
          />
        </label>
        {isRegister && (
          <p className="muted small">At least 8 characters, with a letter and a digit.</p>
        )}
        {error && (
          <p className="error" role="alert" data-testid="auth-error" data-error-code={error.code}>
            {error.message}
          </p>
        )}
        <button
          className="btn btn-primary"
          type="submit"
          disabled={submitting}
          data-testid="auth-submit-button"
        >
          {isRegister ? 'Sign up' : 'Log in'}
        </button>
      </form>
      <p className="muted small">
        {isRegister ? 'Already have an account? ' : 'New to BetLab? '}
        <Link href={isRegister ? '/login' : '/register'} data-testid="auth-switch-link">
          {isRegister ? 'Log in' : 'Create an account'}
        </Link>
      </p>
    </section>
  );
}
