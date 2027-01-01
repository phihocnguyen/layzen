import type { InputHTMLAttributes } from 'react';

// An iOS switch: a checkbox drawn as a track with a knob that slides across it.
const TRACK =
  'relative h-6 w-10 shrink-0 cursor-pointer appearance-none rounded-full bg-slate-600 transition-colors duration-200 before:absolute before:top-0.5 before:left-0.5 before:size-5 before:rounded-full before:bg-white before:shadow-md before:transition-transform before:duration-200 checked:bg-[#34c759] checked:before:translate-x-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 disabled:cursor-default disabled:opacity-40';

type SwitchProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'role' | 'className'>;

export function Switch(props: SwitchProps) {
  return <input {...props} type="checkbox" role="switch" className={TRACK} />;
}

/** A setting's name with its switch at the end of the line. */
export const SWITCH_ROW = 'flex cursor-pointer items-center justify-between gap-3 text-sm text-slate-200';
