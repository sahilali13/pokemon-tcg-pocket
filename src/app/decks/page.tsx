"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getTypeColor } from "@/lib/type-colors";

interface DeckCard {
  card_id: string;
  quantity: number;
  card_name: string | null;
  card_image: string | null;
  card_type: string | null;
}

interface Deck {
  id: number;
  name: string;
  cards: DeckCard[];
  total_cards: number;
  primary_type: string | null;
  secondary_type: string | null;
}

export default function DecksPage() {
  const [decks, setDecks] = useState<Deck[]>([]);
  const [newName, setNewName] = useState("");
  const [loading, setLoading] = useState(true);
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

  const fetchDecks = async () => {
    try {
      const res = await fetch("/api/decks");
      if (res.ok) setDecks(await res.json());
    } catch { /* ignore */ }
    setLoading(false);
  };

  useEffect(() => { fetchDecks(); }, []);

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
    setImportProgress({ phase: "Connecting...", totalDecks: 0, currentDeck: 0, currentDeckName: "", currentCard: "", currentCardIndex: 0, totalCards: 0, results: [] });

    const res = await fetch("/api/decks/import", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: importUrl.trim() }),
    });

    if (!res.ok || !res.body) {
      setImporting(false);
      try { const data = await res.json(); setError(data.error); } catch { setError("Import failed"); }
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
            case "phase": return { ...prev, phase: event.message };
            case "found": return { ...prev, phase: "Importing decks...", totalDecks: event.total_decks };
            case "deck_start": return { ...prev, currentDeck: event.deck_index + 1, currentDeckName: event.deck_name, totalCards: event.cards_on_page, currentCardIndex: 0, currentCard: "" };
            case "card_scraped": return { ...prev, currentCardIndex: event.card_index + 1, currentCard: `${event.card_name} (${event.card_code})${event.from_cache ? " [cached]" : ""}` };
            case "deck_done": return { ...prev, results: [...prev.results, { name: event.deck_name, status: event.status, card_count: event.card_count ?? 0, reason: event.reason }] };
            case "error": return { ...prev, phase: `Error: ${event.message}` };
            case "complete": return { ...prev, phase: "Done" };
            default: return prev;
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
      <h1 className="text-xl font-semibold tracking-tight text-[var(--foreground)] mb-6">Decks</h1>

      <div className="bg-[var(--card-bg)] backdrop-blur-sm border border-[var(--border)] rounded-xl p-4 mb-6 space-y-3">
        <form onSubmit={createDeck} className="flex gap-2 items-center">
          <input
            type="text"
            value={newName}
            onChange={(e) => { setNewName(e.target.value); setError(""); }}
            placeholder="New deck name..."
            className="flex-1 px-3 py-2 bg-[var(--background)]/50 border border-[var(--border)] rounded-lg text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:outline-none focus:border-[var(--accent)]"
          />
          <button type="submit" className="px-4 py-2 bg-[var(--accent)] text-white text-sm rounded-lg hover:opacity-90 transition-opacity active:scale-[0.98]">
            Create
          </button>
        </form>
        <form onSubmit={importDecks} className="flex gap-2 items-center">
          <input
            type="url"
            value={importUrl}
            onChange={(e) => { setImportUrl(e.target.value); setError(""); setImportProgress(null); }}
            placeholder="Import decks from game8.co URL..."
            className="flex-1 px-3 py-2 bg-[var(--background)]/50 border border-[var(--border)] rounded-lg text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:outline-none focus:border-[var(--accent)]"
          />
          <button type="submit" disabled={importing} className="px-4 py-2 bg-[var(--foreground)] text-[var(--background)] text-sm rounded-lg hover:opacity-90 disabled:opacity-40 transition-opacity active:scale-[0.98]">
            {importing ? "Importing..." : "Import"}
          </button>
        </form>
        {error && <p className="text-red-600 text-sm">{error}</p>}
      </div>

      {importProgress && (
        <div className="bg-[var(--card-bg)] backdrop-blur-sm border border-[var(--border)] rounded-xl p-4 mb-6 space-y-2">
          {importing && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-[var(--foreground)] font-medium">{importProgress.phase}</span>
                {importProgress.totalDecks > 0 && (
                  <span className="text-[var(--muted)] text-xs font-mono">{importProgress.currentDeck}/{importProgress.totalDecks}</span>
                )}
              </div>
              {importProgress.currentDeckName && (
                <div className="space-y-1.5">
                  <p className="text-sm text-[var(--accent)]">{importProgress.currentDeckName}</p>
                  {importProgress.totalCards > 0 && (
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-1.5 bg-[var(--border)] rounded-full overflow-hidden">
                        <div className="h-full bg-[var(--accent)] rounded-full transition-all" style={{ width: `${(importProgress.currentCardIndex / importProgress.totalCards) * 100}%` }} />
                      </div>
                      <span className="text-xs text-[var(--muted)] font-mono">{importProgress.currentCardIndex}/{importProgress.totalCards}</span>
                    </div>
                  )}
                  {importProgress.currentCard && <p className="text-xs text-[var(--muted)]">{importProgress.currentCard}</p>}
                </div>
              )}
            </div>
          )}
          {importProgress.results.length > 0 && (
            <div className="space-y-1 border-t border-[var(--border)] pt-3 max-h-48 overflow-y-auto">
              {importProgress.results.map((r, i) => (
                <div key={i} className="flex items-center gap-2 text-sm">
                  <span className={r.status === "imported" ? "text-green-600" : "text-[var(--muted)]"}>
                    {r.status === "imported" ? "+" : "-"}
                  </span>
                  <span className="text-[var(--foreground)]">{r.name}</span>
                  <span className="text-[var(--muted)] text-xs">
                    {r.status === "imported" ? `${r.card_count} cards` : r.reason ?? r.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {decks.length === 0 ? (
        <p className="text-[var(--muted)] text-sm">No decks yet. Create one above.</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {decks.map((deck) => {
            const tc = getTypeColor(deck.primary_type);
            const pct = (deck.total_cards / 20) * 100;
            const isDone = pct === 100;
            return (
              <Link
                key={deck.id}
                href={`/decks/${deck.id}`}
                className="bg-[var(--card-bg)] backdrop-blur-sm border border-[var(--border)] rounded-xl p-4 hover:border-[var(--accent)]/40 transition-all duration-200 group block"
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: tc.bg }} />
                    <span className="text-sm font-semibold text-[var(--foreground)] truncate">
                      {deck.name}
                    </span>
                  </div>
                  <button
                    onClick={(e) => { e.preventDefault(); e.stopPropagation(); deleteDeck(deck.id); }}
                    className="text-[var(--muted)] hover:text-red-500 text-xs transition-colors opacity-0 group-hover:opacity-100"
                  >
                    remove
                  </button>
                </div>

                <div className="flex items-center gap-2 mb-3">
                  {deck.primary_type && (
                    <span className="text-[10px] uppercase tracking-wider font-semibold px-2 py-0.5 rounded-full border" style={{ color: tc.bg, borderColor: `${tc.bg}30`, backgroundColor: `${tc.bg}10` }}>
                      {deck.primary_type}
                    </span>
                  )}
                  {deck.secondary_type && (
                    <span className="text-[10px] uppercase tracking-wider font-semibold px-2 py-0.5 rounded-full border" style={{ color: getTypeColor(deck.secondary_type).bg, borderColor: `${getTypeColor(deck.secondary_type).bg}30`, backgroundColor: `${getTypeColor(deck.secondary_type).bg}10` }}>
                      {deck.secondary_type}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  <div className="flex-1 h-2 bg-[var(--border)] rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${pct}%`, backgroundColor: isDone ? "#16a34a" : tc.bg }}
                    />
                  </div>
                  <span className={`text-xs font-mono ${isDone ? "text-green-600 font-semibold" : "text-[var(--muted)]"}`}>
                    {deck.total_cards}/20
                  </span>
                </div>

                {deck.cards.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1">
                    {deck.cards.slice(0, 4).map((c) => (
                      <span key={c.card_id} className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--border)] text-[var(--muted)]">
                        {c.card_name ?? c.card_id}
                      </span>
                    ))}
                    {deck.cards.length > 4 && (
                      <span className="text-[10px] px-1.5 py-0.5 text-[var(--muted)]">+{deck.cards.length - 4}</span>
                    )}
                  </div>
                )}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
