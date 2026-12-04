import React from 'react';
import { getAdminSession } from '@/lib/auth/session';
import { getAdminClient } from '@/lib/supabase/admin';
import AdminAccountForms from '@/components/admin/AdminAccountForms';

export const dynamic = 'force-dynamic';

export default async function AdminAccountPage() {
  const session = await getAdminSession();
  // The admin layout already redirects when there is no session.
  const admin = session!.admin;
  const { data } = await getAdminClient().from('profiles').select('name, phone, created_at').eq('id', admin.id).maybeSingle();
  return (
    <div className="p-4 sm:p-6 lg:p-10 space-y-5 sm:space-y-6 max-w-3xl mx-auto w-full">
      <div>
        <h1 className="font-display text-3xl font-bold text-[#24211F]">My Account</h1>
        <p className="text-xs text-stone-500 mt-1">Your admin profile, password and sign-in session</p>
      </div>
      <AdminAccountForms profile={{ name: data?.name ?? admin.name, phone: data?.phone ?? '', email: admin.email, role: admin.role, createdAt: data?.created_at ?? null }} />
    </div>
  );
}
