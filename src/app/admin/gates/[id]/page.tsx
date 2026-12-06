'use client';
import { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, LogIn, LogOut, XCircle, User, Shield, Calendar, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

type Event = {
  id: string;
  type: 'ENTRY' | 'EXIT' | 'DENIED' | 'DEP_ENTRY' | 'DEP_EXIT';
  at: string;
  personName: string;
  personPhone: string;
  residentName: string;
  houseNumber: string;
  guardName: string | null;
  guardServiceNumber: string | null;
  permitNumber: string | null;
  denialReason: string | null;
};

const TYPE_META = {
  ENTRY:     { label: 'Entry granted',   color: '#16a34a', bg: '#f0fdf4', border: '#bbf7d0', Icon: LogIn    },
  EXIT:      { label: 'Exit recorded',   color: '#2563eb', bg: '#eff6ff', border: '#bfdbfe', Icon: LogOut   },
  DENIED:    { label: 'Entry denied',    color: '#dc2626', bg: '#fef2f2', border: '#fecaca', Icon: XCircle  },
  DEP_ENTRY: { label: 'Resident entry',  color: '#7c3aed', bg: '#f5f3ff', border: '#ddd6fe', Icon: User     },
  DEP_EXIT:  { label: 'Resident exit',   color: '#0891b2', bg: '#ecfeff', border: '#a5f3fc', Icon: User     },
};

function fmt(iso: string) {
  const d = new Date(iso);
  return {
    date: d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
    time: d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
  };
}

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

export default function GateLogPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const [gateName, setGateName] = useState('');
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [from, setFrom] = useState(todayStr());
  const [to, setTo]     = useState(todayStr());

  const load = useCallback(async (f: string, t: string) => {
    setLoading(true);
    setError('');
    const params = new URLSearchParams();
    if (f) params.set('from', f);
    if (t) params.set('to', t);
    const res = await fetch(`/api/admin/gates/${id}/log?${params}`);
    const data = await res.json();
    setLoading(false);
    if (!res.ok) { setError(data.error || 'Failed to load'); return; }
    setGateName(data.gate.name);
    setEvents(data.events);
  }, [id]);

  useEffect(() => { load(from, to); }, [load, from, to]);

  function exportCsv() {
    const rows = [
      ['Date', 'Time', 'Type', 'Person', 'Phone', 'Resident', 'House', 'Guard', 'Service No.', 'Permit No.', 'Denial Reason'],
      ...events.map(e => {
        const { date, time } = fmt(e.at);
        return [date, time, TYPE_META[e.type].label, e.personName, e.personPhone, e.residentName, e.houseNumber, e.guardName ?? '', e.guardServiceNumber ?? '', e.permitNumber ?? '', e.denialReason ?? ''];
      }),
    ];
    const csv = rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = `gate-log-${gateName.replace(/\s+/g, '-')}-${from}-to-${to}.csv`;
    a.click();
  }

  const counts = {
    ENTRY:     events.filter(e => e.type === 'ENTRY').length,
    DENIED:    events.filter(e => e.type === 'DENIED').length,
    EXIT:      events.filter(e => e.type === 'EXIT').length,
    DEP_ENTRY: events.filter(e => e.type === 'DEP_ENTRY').length,
  };

  // Group events by date
  const grouped = events.reduce<Record<string, Event[]>>((acc, e) => {
    const { date } = fmt(e.at);
    (acc[date] ??= []).push(e);
    return acc;
  }, {});

  return (
    <div className="min-h-screen" style={{ background: 'var(--background)' }}>
      {/* Header */}
      <div style={{ background: 'var(--sidebar)' }} className="px-6 py-4">
        <div className="max-w-4xl mx-auto flex items-center gap-4">
          <button
            onClick={() => router.push('/admin/gates')}
            className="flex items-center gap-1.5 text-sm font-medium text-white/70 hover:text-white transition-colors"
          >
            <ArrowLeft size={15} /> Gates
          </button>
          <div className="w-px h-4 bg-white/20" />
          <div className="flex items-center gap-2">
            <Shield size={16} className="text-white/60" />
            <span className="text-white font-semibold text-sm">{gateName || 'Gate'}</span>
          </div>
          <span className="ml-auto text-white/50 text-xs font-medium">Activity Log</span>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-6 py-6 flex flex-col gap-6">

        {/* Filters + export */}
        <div className="flex flex-wrap items-end gap-4">
          <div>
            <Label className="text-xs mb-1 block">From</Label>
            <Input type="date" value={from} onChange={e => setFrom(e.target.value)} className="w-40" />
          </div>
          <div>
            <Label className="text-xs mb-1 block">To</Label>
            <Input type="date" value={to} onChange={e => setTo(e.target.value)} className="w-40" />
          </div>
          <Button variant="outline" size="sm" onClick={() => { setFrom(todayStr()); setTo(todayStr()); }}>
            Today
          </Button>
          <Button variant="outline" size="sm" onClick={() => {
            const d = new Date(); d.setDate(d.getDate() - 6);
            setFrom(d.toISOString().slice(0, 10)); setTo(todayStr());
          }}>
            Last 7 days
          </Button>
          <Button variant="outline" size="sm" onClick={() => { setFrom(''); setTo(''); }}>
            All time
          </Button>
          {events.length > 0 && (
            <Button variant="outline" size="sm" onClick={exportCsv} className="ml-auto">
              <Download size={14} /> Export CSV
            </Button>
          )}
        </div>

        {/* Summary cards */}
        {!loading && events.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {([
              { key: 'ENTRY',  label: 'Entries granted', color: '#16a34a' },
              { key: 'DENIED', label: 'Entries denied',  color: '#dc2626' },
              { key: 'EXIT',   label: 'Exits recorded',  color: '#2563eb' },
              { key: 'DEP_ENTRY', label: 'Resident entries', color: '#7c3aed' },
            ] as const).map(({ key, label, color }) => (
              <div key={key} className="rounded-xl p-4" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
                <div className="text-2xl font-extrabold" style={{ color }}>{counts[key]}</div>
                <div className="text-xs mt-0.5" style={{ color: 'var(--muted-foreground)' }}>{label}</div>
              </div>
            ))}
          </div>
        )}

        {/* Log */}
        {loading && (
          <p className="text-sm text-center py-12" style={{ color: 'var(--muted-foreground)' }}>Loading…</p>
        )}
        {error && (
          <p className="text-sm text-center py-12" style={{ color: 'var(--danger)' }}>{error}</p>
        )}
        {!loading && !error && events.length === 0 && (
          <div className="text-center py-16 flex flex-col items-center gap-3">
            <Calendar size={36} style={{ color: 'var(--muted-foreground)', opacity: 0.4 }} />
            <p className="text-sm font-medium" style={{ color: 'var(--muted-foreground)' }}>No activity recorded for this period</p>
          </div>
        )}

        {!loading && Object.entries(grouped).map(([date, dayEvents]) => (
          <div key={date} className="flex flex-col gap-1">
            <div className="flex items-center gap-3 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--muted-foreground)' }}>{date}</span>
              <div className="flex-1 h-px" style={{ background: 'var(--border)' }} />
              <span className="text-xs" style={{ color: 'var(--muted-foreground)' }}>{dayEvents.length} event{dayEvents.length !== 1 ? 's' : ''}</span>
            </div>

            {dayEvents.map(e => {
              const meta = TYPE_META[e.type];
              const { time } = fmt(e.at);
              return (
                <div
                  key={e.id}
                  className="rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-start gap-3"
                  style={{ background: meta.bg, border: `1px solid ${meta.border}` }}
                >
                  {/* Type badge + time */}
                  <div className="flex items-center gap-2 shrink-0 sm:w-44">
                    <meta.Icon size={14} style={{ color: meta.color, flexShrink: 0 }} />
                    <div>
                      <div className="text-xs font-bold" style={{ color: meta.color }}>{meta.label}</div>
                      <div className="text-xs font-mono" style={{ color: meta.color, opacity: 0.7 }}>{time}</div>
                    </div>
                  </div>

                  {/* Person + resident */}
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-sm" style={{ color: 'var(--foreground)' }}>{e.personName}</div>
                    {e.personPhone && (
                      <div className="text-xs" style={{ color: 'var(--muted-foreground)' }}>{e.personPhone}</div>
                    )}
                    <div className="text-xs mt-0.5" style={{ color: 'var(--muted-foreground)' }}>
                      {e.residentName} · {e.houseNumber}
                    </div>
                    {e.permitNumber && (
                      <div className="text-xs font-mono mt-0.5" style={{ color: 'var(--muted-foreground)' }}>{e.permitNumber}</div>
                    )}
                    {e.denialReason && (
                      <div className="text-xs mt-1 font-medium" style={{ color: '#dc2626' }}>
                        Reason: {e.denialReason}
                      </div>
                    )}
                  </div>

                  {/* Guard */}
                  <div className="shrink-0 text-right">
                    {e.guardName ? (
                      <>
                        <div className="text-xs font-semibold" style={{ color: 'var(--foreground)' }}>{e.guardName}</div>
                        {e.guardServiceNumber && (
                          <div className="text-xs font-mono" style={{ color: 'var(--muted-foreground)' }}>{e.guardServiceNumber}</div>
                        )}
                      </>
                    ) : (
                      <div className="text-xs" style={{ color: 'var(--muted-foreground)' }}>Gate device</div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
