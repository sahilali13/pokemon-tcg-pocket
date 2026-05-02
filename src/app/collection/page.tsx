"use client";

import { useEffect, useState } from "react";
import { CardDetailPanel } from "@/components/CardDetailPanel";
import { CardInput } from "@/components/CardInput";
import { RARITY_ORDER } from "@/lib/rarity";

interface Person {
  id: number;
  name: string;
}

interface CollectionCard {
  card_id: string;
  quantity: number;
  added_at: string | null;
  card_name: string | null;
  card_type: string | null;
  card_image: string | null;
  card_hp: number | null;
  card_rarity: string | null;
}

export default function CollectionPage() {
  const [persons, setPersons] = useState<Person[]>([]);
  const [selectedPerson, setSelectedPerson] = useState<number | null>(null);
  const [collection, setCollection] = useState<CollectionCard[]>([]);
  const [newPersonName, setNewPersonName] = useState("");
  const [cardQty, setCardQty] = useState(1);
  const [message, setMessage] = useState("");
  const [selectedCard, setSelectedCard] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<"recent" | "code" | "rarity">("recent");

  const fetchPersons = async () => {
    const res = await fetch("/api/persons");
    const data = await res.json();
    setPersons(data);
    if (data.length > 0 && !selectedPerson) {
      setSelectedPerson(data[0].id);
    }
  };

  const fetchCollection = async (personId: number) => {
    const res = await fetch(`/api/persons/${personId}/cards`);
    setCollection(await res.json());
  };

  useEffect(() => {
    fetchPersons();
  }, []);

  useEffect(() => {
    if (selectedPerson) fetchCollection(selectedPerson);
  }, [selectedPerson]);

  const addPerson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPersonName.trim()) return;
    const res = await fetch("/api/persons", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newPersonName.trim() }),
    });
    if (res.ok) {
      const person = await res.json();
      setNewPersonName("");
      await fetchPersons();
      setSelectedPerson(person.id);
    }
  };

  const deletePerson = async (id: number) => {
    await fetch(`/api/persons/${id}`, { method: "DELETE" });
    if (selectedPerson === id) setSelectedPerson(null);
    fetchPersons();
    setCollection([]);
  };

  const addToCollection = async (cardId: string) => {
    if (!selectedPerson) return;
    setMessage("");
    const res = await fetch(`/api/persons/${selectedPerson}/cards`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ card_id: cardId, quantity: cardQty }),
    });

    if (res.ok) {
      setMessage("Card added to collection");
      setCardQty(1);
      fetchCollection(selectedPerson);
    } else {
      const err = await res.json();
      setMessage(err.error);
    }
  };


  const sortedCollection = [...collection].sort((a, b) => {
    if (sortBy === "recent") {
      return (b.added_at ?? "").localeCompare(a.added_at ?? "");
    }
    if (sortBy === "code") return a.card_id.localeCompare(b.card_id);
    if (sortBy === "rarity") {
      const ra = RARITY_ORDER[a.card_rarity ?? ""] ?? 99;
      const rb = RARITY_ORDER[b.card_rarity ?? ""] ?? 99;
      if (ra !== rb) return ra - rb;
      return a.card_id.localeCompare(b.card_id);
    }
    return 0;
  });

  const updateQty = async (cardId: string, newQty: number) => {
    if (!selectedPerson) return;
    await fetch(`/api/persons/${selectedPerson}/cards`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ card_id: cardId, quantity: newQty }),
    });
    fetchCollection(selectedPerson);
  };

  const removeCard = async (cardId: string) => {
    if (!selectedPerson) return;
    await fetch(`/api/persons/${selectedPerson}/cards?card_id=${encodeURIComponent(cardId)}`, {
      method: "DELETE",
    });
    fetchCollection(selectedPerson);
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-[var(--foreground)] mb-8">Collection</h1>

      <div className="flex gap-3 mb-6 items-end">
        <div>
          <label className="block text-sm text-[var(--muted)] mb-1">Person</label>
          <select
            value={selectedPerson ?? ""}
            onChange={(e) => setSelectedPerson(parseInt(e.target.value))}
            className="px-4 py-2 bg-[var(--card-bg)] border border-[var(--border)] rounded-lg text-[var(--foreground)] focus:outline-none focus:border-[var(--accent)]"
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
        <form onSubmit={addPerson} className="flex gap-2">
          <input
            type="text"
            value={newPersonName}
            onChange={(e) => setNewPersonName(e.target.value)}
            placeholder="New person..."
            className="px-4 py-2 bg-[var(--card-bg)] border border-[var(--border)] rounded-lg text-[var(--foreground)] placeholder:text-[var(--muted)] focus:outline-none focus:border-[var(--accent)]"
          />
          <button
            type="submit"
            className="px-4 py-2 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--foreground)] rounded-lg transition-colors"
          >
            Add
          </button>
        </form>
        {selectedPerson && (
          <button
            onClick={() => deletePerson(selectedPerson)}
            className="px-4 py-2 text-[var(--danger)] hover:bg-[var(--danger)]/10 border border-[var(--danger)]/30 rounded-lg transition-colors text-sm"
          >
            Delete Person
          </button>
        )}
      </div>

      {selectedPerson && (
        <>
          <div className="mb-6">
            <CardInput onCardResolved={addToCollection} />
          </div>

          {message && (
            <p
              className={`text-sm mb-4 ${
                message.includes("fail") || message.includes("Invalid") || message.includes("not found")
                  ? "text-[var(--danger)]"
                  : "text-[var(--success)]"
              }`}
            >
              {message}
            </p>
          )}

          {collection.length === 0 ? (
            <p className="text-[var(--muted)]">No cards in collection yet.</p>
          ) : (
            <>
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm text-[var(--muted)]">
                  {collection.length} unique cards, {collection.reduce((s, c) => s + c.quantity, 0)} total
                </span>
                <div className="flex gap-1">
                  {(["recent", "code", "rarity"] as const).map((s) => (
                    <button
                      key={s}
                      onClick={() => setSortBy(s)}
                      className={`px-3 py-1 text-xs rounded transition-colors ${
                        sortBy === s
                          ? "bg-[var(--accent)] text-[var(--foreground)]"
                          : "bg-[var(--border)] text-[var(--muted)] hover:text-[var(--foreground)]"
                      }`}
                    >
                      {s === "recent" ? "Recent" : s === "code" ? "Code" : "Rarity"}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-6 gap-2.5">
                {sortedCollection.map((card) => (
                  <div
                    key={card.card_id}
                    className="relative group cursor-pointer"
                    onClick={() => setSelectedCard(card.card_id)}
                  >
                    <div
                      className="absolute top-1.5 left-1.5 z-10 flex items-center gap-0.5"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        onClick={() => updateQty(card.card_id, card.quantity - 1)}
                        className="w-5 h-5 rounded bg-white/90 hover:bg-red-500 text-gray-800 hover:text-white shadow-sm text-xs flex items-center justify-center transition-colors"
                      >
                        -
                      </button>
                      <span className="bg-white/90 text-gray-800 shadow-sm text-xs font-bold px-1.5 py-0.5 rounded min-w-[20px] text-center">
                        {card.quantity}
                      </span>
                      <button
                        onClick={() => updateQty(card.card_id, card.quantity + 1)}
                        className="w-5 h-5 rounded bg-white/90 hover:bg-blue-500 text-gray-800 hover:text-white shadow-sm text-xs flex items-center justify-center transition-colors"
                      >
                        +
                      </button>
                    </div>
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
                    <p className="text-[var(--foreground)] text-xs font-medium mt-1 text-center truncate">
                      {card.card_name ?? "Unknown"}
                    </p>
                    <p className="text-[var(--muted)] text-xs font-mono text-center">
                      {card.card_id}
                    </p>
                  </div>
                ))}
              </div>
            </>
          )}
        </>
      )}

      <CardDetailPanel
        cardId={selectedCard}
        onClose={() => setSelectedCard(null)}
      />
    </div>
  );
}
