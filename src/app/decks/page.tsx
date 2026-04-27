"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

interface DeckCard {
  card_id: string;
  quantity: number;
  card_name: string | null;
  card_image: string | null;
}

interface Deck {
  id: number;
  name: string;
  cards: DeckCard[];
  total_cards: number;
}

export default function DecksPage() {
  const [decks, setDecks] = useState<Deck[]>([]);
  const [newName, setNewName] = useState("");
  const [loading, setLoading] = useState(true);

  const fetchDecks = async () => {
    try {
      const res = await fetch("/api/decks");
      if (res.ok) setDecks(await res.json());
    } catch { /* ignore */ }
    setLoading(false);
  };

  useEffect(() => {
    fetchDecks();
  }, []);

  const [error, setError] = useState("");
  const [importUrl, setImportUrl] = useState("");
  const [importing, setImporting] = useState(false);
  const [importProgress, setImportProgress] = useState<{
    phase: string;
    totalDecks: number;
    currentDeck: number;
    currentDeckName: string;
    currentCard: string;
    currentCardIndex: number;
    totalCards: number;
    results: { name: string; status: string; card_count: number; reason?: string }[];
  } | null>(null);

  const createDeck = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!newName.trim()) return;

    if (decks.some((d) => d.name.toLowerCase() === newName.trim().toLowerCase())) {
      setError("A deck with this name already exists");
      return;
    }

    const res = await fetch("/api/decks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newName.trim() }),
    });

    if (!res.ok) {
      const data = await res.json();
      setError(data.error);
      return;
    }

    setNewName("");
    fetchDecks();
  };

  const deleteDeck = async (id: number) => {
    await fetch(`/api/decks/${id}`, { method: "DELETE" });
    fetchDecks();
  };

  const importDecks = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!importUrl.trim()) return;
    setError("");
    setImporting(true);
    setImportProgress({
      phase: "Connecting...",
      totalDecks: 0,
      currentDeck: 0,
      currentDeckName: "",
      currentCard: "",
      currentCardIndex: 0,
      totalCards: 0,
      results: [],
    });

    const res = await fetch("/api/decks/import", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: importUrl.trim() }),
    });

    if (!res.ok || !res.body) {
      setImporting(false);
      try {
        const data = await res.json();
        setError(data.error);
      } catch {
        setError("Import failed");
      }
      return;
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n\n");
      buffer = lines.pop() ?? "";

      for (const line of lines) {
        const match = line.match(/^data: (.+)$/m);
        if (!match) continue;

        const event = JSON.parse(match[1]);

        setImportProgress((prev) => {
          if (!prev) return prev;
          switch (event.type) {
            case "phase":
              return { ...prev, phase: event.message };
            case "found":
              return { ...prev, phase: "Importing decks...", totalDecks: event.total_decks };
            case "deck_start":
              return {
                ...prev,
                currentDeck: event.deck_index + 1,
                currentDeckName: event.deck_name,
                totalCards: event.cards_on_page,
                currentCardIndex: 0,
                currentCard: "",
              };
            case "card_scraped":
              return {
                ...prev,
                currentCardIndex: event.card_index + 1,
                currentCard: `${event.card_name} (${event.card_code})${event.from_cache ? " [cached]" : ""}`,
              };
            case "deck_done":
              return {
                ...prev,
                results: [
                  ...prev.results,
                  {
                    name: event.deck_name,
                    status: event.status,
                    card_count: event.card_count ?? 0,
                    reason: event.reason,
                  },
                ],
              };
            case "error":
              return { ...prev, phase: `Error: ${event.message}` };
            case "complete":
              return { ...prev, phase: "Done" };
            default:
              return prev;
          }
        });
      }
    }

    setImporting(false);
    setImportUrl("");
    fetchDecks();
  };

  if (loading) return <div className="text-[var(--muted)]">Loading...</div>;

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-bold text-white">Decks</h1>
      </div>

      <form onSubmit={createDeck} className="flex gap-3 mb-8">
        <input
          type="text"
          value={newName}
          onChange={(e) => { setNewName(e.target.value); setError(""); }}
          placeholder="New deck name..."
          className="flex-1 px-4 py-2 bg-[var(--card-bg)] border border-[var(--border)] rounded-lg text-white placeholder:text-[var(--muted)] focus:outline-none focus:border-[var(--accent)]"
        />
        <button
          type="submit"
          className="px-6 py-2 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white rounded-lg transition-colors"
        >
          Create Deck
        </button>
      </form>

      <form onSubmit={importDecks} className="flex gap-3 mb-8">
        <input
          type="url"
          value={importUrl}
          onChange={(e) => { setImportUrl(e.target.value); setError(""); setImportProgress(null); }}
          placeholder="Import decks from game8.co URL..."
          className="flex-1 px-4 py-2 bg-[var(--card-bg)] border border-[var(--border)] rounded-lg text-white placeholder:text-[var(--muted)] focus:outline-none focus:border-[var(--accent)]"
        />
        <button
          type="submit"
          disabled={importing}
          className="px-6 py-2 bg-[var(--warning)] hover:brightness-110 disabled:opacity-50 text-black font-medium rounded-lg transition-all"
        >
          {importing ? "Importing..." : "Import"}
        </button>
      </form>

      {importProgress && (
        <div className="mb-6 bg-[var(--card-bg)] border border-[var(--border)] rounded-xl p-4 space-y-3">
          {importing && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-white font-medium">{importProgress.phase}</span>
                {importProgress.totalDecks > 0 && (
                  <span className="text-[var(--muted)]">
                    Deck {importProgress.currentDeck}/{importProgress.totalDecks}
                  </span>
                )}
              </div>
              {importProgress.currentDeckName && (
                <div className="space-y-1">
                  <p className="text-sm text-[var(--accent)]">{importProgress.currentDeckName}</p>
                  {importProgress.totalCards > 0 && (
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-1.5 bg-[var(--border)] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[var(--accent)] rounded-full transition-all"
                          style={{ width: `${(importProgress.currentCardIndex / importProgress.totalCards) * 100}%` }}
                        />
                      </div>
                      <span className="text-xs text-[var(--muted)]">
                        {importProgress.currentCardIndex}/{importProgress.totalCards}
                      </span>
                    </div>
                  )}
                  {importProgress.currentCard && (
                    <p className="text-xs text-[var(--muted)]">{importProgress.currentCard}</p>
                  )}
                </div>
              )}
            </div>
          )}
          {importProgress.results.length > 0 && (
            <div className="space-y-1 border-t border-[var(--border)] pt-3">
              {importProgress.results.map((r, i) => (
                <div key={i} className="flex items-center gap-2 text-sm">
                  <span className={r.status === "imported" ? "text-[var(--success)]" : "text-[var(--muted)]"}>
                    {r.status === "imported" ? "✓" : "–"}
                  </span>
                  <span className="text-white">{r.name}</span>
                  <span className="text-[var(--muted)] text-xs">
                    {r.status === "imported"
                      ? `${r.card_count} cards`
                      : r.reason ?? r.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {error && (
        <p className="text-[var(--danger)] text-sm mb-4">{error}</p>
      )}

      {decks.length === 0 ? (
        <p className="text-[var(--muted)]">No decks yet. Create one above.</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {decks.map((deck) => (
            <div
              key={deck.id}
              className="bg-[var(--card-bg)] border border-[var(--border)] rounded-xl p-5 hover:border-[var(--accent)] transition-colors"
            >
              <div className="flex items-start justify-between mb-3">
                <Link
                  href={`/decks/${deck.id}`}
                  className="text-lg font-semibold text-white hover:text-[var(--accent)] transition-colors"
                >
                  {deck.name}
                </Link>
                <button
                  onClick={() => deleteDeck(deck.id)}
                  className="text-[var(--muted)] hover:text-[var(--danger)] text-sm transition-colors"
                >
                  Delete
                </button>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex-1 h-2 bg-[var(--border)] rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${(deck.total_cards / 20) * 100}%`,
                      backgroundColor:
                        deck.total_cards === 20
                          ? "var(--success)"
                          : deck.total_cards > 0
                          ? "var(--warning)"
                          : "var(--border)",
                    }}
                  />
                </div>
                <span
                  className={`text-sm font-mono ${
                    deck.total_cards === 20
                      ? "text-[var(--success)]"
                      : "text-[var(--muted)]"
                  }`}
                >
                  {deck.total_cards}/20
                </span>
              </div>
              {deck.cards.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1">
                  {deck.cards.slice(0, 5).map((c) => (
                    <span
                      key={c.card_id}
                      className="text-xs px-2 py-0.5 bg-[var(--border)] rounded text-[var(--muted)]"
                    >
                      {c.card_name ?? c.card_id} x{c.quantity}
                    </span>
                  ))}
                  {deck.cards.length > 5 && (
                    <span className="text-xs px-2 py-0.5 text-[var(--muted)]">
                      +{deck.cards.length - 5} more
                    </span>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
