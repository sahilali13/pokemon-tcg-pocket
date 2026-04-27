import { db } from "@/db";
import { cards, packs, packCards } from "@/db/schema";
import { eq } from "drizzle-orm";
import { NextRequest } from "next/server";
import { normalizeCode } from "@/lib/expansion-codes";
import { scrapeGame8Pack } from "@/lib/pack-scraper";
import { scrapeGame8Card } from "@/lib/scraper";
import { getCached, setCache, downloadImage } from "@/lib/scrape-cache";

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
        send({ type: "phase", message: "Scraping pack page..." });
        const scrapedPack = await scrapeGame8Pack(url);

        if (scrapedPack.cards.length === 0) {
          send({ type: "error", message: "No cards found on this page" });
          controller.close();
          return;
        }

        const existingPack = db.select().from(packs).where(eq(packs.name, scrapedPack.name)).get();
        if (existingPack) {
          send({ type: "error", message: `Pack "${scrapedPack.name}" already exists` });
          controller.close();
          return;
        }

        send({
          type: "found",
          pack_name: scrapedPack.name,
          total_cards: scrapedPack.cards.length,
        });

        const newPack = db
          .insert(packs)
          .values({
            name: scrapedPack.name,
            expansion: scrapedPack.expansion,
            game8_url: url,
          })
          .returning()
          .get();

        let imported = 0;

        for (let i = 0; i < scrapedPack.cards.length; i++) {
          const card = scrapedPack.cards[i];
          const normalized = normalizeCode(card.expansion_code);
          if (!normalized) continue;

          const existingCard = db.select().from(cards).where(eq(cards.id, normalized)).get();

          if (!existingCard && card.card_page_url) {
            const cached = getCached(card.card_page_url);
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
          }

          db.insert(packCards)
            .values({
              pack_id: newPack.id,
              card_id: normalized,
              is_exclusive: card.is_exclusive ? 1 : 0,
            })
            .onConflictDoNothing()
            .run();

          imported++;
          send({
            type: "progress",
            index: i + 1,
            total: scrapedPack.cards.length,
            card_name: card.name,
            card_code: normalized,
            from_cache: !!getCached(card.card_page_url),
          });
        }

        send({
          type: "complete",
          pack_name: scrapedPack.name,
          total_imported: imported,
        });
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
