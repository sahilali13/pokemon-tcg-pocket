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

  function progressColor(pct: number) {
    if (pct === 100) return "#16a34a";
    if (pct >= 75) return "#ca8a04";
    if (pct >= 50) return "#2563eb";
    return "#6b7280";
  }

  return (
    <div>
      <h1 className="text-xl font-semibold tracking-tight text-[var(--foreground)] mb-6">Pack Completion</h1>

      <div className="flex items-end gap-4 mb-6">
        <div>
          <label className="block text-[11px] text-[var(--muted)] uppercase tracking-widest mb-1.5">Person</label>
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
      </div>

      <div className="bg-[var(--card-bg)] backdrop-blur-sm border border-[var(--border)] rounded-xl p-4 mb-6 space-y-3">
        <form onSubmit={createPack} className="flex gap-2 items-center">
          <input
            type="text"
            value={newPackExpansion}
            onChange={(e) => { setNewPackExpansion(e.target.value); setCreateError(""); }}
            placeholder="Code (e.g. B2b)"
            className="w-28 px-3 py-2 bg-[var(--background)]/50 border border-[var(--border)] rounded-lg text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:outline-none focus:border-[var(--accent)] font-mono"
          />
          <input
            type="text"
            value={newPackName}
            onChange={(e) => { setNewPackName(e.target.value); setCreateError(""); }}
            placeholder="Pack name"
            className="flex-1 px-3 py-2 bg-[var(--background)]/50 border border-[var(--border)] rounded-lg text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:outline-none focus:border-[var(--accent)]"
          />
          <button type="submit" className="px-4 py-2 bg-[var(--accent)] text-white text-sm rounded-lg hover:opacity-90 transition-opacity active:scale-[0.98]">
            Create
          </button>
        </form>
        <form onSubmit={importPack} className="flex gap-2 items-center">
          <input
            type="url"
            value={importUrl}
            onChange={(e) => setImportUrl(e.target.value)}
            placeholder="Import pack from game8.co URL..."
            className="flex-1 px-3 py-2 bg-[var(--background)]/50 border border-[var(--border)] rounded-lg text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:outline-none focus:border-[var(--accent)]"
          />
          <button
            type="submit"
            disabled={importing}
            className="px-4 py-2 bg-[var(--foreground)] text-[var(--background)] text-sm rounded-lg hover:opacity-90 disabled:opacity-40 transition-opacity active:scale-[0.98]"
          >
            {importing ? "Importing..." : "Import"}
          </button>
        </form>
        {createError && <p className="text-red-600 text-sm">{createError}</p>}
      </div>

      {importProgress && (
        <div className="bg-[var(--card-bg)] backdrop-blur-sm border border-[var(--border)] rounded-xl p-4 mb-6 space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-[var(--foreground)] font-medium">{importProgress.phase}</span>
            {importProgress.total > 0 && (
              <span className="text-[var(--muted)] text-xs font-mono">{importProgress.current}/{importProgress.total}</span>
            )}
          </div>
          {importProgress.packName && (
            <p className="text-sm text-[var(--accent)]">{importProgress.packName}</p>
          )}
          {importProgress.total > 0 && (
            <div className="h-1.5 bg-[var(--border)] rounded-full overflow-hidden">
              <div
                className="h-full bg-[var(--accent)] rounded-full transition-all"
                style={{ width: `${(importProgress.current / importProgress.total) * 100}%` }}
              />
            </div>
          )}
          {importProgress.currentCard && (
            <p className="text-xs text-[var(--muted)]">{importProgress.currentCard}</p>
          )}
        </div>
      )}

      {loading ? (
        <div className="text-[var(--muted)] text-sm">Loading...</div>
      ) : packs.length === 0 ? (
        <p className="text-[var(--muted)] text-sm">No packs imported yet.</p>
      ) : (
        <div className="space-y-2">
          {packs.map((pack) => {
            const isExpanded = expanded.has(pack.pack_id);
            const isRecommended = pack.pack_id === recommendedId;
            const isDone = pack.percentage === 100;
            const color = progressColor(pack.percentage);

            return (
              <div
                key={pack.pack_id}
                className="bg-[var(--card-bg)] backdrop-blur-sm border border-[var(--border)] rounded-xl overflow-hidden transition-all duration-200"
              >
                <button
                  onClick={() => toggleExpand(pack.pack_id)}
                  className="w-full px-5 py-3.5 flex items-center gap-3 hover:bg-[var(--border)]/50 transition-colors"
                >
                  {isRecommended && (
                    <span className="text-[10px] uppercase tracking-wider font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 border border-amber-200">
                      Next
                    </span>
                  )}
                  {isDone && (
                    <span className="text-[10px] uppercase tracking-wider font-semibold px-2 py-0.5 rounded-full bg-green-100 text-green-700 border border-green-200">
                      Done
                    </span>
                  )}
                  <div className="flex-1 text-left">
                    <span className="text-sm font-medium text-[var(--foreground)]">{pack.pack_name}</span>
                    <span className="text-xs text-[var(--muted)] ml-2 font-mono">{pack.expansion}</span>
                  </div>
                  <div className="w-32 h-2 bg-[var(--border)] rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${pack.percentage}%`, backgroundColor: color }}
                    />
                  </div>
                  <span className="text-xs font-mono text-[var(--muted)] w-24 text-right">
                    {pack.owned}/{pack.total}
                    <span className="ml-1 text-[var(--muted)]">{pack.percentage}%</span>
                  </span>
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 14 14"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    className={`text-[var(--muted)] transition-transform duration-200 ${isExpanded ? "rotate-180" : ""}`}
                  >
                    <path d="M3.5 5.25L7 8.75L10.5 5.25" />
                  </svg>
                </button>

                {isExpanded && pack.missing.length > 0 && (
                  <div className="px-5 pb-4 border-t border-[var(--border)]">
                    <p className="text-xs text-[var(--muted)] py-3">
                      Missing {pack.missing.length} card{pack.missing.length !== 1 ? "s" : ""}
                    </p>
                    <div className="grid grid-cols-6 gap-3">
                      {pack.missing.map((card) => (
                        <div
                          key={card.card_id}
                          className="cursor-pointer group"
                          onClick={() => setSelectedCard(card.card_id)}
                        >
                          <div className="relative rounded-lg overflow-hidden border border-[var(--border)] group-hover:border-[var(--accent)] transition-colors">
                            {card.is_exclusive && (
                              <span className="absolute top-1 left-1 z-10 bg-amber-500 text-white text-[8px] font-bold px-1 rounded">
                                EX
                              </span>
                            )}
                            {card.card_image ? (
                              <img
                                src={card.card_image}
                                alt={card.card_name ?? card.card_id}
                                className="w-full opacity-60 group-hover:opacity-100 transition-opacity duration-200"
                              />
                            ) : (
                              <div className="w-full aspect-[215/300] bg-[var(--border)] flex items-center justify-center text-[var(--muted)] text-xs">
                                ?
                              </div>
                            )}
                          </div>
                          <p className="text-[var(--foreground)] text-[10px] mt-1.5 text-center truncate font-medium">
                            {card.card_name ?? card.card_id}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {isExpanded && pack.missing.length === 0 && (
                  <div className="px-5 pb-4 border-t border-[var(--border)]">
                    <p className="text-sm text-green-600 py-3 font-medium">All cards collected</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <CardDetailPanel cardId={selectedCard} onClose={() => setSelectedCard(null)} />
    </div>
  );
}
