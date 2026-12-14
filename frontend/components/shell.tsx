"use client";

import Link from "next/link";

export function Shell({
  person,
  role,
  links,
  children,
}: {
  person: string;
  role: string;
  links: { href: string; label: string }[];
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-paper text-ink md:grid md:grid-cols-[220px_minmax(0,1fr)]">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-20 focus:bg-white focus:px-3 focus:py-2"
      >
        Skip to content
      </a>
      <aside className="flex flex-col bg-rail text-white md:min-h-screen">
        <div className="flex items-end justify-between gap-4 px-5 py-4 md:block md:px-6 md:py-8">
          <div>
            <p className="font-serif text-[1.7rem] leading-none">Udaan</p>
            <p className="mt-1 text-sm text-white/75">Learning Clubs</p>
          </div>
          <div className="text-right md:mt-10 md:text-left">
            <p className="text-[11px] uppercase tracking-[0.16em] text-white/60">Viewing as</p>
            <p className="mt-1 font-serif text-lg leading-tight">{person}</p>
            <p className="text-sm text-white/75">{role}</p>
          </div>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-4 md:block md:px-3">
          {links.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="block whitespace-nowrap border-l-2 border-transparent px-3 py-2 text-sm text-white/85 hover:border-white hover:text-white"
            >
              {link.label}
            </a>
          ))}
          <Link
            href="/"
            className="block whitespace-nowrap border-l-2 border-transparent px-3 py-2 text-sm text-white/85 hover:border-white hover:text-white"
          >
            Change role
          </Link>
        </nav>
      </aside>
      <div className="min-w-0">
        <main id="main" className="mx-auto max-w-6xl px-5 py-8 md:px-10 md:py-10">
          {children}
          <footer className="mt-16 border-t border-line pt-5 text-xs leading-relaxed text-muted">
            <p>Illustrative photographs, not of a Udaan centre. From Pexels.</p>
          </footer>
        </main>
      </div>
    </div>
  );
}
