"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

function IconBattle() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
      <path d="M2 14L8 8M14 2L8 8M8 8L12 14M8 8L4 2" />
    </svg>
  );
}

function IconDecks() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="1" width="10" height="14" rx="1.5" />
      <path d="M5.5 5H10.5M5.5 8H8.5" />
    </svg>
  );
}

function IconCards() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <rect x="1" y="3" width="9" height="12" rx="1.5" />
      <path d="M6 3V1.5A1.5 1.5 0 017.5 0h0A1.5 1.5 0 019 1.5V3" />
      <rect x="6" y="1" width="9" height="12" rx="1.5" />
    </svg>
  );
}

function IconCollection() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="8" cy="5" r="3" />
      <path d="M2 14c0-3.3 2.7-6 6-6s6 2.7 6 6" />
    </svg>
  );
}

function IconPacks() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="2" width="12" height="12" rx="2" />
      <path d="M2 6h12M6 6v8M10 6v8" />
    </svg>
  );
}

function IconAvailability() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="8" cy="8" r="6.5" />
      <path d="M5.5 8l2 2 3.5-4" />
    </svg>
  );
}

const NAV_ITEMS = [
  { href: "/battle", label: "Battle", icon: IconBattle },
  { href: "/decks", label: "Decks", icon: IconDecks },
  { href: "/cards", label: "Cards", icon: IconCards },
  { href: "/collection", label: "Collection", icon: IconCollection },
  { href: "/packs", label: "Packs", icon: IconPacks },
  { href: "/availability", label: "Availability", icon: IconAvailability },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="fixed left-0 top-0 h-screen w-56 bg-[var(--sidebar)] backdrop-blur-xl border-r border-[var(--border)] flex flex-col">
      <div className="p-5 border-b border-[var(--border)]">
        <h1 className="text-sm font-semibold tracking-tight text-[var(--foreground)]">TCG Pocket</h1>
        <p className="text-[10px] text-[var(--muted)] mt-0.5 uppercase tracking-widest">Card Manager</p>
      </div>
      <nav className="flex-1 p-2 mt-1">
        {NAV_ITEMS.map((item) => {
          const isActive = pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-3 py-2 rounded-lg mb-0.5 text-[13px] transition-all duration-200 ${
                isActive
                  ? "bg-[var(--border)] text-[var(--foreground)] font-medium"
                  : "text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--border)]"
              }`}
            >
              <Icon />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
