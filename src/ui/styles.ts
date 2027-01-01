// The look shared by the popup and the dashboard.
const BASE =
  'inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl text-sm font-medium transition duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 active:scale-[0.98] disabled:cursor-default disabled:opacity-40';

export const PRIMARY = `${BASE} bg-blue-600 text-white hover:bg-blue-500`;
export const SECONDARY = `${BASE} bg-slate-800 text-slate-100 ring-1 ring-slate-700 ring-inset hover:bg-slate-700 hover:ring-slate-600`;
export const DANGER = `${BASE} bg-slate-800 text-slate-300 ring-1 ring-slate-700 ring-inset hover:bg-rose-500/15 hover:text-rose-300 hover:ring-rose-400/30`;

export const CARD = 'rounded-2xl bg-slate-900 p-3 ring-1 ring-slate-700';
export const LABEL = 'text-[11px] font-semibold tracking-wider text-slate-400 uppercase';
