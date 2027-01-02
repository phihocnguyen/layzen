import { Icon, Logo } from '../ui/Icon';
import { AdblockCard } from './AdblockCard';
import { ProtectionSection } from './ProtectionSection';
import { SECTIONS, type Section } from './sections';
import { SitesSection } from './SitesSection';
import { CARD } from '../ui/styles';
import { VocabularySection } from './VocabularySection';
import { WelcomeSection } from './WelcomeSection';
import { useHashSection } from './useHashSection';

function SectionContent({ section }: { section: Section }) {
  if (section.id === 'sites') return <SitesSection />;
  if (section.id === 'protection') {
    return (
      <>
        <AdblockCard />
        <ProtectionSection />
      </>
    );
  }
  if (section.id === 'vocabulary') return <VocabularySection />;
  if (section.id === 'welcome') return <WelcomeSection />;
  return <p className={`${CARD} mt-4 p-5 text-sm text-slate-300`}>{section.body}</p>;
}

export function Options({ version }: { version: string }) {
  const current = useHashSection();

  return (
    <div className="mx-auto flex min-h-screen max-w-5xl gap-10 p-10 text-slate-100">
      <aside className="w-52 shrink-0">
        <div className="flex items-center gap-3">
          <Logo className="size-11" />
          <div>
            <h1 className="text-xl font-semibold tracking-tight">Layzen</h1>
            <p className="text-xs text-slate-400">v{version}</p>
          </div>
        </div>
        <nav aria-label="Dashboard sections" className="mt-8 flex flex-col gap-1">
          {SECTIONS.map((section) => (
            <a
              key={section.id}
              href={`#${section.id}`}
              aria-current={section.id === current.id ? 'page' : undefined}
              className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-400 transition hover:bg-slate-800 hover:text-slate-100 aria-[current=page]:bg-blue-500/15 aria-[current=page]:text-blue-200 aria-[current=page]:ring-1 aria-[current=page]:ring-blue-400/40 aria-[current=page]:ring-inset"
            >
              <Icon name={section.id} />
              {section.title}
            </a>
          ))}
        </nav>
      </aside>
      <main className="flex-1">
        <h2 className="text-2xl font-semibold tracking-tight">{current.title}</h2>
        <SectionContent section={current} />
      </main>
    </div>
  );
}
