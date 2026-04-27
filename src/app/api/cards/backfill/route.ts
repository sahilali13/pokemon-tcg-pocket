import { db } from "@/db";
import { cards } from "@/db/schema";
import { eq, isNull } from "drizzle-orm";
import { scrapeGame8Card } from "@/lib/scraper";
import { getCached, setCache, downloadImage } from "@/lib/scrape-cache";

export async function POST() {
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      function send(data: Record<string, unknown>) {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
      }

      const toBackfill = db
        .select()
        .from(cards)
        .where(isNull(cards.attacks))
        .all()
        .filter((c) => c.game8_url);

      send({ type: "start", total: toBackfill.length });

      let success = 0;
      let failed = 0;

      for (let i = 0; i < toBackfill.length; i++) {
        const card = toBackfill[i];

        try {
          const cached = getCached(card.game8_url!);
          let scraped;

          if (cached && cached.scraped.attacks && cached.scraped.attacks.length > 0) {
            scraped = cached.scraped;
          } else {
            scraped = await scrapeGame8Card(card.game8_url!);
            const localImage = card.image_url ?? (scraped.image_url ? await downloadImage(scraped.image_url, card.id) : null);
            setCache(card.game8_url!, scraped, localImage);
          }

          const attacksJson = scraped.attacks.length > 0 ? JSON.stringify(scraped.attacks) : null;
          const updates: Record<string, unknown> = {};
          if (attacksJson) updates.attacks = attacksJson;
          if (scraped.retreat_cost !== null) updates.retreat_cost = scraped.retreat_cost;
          if (scraped.name && !card.name) updates.name = scraped.name;
          if (scraped.type && !card.type) updates.type = scraped.type;
          if (scraped.hp && !card.hp) updates.hp = scraped.hp;
          if (scraped.stage && !card.stage) updates.stage = scraped.stage;

          if (Object.keys(updates).length > 0) {
            db.update(cards).set(updates).where(eq(cards.id, card.id)).run();
          }

          success++;
          send({
            type: "progress",
            index: i + 1,
            total: toBackfill.length,
            card_id: card.id,
            card_name: scraped.name ?? card.name,
            attacks_found: scraped.attacks.length,
            retreat_cost: scraped.retreat_cost,
          });
        } catch {
          failed++;
          send({
            type: "progress",
            index: i + 1,
            total: toBackfill.length,
            card_id: card.id,
            card_name: card.name,
            error: true,
          });
        }
      }

      send({ type: "complete", success, failed, total: toBackfill.length });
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
