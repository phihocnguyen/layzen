import { SECTIONS } from './sections';
import { useHashSection } from './useHashSection';

export function Options({ version }: { version: string }) {
  const current = useHashSection();

  return (
    <div className="mx-auto flex min-h-screen max-w-4xl gap-8 p-8 text-slate-100">
      <aside className="w-48 shrink-0">
        <h1 className="text-xl font-semibold">Layzen</h1>
        <p className="text-xs text-slate-400">v{version}</p>
        <nav aria-label="Dashboard sections" className="mt-6 flex flex-col gap-1">
          {SECTIONS.map((section) => (
            <a
              key={section.id}
              href={`#${section.id}`}
              aria-current={section.id === current.id ? 'page' : undefined}
              className="rounded px-3 py-2 text-sm text-slate-300 hover:bg-slate-800 aria-[current=page]:bg-indigo-600 aria-[current=page]:text-white"
            >
              {section.title}
            </a>
          ))}
        </nav>
      </aside>
      <main className="flex-1">
        <h2 className="text-lg font-semibold">{current.title}</h2>
        <p className="mt-2 text-sm text-slate-300">{current.body}</p>
      </main>
    </div>
  );
}
