import type { ReactNode } from 'react';
import { AuthForm } from '@/components/AuthForm';

export default function LoginScreen(): ReactNode {
  return <AuthForm mode="login" />;
}
