import { db } from "@/db";
import { cards, decks, deckCards } from "@/db/schema";
import { eq } from "drizzle-orm";
import { NextRequest } from "next/server";
import { normalizeCode } from "@/lib/expansion-codes";
import { scrapeGame8Decks } from "@/lib/deck-scraper";
import { scrapeGame8Card } from "@/lib/scraper";
import { getCached, setCache, downloadImage } from "@/lib/scrape-cache";
import { computeDeckHash } from "@/lib/deck-hash";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { url } = body;

  if (!url) {
    return new Response(JSON.stringify({ error: "url is required" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      function send(data: Record<string, unknown>) {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
      }

      try {
        send({ type: "phase", message: "Scraping deck page..." });
        const scrapedDecks = await scrapeGame8Decks(url);

        if (scrapedDecks.length === 0) {
          send({ type: "error", message: "No decks found on this page" });
          controller.close();
          return;
        }

        send({ type: "found", total_decks: scrapedDecks.length });

        for (let di = 0; di < scrapedDecks.length; di++) {
          const sDeck = scrapedDecks[di];
          send({
            type: "deck_start",
            deck_index: di,
            deck_name: sDeck.name,
            total_decks: scrapedDecks.length,
            cards_on_page: sDeck.cards.length,
          });

          const existingDeck = db.select().from(decks).where(eq(decks.name, sDeck.name)).get();
          if (existingDeck) {
            send({ type: "deck_done", deck_index: di, deck_name: sDeck.name, status: "skipped", reason: "name exists" });
            continue;
          }

          const resolvedCards: { card_id: string; quantity: number }[] = [];
          let cardsScraped = 0;
          let cardsCached = 0;

          for (let ci = 0; ci < sDeck.cards.length; ci++) {
            const card = sDeck.cards[ci];
            const normalized = normalizeCode(card.expansion_code);
            if (!normalized) continue;

            const existingCard = db.select().from(cards).where(eq(cards.id, normalized)).get();

            if (!existingCard) {
              const cached = getCached(card.card_page_url);
              if (cached) {
                cardsCached++;
              } else {
                cardsScraped++;
              }

              const scraped = cached ? cached.scraped : await scrapeGame8Card(card.card_page_url);

              let localImage = cached?.localImagePath ?? null;
              if (!localImage && scraped.image_url) {
                localImage = await downloadImage(scraped.image_url, normalized);
              }

              if (!cached) {
                setCache(card.card_page_url, scraped, localImage);
              }

              db.insert(cards)
                .values({
                  id: normalized,
                  name: scraped.name ?? card.name,
                  type: scraped.type,
                  hp: scraped.hp,
                  rarity: scraped.rarity,
                  stage: scraped.stage,
                  image_url: localImage ?? scraped.image_url,
                  game8_url: card.card_page_url,
                  attacks: scraped.attacks.length > 0 ? JSON.stringify(scraped.attacks) : null,
                  retreat_cost: scraped.retreat_cost,
                })
                .run();

              send({
                type: "card_scraped",
                deck_index: di,
                card_index: ci,
                card_name: scraped.name ?? card.name,
                card_code: normalized,
                total_cards: sDeck.cards.length,
                from_cache: !!cached,
              });
            } else {
              cardsCached++;
            }

            resolvedCards.push({ card_id: normalized, quantity: card.quantity });
          }

          if (resolvedCards.length === 0) {
            send({ type: "deck_done", deck_index: di, deck_name: sDeck.name, status: "skipped", reason: "no cards resolved" });
            continue;
          }

          const totalCards = resolvedCards.reduce((s, c) => s + c.quantity, 0);
          const hash = computeDeckHash(resolvedCards);
          const hashConflict = db.select().from(decks).where(eq(decks.card_hash, hash)).get();

          if (hashConflict) {
            send({
              type: "deck_done",
              deck_index: di,
              deck_name: sDeck.name,
              status: "skipped",
              reason: `same cards as "${hashConflict.name}"`,
            });
            continue;
          }

          const newDeck = db.insert(decks).values({ name: sDeck.name, card_hash: hash }).returning().get();
          for (const card of resolvedCards) {
            db.insert(deckCards).values({ deck_id: newDeck.id, card_id: card.card_id, quantity: card.quantity }).run();
          }

          send({
            type: "deck_done",
            deck_index: di,
            deck_name: sDeck.name,
            status: "imported",
            card_count: totalCards,
            cards_scraped: cardsScraped,
            cards_cached: cardsCached,
          });
        }

        send({ type: "complete" });
      } catch (e) {
        send({ type: "error", message: e instanceof Error ? e.message : "Import failed" });
      }

      controller.close();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
