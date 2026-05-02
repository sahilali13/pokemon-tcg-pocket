"use client";

import { useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";
import { CardDetailPanel } from "@/components/CardDetailPanel";
import { CardInput } from "@/components/CardInput";
import { RARITY_ORDER } from "@/lib/rarity";

interface DeckCard {
  card_id: string;
  quantity: number;
  card_name: string | null;
  card_image: string | null;
  card_type: string | null;
  card_rarity: string | null;
}

const TRAINER_TYPES = ["Supporter", "Stadium", "Item", "Pokemon Tool"];

const TYPE_ORDER: Record<string, number> = {
  pokemon: 0,
  Supporter: 1,
  Stadium: 2,
  "Pokemon Tool": 3,
  Item: 4,
};


function getCategory(type: string | null): string {
  if (!type) return "pokemon";
  if (TRAINER_TYPES.includes(type)) return type;
  return "pokemon";
}

function sortDeckCards(cards: DeckCard[]): DeckCard[] {
  return [...cards].sort((a, b) => {
    const catA = getCategory(a.card_type);
    const catB = getCategory(b.card_type);
    const orderA = TYPE_ORDER[catA] ?? 99;
    const orderB = TYPE_ORDER[catB] ?? 99;
    if (orderA !== orderB) return orderA - orderB;

    const rarA = RARITY_ORDER[a.card_rarity ?? ""] ?? 99;
    const rarB = RARITY_ORDER[b.card_rarity ?? ""] ?? 99;
    if (rarA !== rarB) return rarA - rarB;

    if (b.quantity !== a.quantity) return b.quantity - a.quantity;

    return a.card_id.localeCompare(b.card_id);
  });
}

interface Deck {
  id: number;
  name: string;
  cards: DeckCard[];
  total_cards: number;
}

export default function DeckDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const [deck, setDeck] = useState<Deck | null>(null);
  const [cardQty, setCardQty] = useState(1);
  const [error, setError] = useState("");
  const [editingName, setEditingName] = useState(false);
  const [name, setName] = useState("");
  const [selectedCard, setSelectedCard] = useState<string | null>(null);

  const fetchDeck = async () => {
    const res = await fetch(`/api/decks/${id}`);
    if (!res.ok) {
      router.push("/decks");
      return;
    }
    const data = await res.json();
    setDeck(data);
    setName(data.name);
  };

  useEffect(() => {
    fetchDeck();
  }, [id]);

  const addCardToDeck = async (cardId: string) => {
    const currentCards = deck?.cards ?? [];
    const existing = currentCards.find((c) => c.card_id === cardId);

    if (deck && deck.total_cards + cardQty > 20) {
      setError(`Can't add ${cardQty} cards — deck would exceed 20 cards`);
      return;
    }

    if (existing && existing.quantity + cardQty > 2) {
      setError("Max 2 copies of any card per deck");
      return;
    }

    let updatedCards;
    if (existing) {
      updatedCards = currentCards.map((c) =>
        c.card_id === cardId
          ? { card_id: c.card_id, quantity: Math.min(c.quantity + cardQty, 2) }
          : { card_id: c.card_id, quantity: c.quantity }
      );
    } else {
      updatedCards = [
        ...currentCards.map((c) => ({ card_id: c.card_id, quantity: c.quantity })),
        { card_id: cardId, quantity: cardQty },
      ];
    }

    const res = await fetch(`/api/decks/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cards: updatedCards }),
    });

    if (!res.ok) {
      const data = await res.json();
      setError(data.error);
      return;
    }

    setCardQty(1);
    setError("");
    fetchDeck();
  };

  const removeCard = async (cardId: string) => {
    const updatedCards = (deck?.cards ?? [])
      .filter((c) => c.card_id !== cardId)
      .map((c) => ({ card_id: c.card_id, quantity: c.quantity }));

    await fetch(`/api/decks/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cards: updatedCards }),
    });
    fetchDeck();
  };

  const saveName = async () => {
    await fetch(`/api/decks/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    setEditingName(false);
    fetchDeck();
  };

  if (!deck) return <div className="text-[var(--muted)]">Loading...</div>;

  return (
    <div className="max-w-5xl">
      <button
        onClick={() => router.push("/decks")}
        className="text-[var(--muted)] hover:text-[var(--foreground)] text-sm mb-4 transition-colors"
      >
        ← Back to Decks
      </button>

      <div className="flex items-center gap-3 mb-6">
        {editingName ? (
          <div className="flex items-center gap-2">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="text-2xl font-bold bg-[var(--card-bg)] border border-[var(--border)] rounded px-2 py-1 text-[var(--foreground)] focus:outline-none focus:border-[var(--accent)]"
              onKeyDown={(e) => e.key === "Enter" && saveName()}
              autoFocus
            />
            <button
              onClick={saveName}
              className="text-[var(--success)] text-sm hover:underline"
            >
              Save
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2 group">
            <h1 className="text-2xl font-bold text-[var(--foreground)]">
              {deck.name}
            </h1>
            <button
              onClick={() => setEditingName(true)}
              className="text-[var(--muted)] hover:text-[var(--accent)] transition-colors opacity-0 group-hover:opacity-100"
              title="Rename deck"
            >
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M8.5 2.5l3 3M1.5 9.5l6-6 3 3-6 6H1.5v-3z" />
              </svg>
            </button>
          </div>
        )}
        <span
          className={`text-sm font-mono px-2 py-0.5 rounded ${
            deck.total_cards === 20
              ? "bg-[var(--success)]/20 text-[var(--success)]"
              : "bg-[var(--border)] text-[var(--muted)]"
          }`}
        >
          {deck.total_cards}/20
        </span>
      </div>

      <div className="mb-6">
        <CardInput
          onCardResolved={addCardToDeck}
          disabled={deck.total_cards >= 20}
          quantitySelector
          quantity={cardQty}
          onQuantityChange={setCardQty}
        />
      </div>

      {error && (
        <p className="text-[var(--danger)] text-sm mb-4">{error}</p>
      )}

      {deck.cards.length === 0 ? (
        <p className="text-[var(--muted)]">
          No cards yet. Add cards using expansion codes above.
        </p>
      ) : (
        <div className="grid grid-cols-5 gap-2.5">
          {sortDeckCards(deck.cards).map((card) => (
            <div
              key={card.card_id}
              className="relative group cursor-pointer"
              onClick={() => setSelectedCard(card.card_id)}
            >
              <span className="absolute top-1.5 left-1.5 z-10 bg-white/90 text-gray-800 shadow-sm text-xs font-bold px-1.5 py-0.5 rounded">
                x{card.quantity}
              </span>
              <button
                onClick={(e) => { e.stopPropagation(); removeCard(card.card_id); }}
                className="absolute top-1.5 right-1.5 z-10 bg-white/90 text-gray-500 shadow-sm hover:text-[var(--danger)] text-xs w-5 h-5 rounded flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
              >
                ✕
              </button>
              {card.card_image ? (
                <img
                  src={card.card_image}
                  alt={card.card_name ?? card.card_id}
                  className="w-full rounded-lg"
                />
              ) : (
                <div className="w-full aspect-[215/300] bg-[var(--card-bg)] border border-[var(--border)] rounded-lg flex items-center justify-center text-[var(--muted)] text-sm">
                  ?
                </div>
              )}
              <p className="text-[var(--foreground)] text-sm font-medium mt-1.5 text-center truncate">
                {card.card_name ?? "Unknown"}
              </p>
              <p className="text-[var(--muted)] text-xs font-mono text-center">
                {card.card_id}
              </p>
            </div>
          ))}
        </div>
      )}

      <CardDetailPanel
        cardId={selectedCard}
        onClose={() => setSelectedCard(null)}
      />
    </div>
  );
}
