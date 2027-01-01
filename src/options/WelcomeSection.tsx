import { CARD } from '../ui/styles';

const STEPS = [
  {
    title: 'Pin Layzen',
    body: 'Click the puzzle icon in Chrome’s toolbar, then the pin next to Layzen.',
  },
  {
    title: 'Change a page',
    body: 'Open a website, click the Layzen icon and choose Start editing. Click anything to hide, move or restyle it. Changes are saved for that site.',
  },
  {
    title: 'Watch in Cinema Mode',
    body: 'On a page with a video, choose Cinema Mode or press Alt+Shift+C. Press Escape to leave.',
  },
  {
    title: 'Stop pop-ups',
    body: 'Tick Block pop-ups and click traps for sites that open windows you did not ask for.',
  },
];

export function WelcomeSection() {
  return (
    <>
      <p className="mt-2 text-sm text-slate-300">
        Everything stays in your browser. Layzen has no account and no server.
      </p>
      <ol className="mt-4 flex flex-col gap-3">
        {STEPS.map((step, index) => (
          <li key={step.title} className={`${CARD} flex gap-4 p-4`}>
            <span
              aria-hidden="true"
              className="grid size-8 shrink-0 place-items-center rounded-full bg-indigo-600 text-sm font-semibold"
            >
              {index + 1}
            </span>
            <div>
              <h3 className="font-medium">{step.title}</h3>
              <p className="mt-1 text-sm text-slate-400">{step.body}</p>
            </div>
          </li>
        ))}
      </ol>
    </>
  );
}
