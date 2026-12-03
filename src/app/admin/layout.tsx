import React from 'react';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { getAdminSession } from '@/lib/auth/session';
import AdminShell from '@/components/admin/AdminShell';

import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Admin', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = (await headers()).get('x-pathname') ?? '';
  const isLogin = pathname === '/admin/login';
  const session = await getAdminSession();

  if (isLogin) {
    // Already signed in? Skip the form.
    if (session) redirect('/admin');
    return <>{children}</>;
  }
  if (!session) {
    redirect(`/admin/login${pathname.startsWith('/admin') ? `?returnUrl=${encodeURIComponent(pathname)}` : ''}`);
  }
  return (
    <AdminShell name={session.admin.name} role={session.admin.role}>
      {children}
    </AdminShell>
  );
}
