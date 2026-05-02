"use client";

import { useEffect, useState } from "react";

interface CardDetail {
  id: string;
  name: string | null;
  type: string | null;
  hp: number | null;
  rarity: string | null;
  stage: string | null;
  image_url: string | null;
  game8_url: string | null;
}

export function CardDetailPanel({
  cardId,
  onClose,
}: {
  cardId: string | null;
  onClose: () => void;
}) {
  const [card, setCard] = useState<CardDetail | null>(null);

  useEffect(() => {
    if (!cardId) {
      setCard(null);
      return;
    }
    fetch(`/api/cards/check?code=${encodeURIComponent(cardId)}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.card) setCard(data.card);
      });
  }, [cardId]);

  if (!cardId) return null;

  return (
    <>
      <div
        className="fixed inset-0 bg-black/50 z-40"
        onClick={onClose}
      />
      <div className="fixed right-0 top-0 h-screen w-96 bg-[var(--sidebar)] border-l border-[var(--border)] z-50 flex flex-col overflow-y-auto shadow-2xl">
        <div className="flex items-center justify-between p-4 border-b border-[var(--border)]">
          <h2 className="text-lg font-semibold text-[var(--foreground)]">
            {card?.name ?? cardId}
          </h2>
          <button
            onClick={onClose}
            className="text-[var(--muted)] hover:text-[var(--foreground)] text-xl transition-colors w-8 h-8 flex items-center justify-center"
          >
            ✕
          </button>
        </div>

        <div className="p-4 flex flex-col gap-4">
          {card?.image_url ? (
            <div className="flex justify-center">
              <img
                src={card.image_url}
                alt={card.name ?? cardId}
                className="w-64 rounded-xl shadow-lg"
              />
            </div>
          ) : (
            <div className="w-64 h-[358px] mx-auto bg-[var(--border)] rounded-xl flex items-center justify-center text-[var(--muted)]">
              No image
            </div>
          )}

          <div className="space-y-3">
            <DetailRow label="Code" value={cardId} mono />
            <DetailRow label="Name" value={card?.name} />
            <DetailRow label="Type" value={card?.type} />
            <DetailRow label="HP" value={card?.hp?.toString()} />
            <DetailRow label="Rarity" value={card?.rarity} />
            <DetailRow label="Stage" value={card?.stage} />
          </div>

          {card?.game8_url && (
            <a
              href={card.game8_url}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 text-sm text-[var(--accent)] hover:underline"
            >
              View on game8.co →
            </a>
          )}
        </div>
      </div>
    </>
  );
}

function DetailRow({
  label,
  value,
  mono,
}: {
  label: string;
  value: string | null | undefined;
  mono?: boolean;
}) {
  return (
    <div className="flex justify-between items-center py-2 border-b border-[var(--border)]/50">
      <span className="text-sm text-[var(--muted)]">{label}</span>
      <span
        className={`text-sm text-[var(--foreground)] ${mono ? "font-mono" : ""}`}
      >
        {value ?? "-"}
      </span>
    </div>
  );
}
