import type { User } from '@/features/auth/api/auth-api';

export function initials(user: Pick<User, 'firstName' | 'lastName' | 'email'>): string {
  const fromName = [user.firstName, user.lastName].map((part) => part?.trim()[0] ?? '').join('');
  return (fromName || user.email.slice(0, 2)).toUpperCase();
}
