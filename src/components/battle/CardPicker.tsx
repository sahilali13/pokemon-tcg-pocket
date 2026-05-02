"use client";

import { useState, useEffect, useRef } from "react";
import { CardData } from "@/lib/battle/types";
import { TYPE_COLORS } from "@/lib/battle/type-matchups";

export function CardPicker({
  onSelect,
  onClose,
  cards,
  title,
  pokemonOnly,
}: {
  onSelect: (card: CardData) => void;
  onClose: () => void;
  cards?: CardData[];
  title?: string;
  pokemonOnly?: boolean;
}) {
  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState<CardData[]>([]);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    if (cards) {
      if (!query) {
        setSearchResults(cards);
      } else {
        setSearchResults(
          cards.filter((c) =>
            c.name.toLowerCase().includes(query.toLowerCase()),
          ),
        );
      }
      return;
    }

    if (query.length < 2) {
      setSearchResults([]);
      return;
    }

    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(async () => {
      setLoading(true);
      try {
        const typeParam = pokemonOnly ? "&type=pokemon" : "";
        const res = await fetch(
          `/api/cards/search?q=${encodeURIComponent(query)}${typeParam}`,
        );
        const data = await res.json();
        setSearchResults(data);
      } catch {
        setSearchResults([]);
      }
      setLoading(false);
    }, 200);
  }, [query, cards]);

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
      <div className="bg-[var(--sidebar)] border border-[var(--border)] rounded-xl w-[420px] max-h-[80vh] flex flex-col">
        <div className="p-4 border-b border-[var(--border)] flex items-center justify-between">
          <h3 className="text-sm font-semibold">
            {title ?? "Select Pokemon"}
          </h3>
          <button
            onClick={onClose}
            className="text-[var(--muted)] hover:text-[var(--foreground)] text-lg"
          >
            ×
          </button>
        </div>
        <div className="p-3">
          <input
            ref={inputRef}
            type="text"
            placeholder="Search by name..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full px-3 py-2 rounded-lg bg-[var(--background)] border border-[var(--border)] text-sm text-[var(--foreground)] placeholder-[var(--muted)] focus:outline-none focus:border-[var(--accent)]"
          />
        </div>
        <div className="flex-1 overflow-y-auto p-2 max-h-[400px]">
          {loading && (
            <div className="text-xs text-[var(--muted)] text-center py-4">
              searching...
            </div>
          )}
          {!loading && searchResults.length === 0 && query.length >= 2 && (
            <div className="text-xs text-[var(--muted)] text-center py-4">
              no results
            </div>
          )}
          {searchResults.map((card) => (
            <button
              key={card.id}
              onClick={() => onSelect(card)}
              className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-[var(--border)] transition-colors text-left"
            >
              {card.image_url ? (
                <img
                  src={card.image_url}
                  alt={card.name}
                  className="w-8 h-11 object-cover rounded"
                />
              ) : (
                <div className="w-8 h-11 bg-[var(--border)] rounded" />
              )}
              <div className="flex-1 min-w-0">
                <div className="text-sm truncate">{card.name}</div>
                <div className="flex items-center gap-2 text-[10px] text-[var(--muted)]">
                  <span className="flex items-center gap-1">
                    <span
                      className="w-2 h-2 rounded-full inline-block"
                      style={{
                        backgroundColor:
                          TYPE_COLORS[card.type] ?? TYPE_COLORS.Colorless,
                      }}
                    />
                    {card.type}
                  </span>
                  <span>{card.hp} HP</span>
                  <span>{card.stage}</span>
                </div>
              </div>
              <span className="text-[10px] text-[var(--muted)]">{card.id}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
