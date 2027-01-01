// The look shared by the popup and the dashboard.
const BASE =
  'inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl text-sm font-medium transition duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pink-500 active:scale-[0.98] disabled:cursor-default disabled:opacity-40';

export const PRIMARY = `${BASE} bg-pink-600 text-white hover:bg-pink-500`;
export const SECONDARY = `${BASE} bg-pink-100 text-pink-950 ring-1 ring-pink-200 ring-inset hover:bg-pink-200 hover:ring-pink-300`;
export const DANGER = `${BASE} bg-pink-100 text-pink-900 ring-1 ring-pink-200 ring-inset hover:bg-rose-500/15 hover:text-rose-700 hover:ring-rose-400/30`;

export const CARD = 'rounded-2xl bg-white p-3 ring-1 ring-pink-200';
export const LABEL = 'text-[11px] font-semibold tracking-wider text-pink-700 uppercase';
