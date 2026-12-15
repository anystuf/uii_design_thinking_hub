'use client';

import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { getSupabaseBrowserClient } from '@/lib/supabase-browser';
import { workspaceProfile } from '@/lib/authenticated-api';
import { withAuthDeadline } from '@/lib/auth-timeout';

type Role = 'STUDENT' | 'LECTURER' | 'ADMIN' | 'MENTOR';
type Entry = { href: string; label: string };
const defaultEntry: Entry = { href: '/learn', label: 'Start learning' };

export function HomeEntryAction() {
  const [token, setToken] = useState('');
  const [verified, setVerified] = useState<{token: string; entry: Entry} | null>(null);
  useEffect(() => {
    let active = true;
    let changed = false;
    try {
      const auth = getSupabaseBrowserClient().auth;
      const { data: { subscription } } = auth.onAuthStateChange((_event, session) => {
        changed = true;
        if (active) setToken(session?.access_token ?? '');
      });
      void withAuthDeadline(() => auth.getSession()).then(({data,error}) => {
        if (active && !changed && !error) setToken(data.session?.access_token ?? '');
      }).catch(() => { /* Public navigation remains available. */ });
      return () => { active = false; subscription.unsubscribe(); };
    } catch { return () => { active = false; }; }
  }, []);
  useEffect(() => {
    if (!token) { setVerified(null); return; }
    let active = true;
    void workspaceProfile<{role: Role}>(token).then(profile => {
      if (!active) return;
      const entry: Entry = profile.role === 'STUDENT' ? {href:'/classroom',label:'My classroom'}
        : profile.role === 'LECTURER' ? {href:'/classroom',label:'Lecturer workspace'}
        : profile.role === 'ADMIN' ? {href:'/console',label:'Manage courses'}
        : defaultEntry;
      setVerified({token,entry});
    }).catch(() => { if (active) setVerified(null); });
    return () => { active = false; };
  }, [token]);
  const entry = token && verified?.token === token ? verified.entry : defaultEntry;
  return <Link href={entry.href} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#173445] px-4 text-xs font-extrabold text-white transition hover:bg-[#244b60] focus-visible:outline-2 focus-visible:outline-offset-2 sm:px-5">{entry.label} <ArrowUpRight size={16} aria-hidden="true"/></Link>;
}
