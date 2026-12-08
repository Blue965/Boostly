import React from 'react';

type DashboardHeaderProps = {
  eyebrow: string;
  title: string;
  description: string;
  actions?: React.ReactNode;
};

export const DashboardHeader: React.FC<DashboardHeaderProps> = ({ eyebrow, title, description, actions }) => (
  <header className="flex flex-col gap-5 border-b border-white/[0.07] pb-7 sm:flex-row sm:items-end sm:justify-between">
    <div className="min-w-0">
      <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-blue-300">{eyebrow}</p>
      <h1 className="mt-3 text-3xl font-semibold tracking-[-0.04em] text-white sm:text-4xl">{title}</h1>
      <p className="mt-2 max-w-xl text-sm leading-6 text-slate-400">{description}</p>
    </div>
    {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
  </header>
);
