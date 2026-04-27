"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_ITEMS = [
  { href: "/decks", label: "Decks", icon: "🃏" },
  { href: "/cards", label: "Cards", icon: "📇" },
  { href: "/collection", label: "Collection", icon: "👤" },
  { href: "/packs", label: "Packs", icon: "📦" },
  { href: "/availability", label: "Availability", icon: "✅" },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="fixed left-0 top-0 h-screen w-56 bg-[var(--sidebar)] border-r border-[var(--border)] flex flex-col">
      <div className="p-5 border-b border-[var(--border)]">
        <h1 className="text-lg font-bold text-white">TCG Pocket</h1>
        <p className="text-xs text-[var(--muted)] mt-1">Card Manager</p>
      </div>
      <nav className="flex-1 p-3">
        {NAV_ITEMS.map((item) => {
          const isActive = pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg mb-1 text-sm transition-colors ${
                isActive
                  ? "bg-[var(--accent)] text-white"
                  : "text-[var(--muted)] hover:text-white hover:bg-[var(--border)]"
              }`}
            >
              <span>{item.icon}</span>
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}