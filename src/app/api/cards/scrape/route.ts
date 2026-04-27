import { db } from "@/db";
import { cards, packs, packCards } from "@/db/schema";
import { eq, like } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { normalizeCode } from "@/lib/expansion-codes";
import { scrapeGame8Card } from "@/lib/scraper";
import { getCached, setCache, downloadImage } from "@/lib/scrape-cache";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { url, expansionCode } = body;

  if (!url) {
    return NextResponse.json({ error: "url is required" }, { status: 400 });
  }

  try {
    const cached = getCached(url);
    const scraped = cached ? cached.scraped : await scrapeGame8Card(url);

    let code = expansionCode;
    if (!code && scraped.expansion_code) {
      code = scraped.expansion_code;
    }

    if (!code) {
      return NextResponse.json(
        { error: "Could not determine expansion code from page. Provide it manually." },
        { status: 400 }
      );
    }

    const normalized = normalizeCode(code);
    if (!normalized) {
      return NextResponse.json({ error: "Invalid expansion code" }, { status: 400 });
    }

    let localImage = cached?.localImagePath ?? null;
    if (!localImage && scraped.image_url) {
      localImage = await downloadImage(scraped.image_url, normalized);
    }

    const imageToStore = localImage ?? scraped.image_url;

    if (!cached) {
      setCache(url, scraped, localImage);
    }

    const existing = db.select().from(cards).where(eq(cards.id, normalized)).get();

    const attacksJson = scraped.attacks.length > 0 ? JSON.stringify(scraped.attacks) : null;

    if (existing) {
      const updates: Record<string, unknown> = { game8_url: url };
      if (scraped.name) updates.name = scraped.name;
      if (scraped.type) updates.type = scraped.type;
      if (scraped.hp) updates.hp = scraped.hp;
      if (scraped.rarity) updates.rarity = scraped.rarity;
      if (scraped.stage) updates.stage = scraped.stage;
      if (imageToStore) updates.image_url = imageToStore;
      if (attacksJson) updates.attacks = attacksJson;
      if (scraped.retreat_cost !== null) updates.retreat_cost = scraped.retreat_cost;
      db.update(cards).set(updates).where(eq(cards.id, normalized)).run();
    } else {
      db.insert(cards)
        .values({
          id: normalized,
          name: scraped.name,
          type: scraped.type,
          hp: scraped.hp,
          rarity: scraped.rarity,
          stage: scraped.stage,
          image_url: imageToStore,
          game8_url: url,
          attacks: attacksJson,
          retreat_cost: scraped.retreat_cost,
        })
        .run();
    }

    const expansionPrefix = normalized.split(" ")[0];
    const matchingPacks = db
      .select()
      .from(packs)
      .where(eq(packs.expansion, expansionPrefix))
      .all();
    for (const pack of matchingPacks) {
      db.insert(packCards)
        .values({ pack_id: pack.id, card_id: normalized, is_exclusive: 0 })
        .onConflictDoNothing()
        .run();
    }

    return NextResponse.json({ success: true, id: normalized, ...scraped, image_url: imageToStore });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Scraping failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
