"use client";

import { useEffect, useState } from "react";
import { CardDetailPanel } from "@/components/CardDetailPanel";
import { CardInput } from "@/components/CardInput";

interface Card {
  id: string;
  name: string | null;
  type: string | null;
  hp: number | null;
  rarity: string | null;
  stage: string | null;
  image_url: string | null;
  game8_url: string | null;
}

export default function CardsPage() {
  const [cards, setCards] = useState<Card[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCard, setSelectedCard] = useState<string | null>(null);

  const fetchCards = async () => {
    const res = await fetch("/api/cards");
    setCards(await res.json());
    setLoading(false);
  };

  useEffect(() => {
    fetchCards();
  }, []);

  if (loading) return <div className="text-[var(--muted)]">Loading...</div>;

  return (
    <div>
      <h1 className="text-2xl font-bold text-white mb-8">Cards</h1>

      <div className="mb-8">
        <CardInput onCardResolved={() => fetchCards()} />
      </div>

      {cards.length === 0 ? (
        <p className="text-[var(--muted)]">
          No cards in database. Add cards by expansion code above.
        </p>
      ) : (
        <div className="bg-[var(--card-bg)] border border-[var(--border)] rounded-xl overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-[var(--border)]">
                <th className="text-left px-4 py-3 text-sm text-[var(--muted)] font-medium">
                  Image
                </th>
                <th className="text-left px-4 py-3 text-sm text-[var(--muted)] font-medium">
                  Code
                </th>
                <th className="text-left px-4 py-3 text-sm text-[var(--muted)] font-medium">
                  Name
                </th>
                <th className="text-left px-4 py-3 text-sm text-[var(--muted)] font-medium">
                  Type
                </th>
                <th className="text-left px-4 py-3 text-sm text-[var(--muted)] font-medium">
                  HP
                </th>
                <th className="text-left px-4 py-3 text-sm text-[var(--muted)] font-medium">
                  Rarity
                </th>
                <th className="text-left px-4 py-3 text-sm text-[var(--muted)] font-medium">
                  Stage
                </th>
              </tr>
            </thead>
            <tbody>
              {cards.map((card) => (
                <tr
                  key={card.id}
                  className="border-b border-[var(--border)] last:border-0 hover:bg-[var(--border)]/30 cursor-pointer"
                  onClick={() => setSelectedCard(card.id)}
                >
                  <td className="px-4 py-3">
                    {card.image_url ? (
                      <img
                        src={card.image_url}
                        alt=""
                        className="w-12 h-16 rounded object-cover"
                      />
                    ) : (
                      <div className="w-12 h-16 bg-[var(--border)] rounded flex items-center justify-center text-xs text-[var(--muted)]">
                        ?
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3 font-mono text-sm text-white">
                    {card.id}
                  </td>
                  <td className="px-4 py-3 text-white">
                    {card.name ?? "-"}
                  </td>
                  <td className="px-4 py-3 text-[var(--muted)]">
                    {card.type ?? "-"}
                  </td>
                  <td className="px-4 py-3 text-[var(--muted)]">
                    {card.hp ?? "-"}
                  </td>
                  <td className="px-4 py-3 text-[var(--muted)]">
                    {card.rarity ?? "-"}
                  </td>
                  <td className="px-4 py-3 text-[var(--muted)]">
                    {card.stage ?? "-"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <CardDetailPanel
        cardId={selectedCard}
        onClose={() => setSelectedCard(null)}
      />
    </div>
  );
}
