import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { DashboardHeader } from '../../components/dashboard/DashboardHeader';
import { useUserPage } from '../../hooks/useUserPage';
import { supabase } from '../../lib/supabase';

type StatKind = 'views' | 'clicks' | 'ctr';

type ChecklistItem = {
  label: string;
  done: boolean;
  to: string;
};

const panelClassName = 'rounded-2xl border border-white/[0.07] bg-[#0d1423] p-5 sm:p-6';

const StatIcon = ({ kind }: { kind: StatKind }) => {
  const paths = {
    views: <><path d="M2.5 12s3.3-6 9.5-6 9.5 6 9.5 6-3.3 6-9.5 6-9.5-6-9.5-6Z" /><circle cx="12" cy="12" r="2.5" /></>,
    clicks: <><path d="M7 3.5 18.5 14l-5.4.7-.8 5.1L7 3.5Z" /><path d="m14 15 3.5 4" /></>,
    ctr: <><path d="m5 17 5-5 3 3 6-7" /><path d="M14 8h5v5" /></>,
  };

  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">{paths[kind]}</svg>;
};

const OverviewSkeleton: React.FC = () => (
  <div className="mx-auto max-w-7xl space-y-8 p-5 sm:p-9">
    <p role="status" className="sr-only">Chargement de votre espace…</p>
    <div className="space-y-3 border-b border-white/[0.07] pb-7" aria-hidden="true">
      <div className="h-3 w-40 animate-pulse rounded bg-white/10" />
      <div className="h-9 w-72 max-w-full animate-pulse rounded bg-white/10" />
    </div>
    <div aria-hidden="true" className="h-24 animate-pulse rounded-2xl border border-white/[0.07] bg-[#0d1423]" />
    <div aria-hidden="true" className="grid gap-3 sm:grid-cols-3">
      {Array.from({ length: 3 }, (_, index) => (
        <div key={index} className="h-32 animate-pulse rounded-2xl border border-white/[0.07] bg-[#0d1423]" />
      ))}
    </div>
  </div>
);

export const DashboardOverview: React.FC = () => {
  const { profile, page, links, loading, error, refresh } = useUserPage();
  const [views, setViews] = useState<number>(0);
  const [clicks, setClicks] = useState<number>(0);
  const [copied, setCopied] = useState(false);
  const [statsError, setStatsError] = useState('');
  const activeLinks = links.filter((link) => link.is_active);

  useEffect(() => {
    let cancelled = false;

    const fetchQuickStats = async () => {
      if (!page) return;
      setStatsError('');
      const [viewsResult, clicksResult] = await Promise.all([
        supabase.from('page_views').select('*', { count: 'exact', head: true }).eq('page_id', page.id),
        supabase.from('link_clicks').select('*', { count: 'exact', head: true }).eq('page_id', page.id),
      ]);
      if (cancelled) return;

      if (viewsResult.error || clicksResult.error) {
        setStatsError('Impossible de charger les statistiques. Vérifiez les autorisations Supabase.');
        return;
      }
      setViews(viewsResult.count ?? 0);
      setClicks(clicksResult.count ?? 0);
    };

    void fetchQuickStats();
    return () => { cancelled = true; };
  }, [page]);

  if (loading) return <OverviewSkeleton />;

  if (error) {
    return (
      <div className="mx-auto max-w-3xl p-5 sm:p-9">
        <div role="alert" className="rounded-2xl border border-red-400/20 bg-red-400/[0.06] p-5 text-sm text-red-200">
          <p>{error}</p>
          <button type="button" onClick={() => void refresh()} className="mt-4 rounded-xl bg-white px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-slate-200">
            Réessayer
          </button>
        </div>
      </div>
    );
  }

  const publicUrl = profile ? `${window.location.origin}/u/${profile.username}` : '';
  const greetingName = profile?.display_name || profile?.username;

  const handleCopyLink = async () => {
    if (!publicUrl) return;
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setStatsError('Impossible de copier le lien. Copiez l’adresse affichée manuellement.');
    }
  };

  const stats = [
    { label: 'Vues de la page', value: views.toLocaleString(), note: 'Depuis la mise en ligne', icon: 'views' as const, tone: 'text-blue-300 bg-blue-400/10' },
    { label: 'Clics sur les liens', value: clicks.toLocaleString(), note: `${activeLinks.length} liens actifs`, icon: 'clicks' as const, tone: 'text-cyan-200 bg-cyan-400/10' },
    { label: 'Taux de clic', value: views > 0 ? `${((clicks / views) * 100).toFixed(1)}%` : '—', note: 'Clics ÷ vues', icon: 'ctr' as const, tone: 'text-indigo-200 bg-indigo-400/10' },
  ];

  const checklist: ChecklistItem[] = [
    { label: 'Ajouter une bio à votre profil', done: Boolean(profile?.bio?.trim()), to: '/dashboard/page' },
    { label: 'Publier au moins un lien actif', done: activeLinks.length > 0, to: '/dashboard/page' },
    { label: 'Recevoir vos premières vues', done: views > 0, to: '/dashboard/analytics' },
  ];
  const completedSteps = checklist.filter((item) => item.done).length;
  const progress = Math.round((completedSteps / checklist.length) * 100);

  return (
    <div className="mx-auto max-w-7xl space-y-8 p-5 sm:p-9">
      <DashboardHeader
        eyebrow="Votre espace créateur"
        title={greetingName ? `Bonjour, ${greetingName}` : 'Bonjour'}
        description="Voici ce qui se passe sur votre page Boostly."
        actions={
          <>
            <Link to="/dashboard/page" className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-xs font-semibold text-slate-200 transition hover:bg-white/[0.08]">
              Gérer mes liens
            </Link>
            <Link to="/dashboard/appearance" className="inline-flex items-center gap-2 rounded-xl bg-blue-500 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-blue-400">
              Personnaliser ma page <span aria-hidden="true">↗</span>
            </Link>
          </>
        }
      />

      <section aria-labelledby="share-title" className={`${panelClassName} flex flex-col gap-5 md:flex-row md:items-center md:justify-between`}>
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-200">
            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
            Prête à partager
          </p>
          <h2 id="share-title" className="mt-3 text-lg font-semibold text-white">Votre lien unique</h2>
          <p className="mt-1 text-xs text-slate-400">Ajoutez-le à votre bio Instagram, TikTok ou YouTube.</p>
        </div>
        <div className="flex min-w-0 flex-col gap-2 rounded-xl border border-white/10 bg-black/25 p-2 sm:flex-row sm:items-center md:max-w-md md:flex-1">
          <span className="min-w-0 flex-1 truncate px-2 font-mono text-xs text-blue-200">{publicUrl || 'Chargement du lien…'}</span>
          <div className="flex gap-2">
            <button type="button" onClick={() => void handleCopyLink()} disabled={!publicUrl} className="rounded-lg bg-blue-500 px-3 py-2 text-xs font-bold text-white transition hover:bg-blue-400 disabled:opacity-50">
              {copied ? 'Copié ✓' : 'Copier le lien'}
            </button>
            {publicUrl && (
              <a href={publicUrl} target="_blank" rel="noreferrer" className="rounded-lg border border-white/10 px-3 py-2 text-center text-xs font-semibold text-slate-300 transition hover:bg-white/[0.06]">
                Aperçu ↗
              </a>
            )}
          </div>
        </div>
      </section>

      {statsError && <div role="alert" className="rounded-xl border border-amber-300/15 bg-amber-400/[0.07] px-4 py-3 text-xs text-amber-200">{statsError}</div>}

      <section aria-labelledby="performance-title">
        <div className="mb-4 flex items-end justify-between gap-4">
          <div>
            <h2 id="performance-title" className="text-sm font-semibold text-white">Performances</h2>
            <p className="mt-1 text-xs text-slate-500">Depuis la création de votre page</p>
          </div>
          <Link to="/dashboard/analytics" className="text-xs font-semibold text-blue-300 transition hover:text-white">Voir les analytics →</Link>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          {stats.map((stat) => (
            <article key={stat.label} className="rounded-2xl border border-white/[0.07] bg-[#0d1423] p-5 transition hover:border-white/[0.13]">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-medium text-slate-400">{stat.label}</p>
                  <p className="mt-3 text-3xl font-semibold tracking-[-0.05em] text-white">{stat.value}</p>
                </div>
                <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${stat.tone}`}><StatIcon kind={stat.icon} /></span>
              </div>
              <p className="mt-4 border-t border-white/[0.06] pt-3 text-[10px] text-slate-500">{stat.note}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <article aria-labelledby="checklist-title" className={panelClassName}>
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 id="checklist-title" className="text-sm font-semibold text-white">Lancer votre page</h2>
              <p className="mt-1 text-xs text-slate-500">{completedSteps} sur {checklist.length} étapes terminées</p>
            </div>
            <span className="text-sm font-semibold text-blue-200">{progress}%</span>
          </div>
          <div
            role="progressbar"
            aria-label="Progression de la mise en route"
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
            className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/[0.06]"
          >
            <div className="h-full rounded-full bg-blue-400 transition-all duration-500" style={{ width: `${progress}%` }} />
          </div>
          <ul className="mt-5 divide-y divide-white/[0.06]">
            {checklist.map((item) => (
              <li key={item.label}>
                <Link to={item.to} className="flex items-center gap-3 py-3 text-xs transition hover:text-white">
                  <span aria-hidden="true" className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] ${item.done ? 'bg-emerald-400/15 text-emerald-200' : 'border border-white/15 text-transparent'}`}>✓</span>
                  <span className={item.done ? 'text-slate-500 line-through' : 'text-slate-200'}>
                    {item.label}
                    {item.done && <span className="sr-only"> (terminé)</span>}
                  </span>
                  <span aria-hidden="true" className="ml-auto text-slate-600">→</span>
                </Link>
              </li>
            ))}
          </ul>
        </article>

        <article aria-labelledby="boost-ai-title" className={`${panelClassName} border-indigo-300/15 bg-[#11163a]`}>
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-indigo-200">Boost AI</p>
          <h2 id="boost-ai-title" className="mt-3 text-lg font-semibold text-white">Des recommandations basées sur vos données</h2>
          <p className="mt-2 text-xs leading-5 text-slate-400">Ordre des liens, présentation et performance : Boost AI repère ce qui peut mieux convertir votre audience.</p>
          <Link to="/dashboard/boost-ai" className="mt-5 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-slate-950 transition hover:bg-indigo-50">
            Analyser ma page <span aria-hidden="true">↗</span>
          </Link>
        </article>
      </section>
    </div>
  );
};
