'use client';
import { useState, useMemo } from 'react';
import Link from 'next/link';
import Badge from '@/components/ui/Badge';
import { Input } from '@/components/ui/input';
import { isOverstaying } from '@/lib/permit-utils';
import { Search } from 'lucide-react';

type Permit = {
  id: string;
  permitNumber: string;
  visitDate: string;
  visitEndDate?: string;
  startTime: string;
  endTime: string;
  permitCategory?: string;
  status: string;
  visitor: { fullName: string };
  visit?: { status: string } | null;
};

const STATUS_TABS = ['All', 'Expected', 'Inside', 'Overstaying', 'Exited', 'Denied', 'Cancelled'] as const;
type Tab = typeof STATUS_TABS[number];

function visitStatus(p: Permit): string {
  if (p.status === 'CANCELLED') return 'CANCELLED';
  if (p.visit?.status === 'INSIDE' && isOverstaying(
    p.visitDate.slice(0, 10), p.startTime, p.endTime, p.visitEndDate?.slice(0, 10)
  )) return 'OVERSTAYING';
  return p.visit?.status ?? 'EXPECTED';
}

export default function PermitsClient({ permits }: { permits: Permit[] }) {
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState<Tab>('All');

  const counts = useMemo(() => {
    const c: Record<Tab, number> = { All: permits.length, Expected: 0, Inside: 0, Overstaying: 0, Exited: 0, Denied: 0, Cancelled: 0 };
    for (const p of permits) {
      const s = visitStatus(p);
      const t = STATUS_TABS.find(t => t !== 'All' && t.toUpperCase() === s);
      if (t) c[t]++;
    }
    return c;
  }, [permits]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return permits.filter(p => {
      if (tab !== 'All' && visitStatus(p) !== tab.toUpperCase()) return false;
      if (!q) return true;
      return (
        p.visitor.fullName.toLowerCase().includes(q) ||
        p.permitNumber.toLowerCase().includes(q)
      );
    });
  }, [permits, search, tab]);

  return (
    <div className="flex flex-col gap-4">
      {/* Search + tabs */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--muted-foreground)' }} />
          <Input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search visitor name or permit number…"
            className="pl-9"
          />
        </div>
      </div>

      {/* Status tabs */}
      <div className="flex gap-1 flex-wrap">
        {STATUS_TABS.map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors"
            style={tab === t
              ? { background: 'var(--sidebar)', color: 'white' }
              : { background: 'var(--muted)', color: 'var(--muted-foreground)' }
            }
          >
            {t}
            <span className="ml-1.5 opacity-70">{counts[t]}</span>
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="rounded-2xl bg-white shadow-sm overflow-hidden" style={{ border: '1px solid var(--border)' }}>
        {filtered.length === 0 ? (
          <div className="px-5 py-12 text-center text-sm" style={{ color: 'var(--muted-foreground)' }}>
            {permits.length === 0
              ? <>No permits yet. <Link href="/resident/permits/new" style={{ color: 'var(--afit-navy)' }}>Create your first visitor permit →</Link></>
              : 'No permits match your search.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)' }}>
                  <th className="h-10 px-5 text-left font-medium whitespace-nowrap" style={{ color: 'var(--muted-foreground)' }}>Permit No.</th>
                  <th className="h-10 px-3 text-left font-medium whitespace-nowrap" style={{ color: 'var(--muted-foreground)' }}>Visitor</th>
                  <th className="h-10 px-3 text-left font-medium whitespace-nowrap" style={{ color: 'var(--muted-foreground)' }}>Visit Date</th>
                  <th className="h-10 px-3 text-left font-medium whitespace-nowrap" style={{ color: 'var(--muted-foreground)' }}>Category</th>
                  <th className="h-10 px-3 text-left font-medium whitespace-nowrap" style={{ color: 'var(--muted-foreground)' }}>Status</th>
                  <th className="h-10 px-5 text-right font-medium" style={{ color: 'var(--muted-foreground)' }}></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(p => (
                  <tr key={p.id} className="transition-colors hover:bg-muted/30" style={{ borderBottom: '1px solid var(--border)' }}>
                    <td className="px-5 py-3 whitespace-nowrap font-mono text-xs font-semibold">{p.permitNumber}</td>
                    <td className="px-3 py-3 whitespace-nowrap font-medium">{p.visitor.fullName}</td>
                    <td className="px-3 py-3 whitespace-nowrap" style={{ color: 'var(--muted-foreground)' }}>
                      {p.visitDate.slice(0, 10)}{p.visitEndDate ? ` – ${p.visitEndDate.slice(0, 10)}` : ''}
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">{p.permitCategory && <Badge status={p.permitCategory} />}</td>
                    <td className="px-3 py-3 whitespace-nowrap"><Badge status={visitStatus(p)} /></td>
                    <td className="px-5 py-3 text-right whitespace-nowrap">
                      <Link href={`/resident/permits/${p.id}`} className="text-sm font-medium" style={{ color: 'var(--afit-navy)' }}>View</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
