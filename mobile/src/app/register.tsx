import type { ReactNode } from 'react';
import { AuthForm } from '@/components/AuthForm';

export default function RegisterScreen(): ReactNode {
  return <AuthForm mode="register" />;
}
