'use client';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
export function Refresh() {
  const r = useRouter();
  useEffect(() => { const t = setInterval(() => { if (!document.hidden) r.refresh(); }, 5000); return () => clearInterval(t); }, [r]);
  return null;
}
