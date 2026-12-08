import React from 'react';
import { DashboardHeader } from '../../components/dashboard/DashboardHeader';
import { useAnalytics } from '../../hooks/useAnalytics';

const panelClassName = 'rounded-2xl border border-white/[0.07] bg-[#0d1423] p-5 sm:p-6';

export const AnalyticsDashboard: React.FC = () => {
  const { summary, loading, error, refresh } = useAnalytics();
  const popularLinks = summary?.popularLinks ?? [];
  const maxClicks = Math.max(1, ...popularLinks.map((link) => link.clicks));

  const statCards = [
    { label: 'Vues de la page', value: summary?.views, note: '30 derniers jours' },
    { label: 'Clics sur les liens', value: summary?.clicks, note: '30 derniers jours' },
    { label: 'Taux de clic', value: summary ? `${summary.ctr.toFixed(1)}%` : undefined, note: 'Clics ÷ vues' },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-8 p-5 sm:p-9">
      <DashboardHeader
        eyebrow="Statistiques"
        title="Analytics"
        description="Les performances de votre page sur les 30 derniers jours."
        actions={
          <button
            type="button"
            onClick={() => void refresh()}
            disabled={loading}
            className="rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-xs font-semibold text-slate-200 transition hover:bg-white/[0.08] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? 'Actualisation…' : 'Actualiser'}
          </button>
        }
      />

      {error && (
        <div role="alert" className="rounded-xl border border-red-400/20 bg-red-400/[0.07] px-4 py-3 text-sm text-red-200">
          Impossible de charger les statistiques : {error}
        </div>
      )}

      <section aria-label="Indicateurs clés" className="grid gap-3 sm:grid-cols-3">
        {statCards.map((stat) => (
          <article key={stat.label} className={`${panelClassName} transition hover:border-white/[0.13]`}>
            <p className="text-xs font-medium text-slate-400">{stat.label}</p>
            <p className="mt-3 text-3xl font-semibold tracking-[-0.05em] text-white">
              {loading ? (
                <span aria-hidden="true" className="inline-block h-8 w-20 animate-pulse rounded bg-white/10" />
              ) : typeof stat.value === 'number' ? stat.value.toLocaleString() : stat.value ?? '—'}
            </p>
            <p className="mt-4 border-t border-white/[0.06] pt-3 text-[10px] text-slate-500">{stat.note}</p>
          </article>
        ))}
      </section>

      <section aria-labelledby="top-links-title" className={`${panelClassName} space-y-6`}>
        <div>
          <h2 id="top-links-title" className="text-sm font-semibold text-white">Liens les plus cliqués</h2>
          <p className="mt-1 text-xs text-slate-500">Classés par nombre de clics</p>
        </div>

        {loading ? (
          <div aria-hidden="true" className="space-y-4">
            {Array.from({ length: 3 }, (_, index) => (
              <div key={index} className="h-12 animate-pulse rounded-xl bg-white/[0.04]" />
            ))}
          </div>
        ) : popularLinks.length > 0 ? (
          <ol className="space-y-5">
            {popularLinks.map((link, index) => (
              <li key={link.link_id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/[0.04] text-xs font-semibold text-slate-400">{index + 1}</span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-white">{link.title}</p>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
                    <div className="h-full rounded-full bg-blue-400 transition-all duration-500" style={{ width: `${(link.clicks / maxClicks) * 100}%` }} />
                  </div>
                  <p className="mt-1.5 truncate font-mono text-[11px] text-slate-500">{link.url}</p>
                </div>
                <span className="whitespace-nowrap text-sm font-semibold text-blue-200">{link.clicks.toLocaleString()} clics</span>
              </li>
            ))}
          </ol>
        ) : (
          <div className="rounded-xl border border-dashed border-white/10 p-8 text-center">
            <p className="text-sm text-slate-300">Aucun clic sur les 30 derniers jours.</p>
            <p className="mt-1 text-xs text-slate-500">Partagez votre lien pour commencer à voir vos performances.</p>
          </div>
        )}
      </section>
    </div>
  );
};
