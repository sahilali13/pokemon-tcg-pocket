"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getTypeColor } from "@/lib/type-colors";

interface Person {
  id: number;
  name: string;
}

interface MissingCard {
  card_id: string;
  card_name: string | null;
  needed: number;
  owned: number;
}

interface DeckAvailability {
  deck_id: number;
  deck_name: string;
  total_cards: number;
  owned_cards: number;
  percentage: number;
  primary_type: string | null;
  missing: MissingCard[];
}

export default function AvailabilityPage() {
  const [persons, setPersons] = useState<Person[]>([]);
  const [selectedPerson, setSelectedPerson] = useState<number | null>(null);
  const [results, setResults] = useState<DeckAvailability[]>([]);
  const [loading, setLoading] = useState(false);
  const [expanded, setExpanded] = useState<Set<number>>(new Set());

  useEffect(() => {
    fetch("/api/persons")
      .then((r) => r.json())
      .then((data) => {
        setPersons(data);
        if (data.length > 0) setSelectedPerson(data[0].id);
      });
  }, []);

  useEffect(() => {
    if (!selectedPerson) return;
    setLoading(true);
    fetch(`/api/availability?personId=${selectedPerson}`)
      .then((r) => r.json())
      .then((data) => {
        setResults(data);
        setLoading(false);
      });
  }, [selectedPerson]);

  const toggleExpand = (deckId: number) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(deckId)) next.delete(deckId);
      else next.add(deckId);
      return next;
    });
  };

  const completable = results.filter((r) => r.percentage === 100);
  const partial = results.filter((r) => r.percentage > 0 && r.percentage < 100);

  return (
    <div>
      <h1 className="text-xl font-semibold tracking-tight text-[var(--foreground)] mb-6">
        Deck Availability
      </h1>

      <div className="mb-6">
        <label className="block text-[11px] text-[var(--muted)] uppercase tracking-widest mb-1.5">
          Person
        </label>
        <select
          value={selectedPerson ?? ""}
          onChange={(e) => setSelectedPerson(parseInt(e.target.value))}
          className="px-4 py-2 bg-[var(--card-bg)] backdrop-blur-sm border border-[var(--border)] rounded-lg text-sm text-[var(--foreground)] focus:outline-none focus:border-[var(--accent)]"
        >
          <option value="" disabled>Select person...</option>
          {persons.map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="text-[var(--muted)] text-sm">Calculating...</div>
      ) : results.length === 0 ? (
        <p className="text-[var(--muted)] text-sm">
          {selectedPerson ? "No decks found." : "Select a person to check availability."}
        </p>
      ) : (
        <div className="space-y-6">
          {completable.length > 0 && (
            <div>
              <h2 className="text-[11px] uppercase tracking-widest text-green-600 mb-3 font-semibold">
                Ready to Build ({completable.length})
              </h2>
              <div className="bg-[var(--card-bg)] backdrop-blur-sm border border-[var(--border)] rounded-xl overflow-hidden">
                {completable.map((deck, i) => {
                  const tc = getTypeColor(deck.primary_type);
                  return (
                    <div
                      key={deck.deck_id}
                      className={`flex items-center gap-3 px-4 py-3 ${i > 0 ? "border-t border-[var(--border)]" : ""}`}
                    >
                      <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: tc.bg }} />
                      <Link
                        href={`/decks/${deck.deck_id}`}
                        className="text-sm text-[var(--foreground)] font-medium flex-1 hover:text-[var(--accent)] transition-colors"
                      >
                        {deck.deck_name}
                      </Link>
                      {deck.primary_type && (
                        <span className="text-[10px] uppercase tracking-wider font-semibold px-2 py-0.5 rounded-full border" style={{ color: tc.bg, borderColor: `${tc.bg}30`, backgroundColor: `${tc.bg}10` }}>
                          {deck.primary_type}
                        </span>
                      )}
                      <span className="text-green-600 text-xs font-mono font-semibold">
                        {deck.owned_cards}/{deck.total_cards}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {partial.length > 0 && (
            <div>
              <h2 className="text-[11px] uppercase tracking-widest text-[var(--muted)] mb-3 font-semibold">
                In Progress ({partial.length})
              </h2>
              <div className="bg-[var(--card-bg)] backdrop-blur-sm border border-[var(--border)] rounded-xl overflow-hidden">
                {partial.map((deck, i) => {
                  const tc = getTypeColor(deck.primary_type);
                  const isExpanded = expanded.has(deck.deck_id);
                  return (
                    <div key={deck.deck_id} className={i > 0 ? "border-t border-[var(--border)]" : ""}>
                      <button
                        onClick={() => toggleExpand(deck.deck_id)}
                        className="w-full px-4 py-3 flex items-center gap-3 hover:bg-[var(--border)]/40 transition-colors"
                      >
                        <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: tc.bg }} />
                        <Link
                          href={`/decks/${deck.deck_id}`}
                          onClick={(e) => e.stopPropagation()}
                          className="text-sm text-[var(--foreground)] font-medium flex-1 text-left hover:text-[var(--accent)] transition-colors"
                        >
                          {deck.deck_name}
                        </Link>
                        {deck.primary_type && (
                          <span className="text-[10px] uppercase tracking-wider font-semibold px-2 py-0.5 rounded-full border" style={{ color: tc.bg, borderColor: `${tc.bg}30`, backgroundColor: `${tc.bg}10` }}>
                            {deck.primary_type}
                          </span>
                        )}
                        <div className="w-28 h-2 bg-[var(--border)] rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{ width: `${deck.percentage}%`, backgroundColor: tc.bg }}
                          />
                        </div>
                        <span className="text-xs font-mono text-[var(--foreground)] w-16 text-right">
                          {deck.owned_cards}/{deck.total_cards}
                        </span>
                        <span className="text-xs font-mono text-[var(--muted)] w-10 text-right">
                          {deck.percentage}%
                        </span>
                        <svg
                          width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5"
                          className={`text-[var(--muted)] transition-transform duration-200 ${isExpanded ? "rotate-180" : ""}`}
                        >
                          <path d="M3.5 5.25L7 8.75L10.5 5.25" />
                        </svg>
                      </button>

                      {isExpanded && deck.missing.length > 0 && (
                        <div className="px-4 pb-3 border-t border-[var(--border)]">
                          <p className="text-xs text-[var(--muted)] py-2">
                            Missing {deck.missing.length} card{deck.missing.length !== 1 ? "s" : ""}
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {deck.missing.map((m) => (
                              <span
                                key={m.card_id}
                                className="text-[10px] px-2 py-1 rounded-md bg-red-50 text-red-700 border border-red-200"
                              >
                                {m.card_name ?? m.card_id}
                                {m.needed > 1 && <span className="text-red-400 ml-1">x{m.needed - m.owned}</span>}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
