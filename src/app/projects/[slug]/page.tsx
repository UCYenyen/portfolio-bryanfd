import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react';
import { getProjects } from '@/lib/projects';

export const revalidate = 60;
export const dynamicParams = true;

export async function generateStaticParams() {
  return (await getProjects()).map((p) => ({ slug: p.href }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const projects = await getProjects();
  const project = projects.find((p) => p.href === slug);
  if (!project) return {};
  const summary = project.description.replace(/Checkout the website ->\s*\S+/i, '').split(/\n/)[0].trim();
  const description = summary.length > 160 ? summary.slice(0, 157).trimEnd() + '...' : summary;
  return {
    title: project.title,
    description,
    alternates: { canonical: `/projects/${project.href}` },
    openGraph: { title: project.title, description, images: [project.imageUrl] },
  };
}

// Only the "Checkout the website -> <url>" sentence drives the live-site button;
// other URLs in the copy (e.g. source code links) are left as text.
function extractUrl(text: string): string | null {
  const match = text.match(/Checkout the website ->\s*(https?:\/\/[^\s,)]+?)\.?(?:\s|$)/i);
  return match ? match[1] : null;
}

export default async function ProjectDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const projects = await getProjects();
  const project = projects.find((p) => p.href === slug);
  if (!project) notFound();

  const liveUrl = extractUrl(project.description);
  const cleanDescription = project.description
    .replace(/Checkout the website ->\s*https?:\/\/\S+/i, '')
    .trim();

  const paragraphs = cleanDescription
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
  const [leadParagraph, ...bodyParagraphs] = paragraphs;
  const galleryImages = (project.images ?? []).filter((src) => src !== project.imageUrl);

  const currentIndex = projects.findIndex((p) => p.href === slug);
  const next = projects[(currentIndex + 1) % projects.length];

  return (
    <main className="min-h-screen w-full flex flex-col items-center pt-28 md:pt-36 pb-24 px-6">
      <div className="w-full max-w-5xl flex flex-col gap-12 md:gap-16">
        {/* Top Navigation — Fitts's Law: generous 44px+ hit target */}
        <div>
          <Link
            href="/projects"
            className="inline-flex items-center gap-2 min-h-[44px] px-4 -ml-4 rounded-full text-white/60 hover:text-white hover:bg-white/[0.06] font-futura-medium text-base transition-colors"
          >
            <ArrowLeft size={18} />
            <span>All Projects</span>
          </Link>
        </div>

        {/* Hero Header — Apple HIG Clarity & Hierarchy + Hick's Law (single primary CTA) */}
        <header className="flex flex-col gap-6">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6">
            <h1 className="text-white font-futura-condensed font-extrabold text-5xl sm:text-6xl md:text-8xl leading-[0.95] tracking-tight">
              {project.title}
            </h1>
            {liveUrl && (
              <Link
                href={liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-3 bg-green text-background rounded-full font-futura-condensed font-bold text-lg tracking-wide hover:opacity-90 transition-opacity shrink-0 w-fit"
              >
                <span>VISIT LIVE SITE</span>
                <ArrowUpRight size={20} />
              </Link>
            )}
          </div>

          {leadParagraph && (
            <p className="text-white/80 font-futura-medium text-lg md:text-2xl leading-relaxed max-w-3xl">
              {leadParagraph}
            </p>
          )}
        </header>

        {/* Hero Visual — Apple HIG Deference: clean, uncluttered showcase */}
        <div className="relative w-full aspect-[16/10] rounded-2xl overflow-hidden bg-white/[0.04] border border-white/10 shadow-2xl">
          <Image
            src={project.imageUrl}
            alt={project.title}
            fill
            priority
            draggable={false}
            sizes="(max-width: 1024px) 100vw, 1024px"
            className="object-cover object-center"
          />
        </div>

        {/* Editorial Body — Optimal 65ch reading measure */}
        {bodyParagraphs.length > 0 && (
          <section className="flex flex-col gap-6 max-w-3xl">
            <h2 className="text-green font-futura-condensed font-bold text-sm uppercase tracking-[0.2em]">
              About This Project
            </h2>
            <div className="flex flex-col gap-5">
              {bodyParagraphs.map((paragraph, i) => (
                <p
                  key={i}
                  className="text-white/75 font-futura-medium text-lg md:text-xl leading-[1.75]"
                >
                  {paragraph}
                </p>
              ))}
            </div>
          </section>
        )}

        {/* Gallery — Responsive 2-column grid instead of an endless vertical stack */}
        {galleryImages.length > 0 && (
          <section className="flex flex-col gap-6">
            <h2 className="text-green font-futura-condensed font-bold text-sm uppercase tracking-[0.2em]">
              Gallery
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {galleryImages.map((src, index) => {
                const isLeadSpan = galleryImages.length % 2 === 1 && index === 0;
                return (
                  <div
                    key={src}
                    className={`relative overflow-hidden rounded-2xl bg-white/[0.04] border border-white/10 ${
                      isLeadSpan ? 'md:col-span-2 aspect-[16/9]' : 'aspect-[16/10]'
                    }`}
                  >
                    <Image
                      src={src}
                      alt={`${project.title} screenshot ${index + 1}`}
                      fill
                      draggable={false}
                      sizes={isLeadSpan ? '(max-width: 1024px) 100vw, 1024px' : '(max-width: 768px) 100vw, 512px'}
                      className="object-cover object-center transition-transform duration-500 hover:scale-[1.02]"
                    />
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Next Project Footer — Fitts's Law: large, effortless click target */}
        <footer className="border-t border-white/10 pt-12 flex flex-col gap-6">
          <Link
            href={`/projects/${next.href}`}
            className="group flex items-center justify-between gap-6 p-6 md:p-8 rounded-2xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 transition-colors"
          >
            <div className="flex flex-col gap-1">
              <span className="text-white/50 font-futura-medium text-xs uppercase tracking-[0.2em]">
                Next Project
              </span>
              <span className="text-white group-hover:text-green font-futura-condensed font-extrabold text-3xl md:text-5xl transition-colors">
                {next.title}
              </span>
            </div>
            <div className="flex items-center gap-4 shrink-0">
              <div className="relative hidden sm:block w-24 h-16 rounded-lg overflow-hidden border border-white/10">
                <Image
                  src={next.imageUrl}
                  alt={next.title}
                  fill
                  sizes="96px"
                  className="object-cover object-center"
                />
              </div>
              <span className="flex items-center justify-center w-12 h-12 rounded-full bg-white/[0.08] group-hover:bg-green group-hover:text-background text-white transition-colors">
                <ArrowRight size={20} />
              </span>
            </div>
          </Link>
        </footer>
      </div>
    </main>
  );
}
