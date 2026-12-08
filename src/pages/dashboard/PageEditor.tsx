import React, { useState } from 'react';
import { DashboardHeader } from '../../components/dashboard/DashboardHeader';
import { useUserPage } from '../../hooks/useUserPage';
import { LivePreview } from '../../components/preview/LivePreview';
import { supabase } from '../../lib/supabase';
import { createLink, deleteLink, updateLink } from '../../services/pageService';
import { LinkItem } from '../../types/database.types';

type ScheduleDraft = { starts_at: string; ends_at: string };

const panelClassName = 'rounded-2xl border border-white/[0.07] bg-[#0d1423] p-5 sm:p-6';
const labelClassName = 'space-y-1.5 text-xs font-medium text-slate-400';
const inputClassName = 'w-full rounded-xl border border-white/10 bg-black/25 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-600 outline-none transition focus:border-blue-400/60 focus:ring-2 focus:ring-blue-500/20';

function toLocalDateTime(value: string | null): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

function fromLocalDateTime(value: string): string | null {
  return value ? new Date(value).toISOString() : null;
}

function getLinkStatus(link: LinkItem): string {
  if (!link.is_active) return 'Masqué';
  const now = Date.now();
  if (link.starts_at && new Date(link.starts_at).getTime() > now) return `Programmé · ${new Date(link.starts_at).toLocaleString()}`;
  if (link.ends_at && new Date(link.ends_at).getTime() <= now) return 'Expiré';
  if (link.ends_at) return `En ligne jusqu’au ${new Date(link.ends_at).toLocaleString()}`;
  return 'En ligne';
}

function getLinkTone(link: LinkItem): string {
  if (!link.is_active) return 'bg-slate-500/10 text-slate-400';
  const now = Date.now();
  if (link.starts_at && new Date(link.starts_at).getTime() > now) return 'bg-amber-400/10 text-amber-200';
  if (link.ends_at && new Date(link.ends_at).getTime() <= now) return 'bg-red-400/10 text-red-300';
  return 'bg-emerald-400/10 text-emerald-200';
}

const TrashIcon = () => (
  <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" />
  </svg>
);

export const PageEditor: React.FC = () => {
  const { profile, page, links, setLinks, setProfile } = useUserPage();
  const [newTitle, setNewTitle] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [newStartsAt, setNewStartsAt] = useState('');
  const [newEndsAt, setNewEndsAt] = useState('');
  const [scheduleDrafts, setScheduleDrafts] = useState<Record<string, ScheduleDraft>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const publicUrl = profile ? `${window.location.origin}/u/${profile.username}` : '';
  const activeCount = links.filter((link) => link.is_active).length;

  const handleAddLink = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!page || !newTitle.trim() || !newUrl.trim()) return;
    const startsAt = fromLocalDateTime(newStartsAt);
    const endsAt = fromLocalDateTime(newEndsAt);
    if (startsAt && endsAt && new Date(startsAt) >= new Date(endsAt)) {
      setError('La date de fin doit être postérieure à la date de début.');
      return;
    }

    setLoading(true);
    setError('');
    setNotice('');
    try {
      const link = await createLink(page.id, {
        title: newTitle.trim(),
        url: newUrl.trim(),
        position: links.length,
        starts_at: startsAt,
        ends_at: endsAt,
      });
      setLinks([...links, link]);
      setNewTitle('');
      setNewUrl('');
      setNewStartsAt('');
      setNewEndsAt('');
      setNotice('Lien ajouté.');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Impossible d’ajouter ce lien.');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleActive = async (link: LinkItem) => {
    setError('');
    try {
      await updateLink(link.id, { is_active: !link.is_active });
      setLinks(links.map((item) => item.id === link.id ? { ...item, is_active: !link.is_active } : item));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Impossible de modifier ce lien.');
    }
  };

  const handleSaveSchedule = async (link: LinkItem) => {
    const draft = scheduleDrafts[link.id] ?? {
      starts_at: toLocalDateTime(link.starts_at),
      ends_at: toLocalDateTime(link.ends_at),
    };
    const startsAt = fromLocalDateTime(draft.starts_at);
    const endsAt = fromLocalDateTime(draft.ends_at);
    if (startsAt && endsAt && new Date(startsAt) >= new Date(endsAt)) {
      setError('La date de fin doit être postérieure à la date de début.');
      return;
    }

    setError('');
    setNotice('');
    try {
      await updateLink(link.id, { starts_at: startsAt, ends_at: endsAt });
      setLinks(links.map((item) => item.id === link.id ? { ...item, starts_at: startsAt, ends_at: endsAt } : item));
      setScheduleDrafts((current) => {
        const next = { ...current };
        delete next[link.id];
        return next;
      });
      setNotice('Programmation enregistrée.');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Impossible d’enregistrer la programmation.');
    }
  };

  const handleDeleteLink = async (id: string) => {
    setError('');
    try {
      await deleteLink(id);
      setLinks(links.filter((link) => link.id !== id));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Impossible de supprimer ce lien.');
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-8 p-5 sm:p-9">
      <DashboardHeader
        eyebrow="Ma page"
        title="Éditeur de page"
        description="Gérez vos liens et choisissez quand ils apparaissent sur votre page publique."
        actions={publicUrl ? (
          <a href={publicUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-xs font-semibold text-slate-200 transition hover:bg-white/[0.08]">
            Voir ma page <span aria-hidden="true">↗</span>
          </a>
        ) : undefined}
      />

      {error && <div role="alert" className="rounded-xl border border-red-400/20 bg-red-400/[0.07] px-4 py-3 text-sm text-red-200">{error}</div>}
      {notice && <div role="status" className="rounded-xl border border-emerald-400/20 bg-emerald-400/[0.07] px-4 py-3 text-sm text-emerald-200">{notice}</div>}

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0 space-y-6">
          <section aria-labelledby="profile-title" className={`${panelClassName} space-y-5`}>
            <div>
              <h2 id="profile-title" className="text-sm font-semibold text-white">Profil</h2>
              <p className="mt-1 text-xs text-slate-500">Votre nom et votre bio apparaissent en haut de votre page.</p>
            </div>
            <label className={labelClassName}>
              Nom affiché
              <input
                type="text"
                value={profile?.display_name || ''}
                onChange={(event) => setProfile(profile ? { ...profile, display_name: event.target.value } : null)}
                onBlur={async () => {
                  if (!profile) return;
                  const { error: updateError } = await supabase.from('profiles').update({ display_name: profile.display_name }).eq('id', profile.id);
                  if (updateError) setError(updateError.message);
                }}
                className={inputClassName}
              />
            </label>
            <label className={labelClassName}>
              Bio
              <textarea
                value={profile?.bio || ''}
                onChange={(event) => setProfile(profile ? { ...profile, bio: event.target.value } : null)}
                onBlur={async () => {
                  if (!profile) return;
                  const { error: updateError } = await supabase.from('profiles').update({ bio: profile.bio }).eq('id', profile.id);
                  if (updateError) setError(updateError.message);
                }}
                rows={3}
                className={`${inputClassName} resize-none`}
              />
            </label>
          </section>

          <section aria-labelledby="add-link-title" className={`${panelClassName} space-y-5`}>
            <div>
              <h2 id="add-link-title" className="text-sm font-semibold text-white">Ajouter un lien</h2>
              <p className="mt-1 text-xs text-slate-500">Il apparaît immédiatement sur votre page, sauf si vous le programmez.</p>
            </div>
            <form onSubmit={(event) => void handleAddLink(event)} className="space-y-4">
              <label className={labelClassName}>
                Titre
                <input required type="text" placeholder="Mon portfolio" value={newTitle} onChange={(event) => setNewTitle(event.target.value)} className={inputClassName} />
              </label>
              <label className={labelClassName}>
                Adresse
                <input required type="url" placeholder="https://..." value={newUrl} onChange={(event) => setNewUrl(event.target.value)} className={inputClassName} />
              </label>
              <details className="rounded-xl border border-white/[0.07] bg-black/20 p-4">
                <summary className="cursor-pointer text-xs font-semibold text-blue-300 transition hover:text-white">Programmer la visibilité (optionnel)</summary>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <label className={labelClassName}>
                    Publier à partir de
                    <input type="datetime-local" value={newStartsAt} onChange={(event) => setNewStartsAt(event.target.value)} className={inputClassName} />
                  </label>
                  <label className={labelClassName}>
                    Retirer à partir de
                    <input type="datetime-local" value={newEndsAt} onChange={(event) => setNewEndsAt(event.target.value)} className={inputClassName} />
                  </label>
                </div>
                <p className="mt-3 text-[11px] text-slate-500">Laissez vide pour un lien sans date de début ni de fin.</p>
              </details>
              <button type="submit" disabled={loading} className="w-full rounded-xl bg-blue-500 py-3 text-sm font-bold text-white transition hover:bg-blue-400 disabled:cursor-not-allowed disabled:opacity-60">
                {loading ? 'Ajout…' : 'Ajouter le lien'}
              </button>
            </form>
          </section>

          <section aria-labelledby="links-title" className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <h2 id="links-title" className="text-sm font-semibold text-white">Vos liens</h2>
              {links.length > 0 && <span className="text-xs text-slate-500">{activeCount} actif{activeCount > 1 ? 's' : ''} sur {links.length}</span>}
            </div>

            {links.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-white/10 p-8 text-center">
                <p className="text-sm text-slate-300">Votre page est encore vide.</p>
                <p className="mt-1 text-xs text-slate-500">Ajoutez votre premier lien ci-dessus pour commencer.</p>
              </div>
            ) : (
              <ul className="space-y-3">
                {links.map((link) => {
                  const draft = scheduleDrafts[link.id] ?? {
                    starts_at: toLocalDateTime(link.starts_at),
                    ends_at: toLocalDateTime(link.ends_at),
                  };
                  const hasChanges = draft.starts_at !== toLocalDateTime(link.starts_at) || draft.ends_at !== toLocalDateTime(link.ends_at);
                  return (
                    <li key={link.id} className={`${panelClassName} p-4 sm:p-5`}>
                      <div className="flex items-start justify-between gap-4">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-white">{link.title}</p>
                          <p className="mt-1 truncate font-mono text-[11px] text-slate-500">{link.url}</p>
                          <span className={`mt-3 inline-flex rounded-full px-2.5 py-1 text-[10px] font-semibold ${getLinkTone(link)}`}>{getLinkStatus(link)}</span>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <button
                            type="button"
                            aria-pressed={link.is_active}
                            onClick={() => void handleToggleActive(link)}
                            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${link.is_active ? 'bg-emerald-400/10 text-emerald-200 hover:bg-emerald-400/15' : 'bg-white/[0.05] text-slate-400 hover:bg-white/[0.09]'}`}
                          >
                            {link.is_active ? 'Visible' : 'Masqué'}
                          </button>
                          <button
                            type="button"
                            aria-label={`Supprimer le lien ${link.title}`}
                            onClick={() => void handleDeleteLink(link.id)}
                            className="rounded-lg p-2 text-slate-500 transition hover:bg-red-400/10 hover:text-red-300"
                          >
                            <TrashIcon />
                          </button>
                        </div>
                      </div>

                      <details className="mt-4 border-t border-white/[0.06] pt-4">
                        <summary className="cursor-pointer text-xs font-semibold text-blue-300 transition hover:text-white">Programmer la visibilité</summary>
                        <div className="mt-4 grid gap-3 sm:grid-cols-2">
                          <label className={labelClassName}>
                            Publier à partir de
                            <input type="datetime-local" value={draft.starts_at} onChange={(event) => setScheduleDrafts((current) => ({ ...current, [link.id]: { ...draft, starts_at: event.target.value } }))} className={inputClassName} />
                          </label>
                          <label className={labelClassName}>
                            Retirer à partir de
                            <input type="datetime-local" value={draft.ends_at} onChange={(event) => setScheduleDrafts((current) => ({ ...current, [link.id]: { ...draft, ends_at: event.target.value } }))} className={inputClassName} />
                          </label>
                        </div>
                        <button
                          type="button"
                          disabled={!hasChanges}
                          onClick={() => void handleSaveSchedule(link)}
                          className="mt-4 rounded-xl border border-white/10 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/[0.06] disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          Enregistrer la programmation
                        </button>
                      </details>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        <aside aria-label="Aperçu en direct" className="hidden lg:block">
          <div className="sticky top-9">
            <LivePreview profile={profile} page={page} links={links} />
          </div>
        </aside>
      </div>
    </div>
  );
};
