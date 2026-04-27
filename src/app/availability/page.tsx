"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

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
      <h1 className="text-2xl font-bold text-white mb-8">Deck Availability</h1>

      <div className="mb-6">
        <label className="block text-sm text-[var(--muted)] mb-1">Person</label>
        <select
          value={selectedPerson ?? ""}
          onChange={(e) => setSelectedPerson(parseInt(e.target.value))}
          className="px-4 py-2 bg-[var(--card-bg)] border border-[var(--border)] rounded-lg text-white focus:outline-none focus:border-[var(--accent)]"
        >
          <option value="" disabled>
            Select person...
          </option>
          {persons.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="text-[var(--muted)]">Calculating...</div>
      ) : results.length === 0 ? (
        <p className="text-[var(--muted)]">
          {selectedPerson
            ? "No decks found. Create decks first."
            : "Select a person to check availability."}
        </p>
      ) : (
        <div className="space-y-6">
          {completable.length > 0 && (
            <div>
              <h2 className="text-lg font-semibold text-[var(--success)] mb-3">
                Ready to Build ({completable.length})
              </h2>
              <div className="space-y-2">
                {completable.map((deck) => (
                  <div
                    key={deck.deck_id}
                    className="bg-[var(--card-bg)] border border-[var(--success)]/30 rounded-lg px-4 py-3 flex items-center gap-4"
                  >
                    <span className="text-[var(--success)] text-lg">✓</span>
                    <Link
                      href={`/decks/${deck.deck_id}`}
                      className="text-white font-medium flex-1 hover:text-[var(--accent)] transition-colors"
                    >
                      {deck.deck_name}
                    </Link>
                    <span className="text-[var(--success)] text-sm font-mono">
                      {deck.owned_cards}/{deck.total_cards}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {partial.length > 0 && (
            <div>
              <h2 className="text-lg font-semibold text-[var(--muted)] mb-3">
                In Progress ({partial.length})
              </h2>
              <div className="space-y-2">
                {partial.map((deck) => (
                  <div
                    key={deck.deck_id}
                    className="bg-[var(--card-bg)] border border-[var(--border)] rounded-lg overflow-hidden"
                  >
                    <button
                      onClick={() => toggleExpand(deck.deck_id)}
                      className="w-full px-4 py-3 flex items-center gap-4 hover:bg-[var(--border)]/30 transition-colors"
                    >
                      <Link
                        href={`/decks/${deck.deck_id}`}
                        onClick={(e) => e.stopPropagation()}
                        className="text-white font-medium flex-1 text-left hover:text-[var(--accent)] transition-colors"
                      >
                        {deck.deck_name}
                      </Link>
                      <div className="w-32 h-2 bg-[var(--border)] rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${deck.percentage}%`,
                            backgroundColor:
                              deck.percentage >= 75
                                ? "var(--warning)"
                                : deck.percentage >= 50
                                ? "var(--accent)"
                                : "var(--muted)",
                          }}
                        />
                      </div>
                      <span className="text-sm font-mono text-[var(--muted)] w-20 text-right">
                        {deck.owned_cards}/{deck.total_cards} ({deck.percentage}%)
                      </span>
                      <span className="text-[var(--muted)] text-sm">
                        {expanded.has(deck.deck_id) ? "▲" : "▼"}
                      </span>
                    </button>

                    {expanded.has(deck.deck_id) && deck.missing.length > 0 && (
                      <div className="px-4 pb-3 border-t border-[var(--border)]">
                        <p className="text-sm text-[var(--muted)] py-2">
                          Missing cards:
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {deck.missing.map((m) => (
                            <span
                              key={m.card_id}
                              className="text-xs px-2 py-1 bg-[var(--danger)]/10 text-[var(--danger)] border border-[var(--danger)]/20 rounded"
                            >
                              {m.card_name ?? m.card_id} (need {m.needed}, have{" "}
                              {m.owned})
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
