"use client";

import { useEffect, useState } from "react";
import { CardDetailPanel } from "@/components/CardDetailPanel";

interface Person {
  id: number;
  name: string;
}

interface MissingCard {
  card_id: string;
  card_name: string | null;
  card_image: string | null;
  is_exclusive: boolean;
}

interface PackCompletion {
  pack_id: number;
  pack_name: string;
  expansion: string;
  total: number;
  owned: number;
  percentage: number;
  missing: MissingCard[];
}

export default function PacksPage() {
  const [persons, setPersons] = useState<Person[]>([]);
  const [selectedPerson, setSelectedPerson] = useState<number | null>(null);
  const [packs, setPacks] = useState<PackCompletion[]>([]);
  const [recommendedId, setRecommendedId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [importUrl, setImportUrl] = useState("");
  const [importing, setImporting] = useState(false);
  const [expanded, setExpanded] = useState<Set<number>>(new Set());
  const [selectedCard, setSelectedCard] = useState<string | null>(null);
  const [newPackName, setNewPackName] = useState("");
  const [newPackExpansion, setNewPackExpansion] = useState("");
  const [createError, setCreateError] = useState("");
  const [importProgress, setImportProgress] = useState<{
    phase: string;
    packName: string;
    current: number;
    total: number;
    currentCard: string;
  } | null>(null);

  useEffect(() => {
    fetch("/api/persons")
      .then((r) => r.json())
      .then((data) => {
        setPersons(data);
        if (data.length > 0) setSelectedPerson(data[0].id);
      });
  }, []);

  const fetchCompletion = async (personId: number) => {
    setLoading(true);
    const res = await fetch(`/api/packs/completion?personId=${personId}`);
    const data = await res.json();
    setPacks(data.packs);
    setRecommendedId(data.recommended_pack_id);
    setLoading(false);
  };

  useEffect(() => {
    if (selectedPerson) fetchCompletion(selectedPerson);
  }, [selectedPerson]);

  const toggleExpand = (packId: number) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(packId)) next.delete(packId);
      else next.add(packId);
      return next;
    });
  };

  const importPack = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!importUrl.trim()) return;
    setImporting(true);
    setImportProgress({ phase: "Connecting...", packName: "", current: 0, total: 0, currentCard: "" });

    const res = await fetch("/api/packs/import", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: importUrl.trim() }),
    });

    if (!res.ok || !res.body) {
      setImporting(false);
      setImportProgress(null);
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
              return { ...prev, phase: "Importing cards...", packName: event.pack_name, total: event.total_cards };
            case "progress":
              return { ...prev, current: event.index, currentCard: `${event.card_name} (${event.card_code})` };
            case "error":
              return { ...prev, phase: `Error: ${event.message}` };
            case "complete":
              return { ...prev, phase: "Done", current: prev.total };
            default:
              return prev;
          }
        });
      }
    }

    setImporting(false);
    setImportUrl("");
    if (selectedPerson) fetchCompletion(selectedPerson);
    setTimeout(() => setImportProgress(null), 3000);
  };

  const createPack = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError("");
    if (!newPackName.trim() || !newPackExpansion.trim()) return;

    const res = await fetch("/api/packs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newPackName.trim(), expansion: newPackExpansion.trim() }),
    });

    if (!res.ok) {
      const data = await res.json();
      setCreateError(data.error);
      return;
    }

    const data = await res.json();
    setCreateError("");
    setNewPackName("");
    setNewPackExpansion("");
    if (selectedPerson) fetchCompletion(selectedPerson);
    alert(`Pack created with ${data.cards_added} cards from DB`);
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-white mb-8">Pack Completion</h1>

      <div className="flex gap-4 items-end mb-6">
        <div>
          <label className="block text-sm text-[var(--muted)] mb-1">Person</label>
          <select
            value={selectedPerson ?? ""}
            onChange={(e) => setSelectedPerson(parseInt(e.target.value))}
            className="px-4 py-2 bg-[var(--card-bg)] border border-[var(--border)] rounded-lg text-white focus:outline-none focus:border-[var(--accent)]"
          >
            <option value="" disabled>Select person...</option>
            {persons.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </div>
      </div>

      <form onSubmit={createPack} className="flex gap-3 mb-4">
        <input
          type="text"
          value={newPackExpansion}
          onChange={(e) => { setNewPackExpansion(e.target.value); setCreateError(""); }}
          placeholder="Expansion code (e.g. B2b)"
          className="w-36 px-4 py-2 bg-[var(--card-bg)] border border-[var(--border)] rounded-lg text-white placeholder:text-[var(--muted)] focus:outline-none focus:border-[var(--accent)] font-mono"
        />
        <input
          type="text"
          value={newPackName}
          onChange={(e) => { setNewPackName(e.target.value); setCreateError(""); }}
          placeholder="Pack name (e.g. Mega Shine)"
          className="flex-1 px-4 py-2 bg-[var(--card-bg)] border border-[var(--border)] rounded-lg text-white placeholder:text-[var(--muted)] focus:outline-none focus:border-[var(--accent)]"
        />
        <button
          type="submit"
          className="px-6 py-2 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white rounded-lg transition-colors"
        >
          Create Pack
        </button>
      </form>

      {createError && (
        <p className="text-[var(--danger)] text-sm mb-4">{createError}</p>
      )}

      <form onSubmit={importPack} className="flex gap-3 mb-6">
        <input
          type="url"
          value={importUrl}
          onChange={(e) => setImportUrl(e.target.value)}
          placeholder="Import pack from game8.co URL..."
          className="flex-1 px-4 py-2 bg-[var(--card-bg)] border border-[var(--border)] rounded-lg text-white placeholder:text-[var(--muted)] focus:outline-none focus:border-[var(--accent)]"
        />
        <button
          type="submit"
          disabled={importing}
          className="px-6 py-2 bg-[var(--warning)] hover:brightness-110 disabled:opacity-50 text-black font-medium rounded-lg transition-all"
        >
          {importing ? "Importing..." : "Import Pack"}
        </button>
      </form>

      {importProgress && (
        <div className="mb-6 bg-[var(--card-bg)] border border-[var(--border)] rounded-xl p-4 space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-white font-medium">{importProgress.phase}</span>
            {importProgress.total > 0 && (
              <span className="text-[var(--muted)]">{importProgress.current}/{importProgress.total}</span>
            )}
          </div>
          {importProgress.packName && (
            <p className="text-sm text-[var(--accent)]">{importProgress.packName}</p>
          )}
          {importProgress.total > 0 && (
            <div className="flex items-center gap-2">
              <div className="flex-1 h-1.5 bg-[var(--border)] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[var(--accent)] rounded-full transition-all"
                  style={{ width: `${(importProgress.current / importProgress.total) * 100}%` }}
                />
              </div>
            </div>
          )}
          {importProgress.currentCard && (
            <p className="text-xs text-[var(--muted)]">{importProgress.currentCard}</p>
          )}
        </div>
      )}

      {loading ? (
        <div className="text-[var(--muted)]">Loading...</div>
      ) : packs.length === 0 ? (
        <p className="text-[var(--muted)]">No packs imported yet. Paste a game8 pack URL above.</p>
      ) : (
        <div className="space-y-3">
          {packs.map((pack) => (
            <div
              key={pack.pack_id}
              className={`bg-[var(--card-bg)] border rounded-xl overflow-hidden ${
                pack.pack_id === recommendedId
                  ? "border-[var(--warning)]/50"
                  : pack.percentage === 100
                  ? "border-[var(--success)]/30"
                  : "border-[var(--border)]"
              }`}
            >
              <button
                onClick={() => toggleExpand(pack.pack_id)}
                className="w-full px-5 py-4 flex items-center gap-4 hover:bg-[var(--border)]/20 transition-colors"
              >
                {pack.pack_id === recommendedId && (
                  <span className="text-xs px-2 py-0.5 bg-[var(--warning)]/20 text-[var(--warning)] rounded font-medium">
                    Open Next
                  </span>
                )}
                {pack.percentage === 100 && (
                  <span className="text-[var(--success)] text-lg">✓</span>
                )}
                <div className="flex-1 text-left">
                  <span className="text-white font-medium">{pack.pack_name}</span>
                  <span className="text-[var(--muted)] text-xs ml-2">({pack.expansion})</span>
                </div>
                <div className="w-36 h-2 bg-[var(--border)] rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${pack.percentage}%`,
                      backgroundColor:
                        pack.percentage === 100
                          ? "var(--success)"
                          : pack.percentage >= 75
                          ? "var(--warning)"
                          : pack.percentage >= 50
                          ? "var(--accent)"
                          : "var(--muted)",
                    }}
                  />
                </div>
                <span className="text-sm font-mono text-[var(--muted)] w-24 text-right">
                  {pack.owned}/{pack.total} ({pack.percentage}%)
                </span>
                <span className="text-[var(--muted)] text-sm">
                  {expanded.has(pack.pack_id) ? "▲" : "▼"}
                </span>
              </button>

              {expanded.has(pack.pack_id) && pack.missing.length > 0 && (
                <div className="px-5 pb-4 border-t border-[var(--border)]">
                  <p className="text-sm text-[var(--muted)] py-3">
                    Missing {pack.missing.length} cards:
                  </p>
                  <div className="grid grid-cols-6 gap-2">
                    {pack.missing.map((card) => (
                      <div
                        key={card.card_id}
                        className="relative cursor-pointer group"
                        onClick={() => setSelectedCard(card.card_id)}
                      >
                        {card.is_exclusive && (
                          <span className="absolute top-1 left-1 z-10 bg-[var(--warning)]/80 text-black text-[9px] font-bold px-1 rounded">
                            EX
                          </span>
                        )}
                        {card.card_image ? (
                          <img
                            src={card.card_image}
                            alt={card.card_name ?? card.card_id}
                            className="w-full rounded-lg opacity-50 group-hover:opacity-80 transition-opacity"
                          />
                        ) : (
                          <div className="w-full aspect-[215/300] bg-[var(--border)] rounded-lg flex items-center justify-center text-[var(--muted)] text-xs opacity-50">
                            ?
                          </div>
                        )}
                        <p className="text-[var(--muted)] text-xs mt-1 text-center truncate">
                          {card.card_name ?? card.card_id}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {expanded.has(pack.pack_id) && pack.missing.length === 0 && (
                <div className="px-5 pb-4 border-t border-[var(--border)]">
                  <p className="text-sm text-[var(--success)] py-3">All cards collected!</p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <CardDetailPanel cardId={selectedCard} onClose={() => setSelectedCard(null)} />
    </div>
  );
}
