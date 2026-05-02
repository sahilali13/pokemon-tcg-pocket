"use client";

import { useState } from "react";

interface CardInputProps {
  onCardResolved: (cardId: string) => void;
  disabled?: boolean;
  placeholder?: string;
  quantitySelector?: boolean;
  onQuantityChange?: (qty: number) => void;
  quantity?: number;
  buttonLabel?: string;
}

function isUrl(s: string) {
  return s.trim().startsWith("http");
}

export function CardInput({
  onCardResolved,
  disabled,
  placeholder = "Expansion code (e.g. A1 036) or game8.co URL",
  quantitySelector,
  onQuantityChange,
  quantity = 1,
  buttonLabel = "Add Card",
}: CardInputProps) {
  const [input, setInput] = useState("");
  const [game8Url, setGame8Url] = useState("");
  const [needsGame8, setNeedsGame8] = useState(false);
  const [error, setError] = useState("");
  const [scraping, setScraping] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const value = input.trim();
    if (!value) return;

    if (isUrl(value)) {
      setScraping(true);
      const res = await fetch("/api/cards/scrape", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: value }),
      });
      setScraping(false);

      if (!res.ok) {
        const err = await res.json();
        setError(`Scrape failed: ${err.error}`);
        return;
      }

      const data = await res.json();
      setInput("");
      onCardResolved(data.id);
      return;
    }

    const res = await fetch(`/api/cards/check?code=${encodeURIComponent(value)}`);
    const data = await res.json();

    if (!data.valid) {
      setError("Invalid expansion code format (e.g. A1 036)");
      return;
    }

    if (!data.exists) {
      setNeedsGame8(true);
      return;
    }

    setInput("");
    onCardResolved(data.id);
  };

  const scrapeAndResolve = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!game8Url.trim() || !input.trim()) return;
    setError("");
    setScraping(true);

    const res = await fetch("/api/cards/scrape", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: game8Url.trim(), expansionCode: input.trim() }),
    });
    setScraping(false);

    if (!res.ok) {
      const err = await res.json();
      setError(`Scrape failed: ${err.error}`);
      return;
    }

    const data = await res.json();
    setInput("");
    setGame8Url("");
    setNeedsGame8(false);
    onCardResolved(data.id);
  };

  const cancel = () => {
    setNeedsGame8(false);
    setGame8Url("");
    setError("");
  };

  return (
    <div className="space-y-3">
      {!needsGame8 ? (
        <form onSubmit={handleSubmit} className="flex gap-3">
          <input
            type="text"
            value={input}
            onChange={(e) => { setInput(e.target.value); setError(""); }}
            placeholder={placeholder}
            className="flex-1 px-4 py-2 bg-[var(--card-bg)] border border-[var(--border)] rounded-lg text-[var(--foreground)] placeholder:text-[var(--muted)] focus:outline-none focus:border-[var(--accent)] font-mono"
          />
          {quantitySelector && onQuantityChange && (
            <select
              value={quantity}
              onChange={(e) => onQuantityChange(parseInt(e.target.value))}
              className="px-3 py-2 bg-[var(--card-bg)] border border-[var(--border)] rounded-lg text-[var(--foreground)] focus:outline-none focus:border-[var(--accent)]"
            >
              <option value={1}>x1</option>
              <option value={2}>x2</option>
            </select>
          )}
          <button
            type="submit"
            disabled={disabled || scraping}
            className="px-6 py-2 bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-50 disabled:cursor-not-allowed text-[var(--foreground)] rounded-lg transition-colors"
          >
            {scraping ? "Scraping..." : buttonLabel}
          </button>
        </form>
      ) : (
        <div className="bg-[var(--card-bg)] border border-[var(--warning)]/30 rounded-xl p-4">
          <p className="text-[var(--warning)] text-sm mb-3">
            Card <span className="font-mono font-bold">{input.trim()}</span> not found. Paste a game8.co link:
          </p>
          <form onSubmit={scrapeAndResolve} className="flex gap-3">
            <input
              type="url"
              value={game8Url}
              onChange={(e) => setGame8Url(e.target.value)}
              placeholder="https://game8.co/games/Pokemon-TCG-Pocket/archives/..."
              className="flex-1 px-4 py-2 bg-[var(--background)] border border-[var(--border)] rounded-lg text-[var(--foreground)] placeholder:text-[var(--muted)] focus:outline-none focus:border-[var(--accent)]"
              autoFocus
            />
            <button
              type="submit"
              disabled={scraping || !game8Url.trim()}
              className="px-6 py-2 bg-[var(--warning)] hover:brightness-110 disabled:opacity-50 text-black font-medium rounded-lg transition-all"
            >
              {scraping ? "Scraping..." : "Add & Scrape"}
            </button>
            <button
              type="button"
              onClick={cancel}
              className="px-4 py-2 text-[var(--muted)] hover:text-[var(--foreground)] border border-[var(--border)] rounded-lg transition-colors"
            >
              Cancel
            </button>
          </form>
        </div>
      )}

      {error && (
        <p className="text-[var(--danger)] text-sm">{error}</p>
      )}
    </div>
  );
}
