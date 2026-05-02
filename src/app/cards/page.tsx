"use client";

import { useEffect, useState } from "react";
import { CardDetailPanel } from "@/components/CardDetailPanel";
import { CardInput } from "@/components/CardInput";
import { RARITY_ORDER } from "@/lib/rarity";
import { getTypeColor } from "@/lib/type-colors";

interface Card {
  id: string;
  name: string | null;
  type: string | null;
  hp: number | null;
  rarity: string | null;
  stage: string | null;
  image_url: string | null;
  game8_url: string | null;
  created_at: string | null;
}

type SortBy = "recent" | "code" | "rarity" | "type" | "name";

export default function CardsPage() {
  const [cards, setCards] = useState<Card[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCard, setSelectedCard] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<SortBy>("recent");
  const [search, setSearch] = useState("");

  const fetchCards = async () => {
    const res = await fetch("/api/cards");
    setCards(await res.json());
    setLoading(false);
  };

  useEffect(() => {
    fetchCards();
  }, []);

  const filtered = cards.filter((c) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      c.id.toLowerCase().includes(q) ||
      (c.name?.toLowerCase().includes(q)) ||
      (c.type?.toLowerCase().includes(q))
    );
  });

  const sorted = [...filtered].sort((a, b) => {
    switch (sortBy) {
      case "recent":
        return (b.created_at ?? "").localeCompare(a.created_at ?? "");
      case "code":
        return a.id.localeCompare(b.id);
      case "rarity": {
        const ra = RARITY_ORDER[a.rarity ?? ""] ?? 99;
        const rb = RARITY_ORDER[b.rarity ?? ""] ?? 99;
        return ra - rb || a.id.localeCompare(b.id);
      }
      case "type":
        return (a.type ?? "zzz").localeCompare(b.type ?? "zzz") || a.id.localeCompare(b.id);
      case "name":
        return (a.name ?? "zzz").localeCompare(b.name ?? "zzz");
      default:
        return 0;
    }
  });

  const sortOptions: { value: SortBy; label: string }[] = [
    { value: "recent", label: "Recent" },
    { value: "code", label: "Code" },
    { value: "rarity", label: "Rarity" },
    { value: "type", label: "Type" },
    { value: "name", label: "Name" },
  ];

  if (loading) return <div className="text-[var(--muted)]">Loading...</div>;

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)]">
      <h1 className="text-xl font-semibold tracking-tight text-[var(--foreground)] mb-4">
        Cards
        <span className="text-sm font-normal text-[var(--muted)] ml-2">{cards.length} total</span>
      </h1>

      <div className="mb-4">
        <CardInput onCardResolved={() => fetchCards()} />
      </div>

      <div className="flex items-center gap-3 mb-3">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter by name, code, or type..."
          className="flex-1 px-3 py-2 bg-[var(--card-bg)] backdrop-blur-sm border border-[var(--border)] rounded-lg text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:outline-none focus:border-[var(--accent)]"
        />
        <div className="flex rounded-lg border border-[var(--border)] overflow-hidden">
          {sortOptions.map((opt) => (
            <button
              key={opt.value}
              onClick={() => setSortBy(opt.value)}
              className={`text-xs px-3 py-2 transition-colors ${
                sortBy === opt.value
                  ? "bg-[var(--accent)] text-white"
                  : "bg-[var(--card-bg)] text-[var(--muted)] hover:text-[var(--foreground)]"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {sorted.length === 0 ? (
        <p className="text-[var(--muted)] text-sm">
          {search ? "No cards match your filter." : "No cards in database. Add cards by expansion code above."}
        </p>
      ) : (
        <div className="flex-1 bg-[var(--card-bg)] backdrop-blur-sm border border-[var(--border)] rounded-xl overflow-hidden flex flex-col min-h-0">
          <div className="grid grid-cols-[56px_80px_1fr_100px_50px_90px_70px] gap-0 px-4 py-2.5 border-b border-[var(--border)] text-[11px] text-[var(--muted)] uppercase tracking-widest font-medium shrink-0">
            <span></span>
            <span>Code</span>
            <span>Name</span>
            <span>Type</span>
            <span>HP</span>
            <span>Rarity</span>
            <span>Stage</span>
          </div>
          <div className="flex-1 overflow-y-auto">
            {sorted.map((card) => {
              const tc = getTypeColor(card.type);
              return (
                <div
                  key={card.id}
                  className="grid grid-cols-[56px_80px_1fr_100px_50px_90px_70px] gap-0 px-4 py-2 items-center border-b border-[var(--border)] last:border-0 hover:bg-[var(--border)]/40 cursor-pointer transition-colors"
                  onClick={() => setSelectedCard(card.id)}
                >
                  <div>
                    {card.image_url ? (
                      <img src={card.image_url} alt="" className="w-10 h-14 rounded object-cover" />
                    ) : (
                      <div className="w-10 h-14 bg-[var(--border)] rounded flex items-center justify-center text-[9px] text-[var(--muted)]">?</div>
                    )}
                  </div>
                  <span className="font-mono text-xs text-[var(--muted)]">{card.id}</span>
                  <span className="text-sm text-[var(--foreground)] font-medium truncate pr-2">{card.name ?? "-"}</span>
                  <span className="flex items-center gap-1.5 text-xs text-[var(--muted)]">
                    <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: tc.bg }} />
                    {card.type ?? "-"}
                  </span>
                  <span className="text-xs text-[var(--muted)] font-mono">{card.hp ?? "-"}</span>
                  <span className="text-xs text-[var(--muted)]">{card.rarity ?? "-"}</span>
                  <span className="text-xs text-[var(--muted)]">{card.stage ?? "-"}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <CardDetailPanel cardId={selectedCard} onClose={() => setSelectedCard(null)} />
    </div>
  );
}
