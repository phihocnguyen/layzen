// The look shared by the popup and the dashboard.
const BASE =
  'inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl text-sm font-medium transition duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400 active:scale-[0.98] disabled:cursor-default disabled:opacity-40';

export const PRIMARY = `${BASE} bg-linear-to-br from-indigo-500 to-violet-600 text-white shadow-lg shadow-indigo-950/60 hover:from-indigo-400 hover:to-violet-500`;
export const SECONDARY = `${BASE} bg-white/5 text-slate-100 ring-1 ring-white/10 ring-inset hover:bg-white/10 hover:ring-white/20`;
export const DANGER = `${BASE} bg-white/5 text-slate-300 ring-1 ring-white/10 ring-inset hover:bg-rose-500/15 hover:text-rose-300 hover:ring-rose-400/30`;

export const CARD = 'rounded-2xl bg-slate-900/80 p-3 ring-1 ring-white/10';
export const LABEL = 'text-[11px] font-semibold tracking-wider text-slate-400 uppercase';
