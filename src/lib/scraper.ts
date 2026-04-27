import * as cheerio from "cheerio";

export interface ScrapedAttack {
  name: string;
  energy: string[];
  damage: number | null;
  effect: string | null;
}

export interface ScrapedCard {
  name: string | null;
  type: string | null;
  hp: number | null;
  rarity: string | null;
  stage: string | null;
  image_url: string | null;
  expansion_code: string | null;
  attacks: ScrapedAttack[];
  retreat_cost: number | null;
}

const CODE_PATTERN = "(?:[A-Z]\\d[a-z]?|P-[A-Z])";

function decodeEntities(text: string): string {
  return text
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(parseInt(n)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, n) => String.fromCharCode(parseInt(n, 16)))
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'");
}

export async function scrapeGame8Card(url: string): Promise<ScrapedCard> {
  const res = await fetch(url, {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36",
    },
  });

  if (!res.ok) {
    throw new Error(`Failed to fetch ${url}: ${res.status}`);
  }

  const html = await res.text();
  const $ = cheerio.load(html);

  let name: string | null = null;
  let rarity: string | null = null;
  let stage: string | null = null;
  let type: string | null = null;
  let hp: number | null = null;
  let image_url: string | null = null;
  let expansion_code: string | null = null;

  const rawDesc =
    $('meta[name="description"]').attr("content") ??
    $('meta[property="og:description"]').attr("content") ??
    "";
  const desc = decodeEntities(rawDesc);

  const codeMatch = desc.match(new RegExp(`\\((${CODE_PATTERN}\\s+\\d+)\\)`));
  if (codeMatch) {
    expansion_code = codeMatch[1].trim();
  }

  const descMatch = desc.match(
    new RegExp(`^(.+?)\\s*\\(${CODE_PATTERN}\\s+\\d+\\)\\s+is\\s+a\\s+(.+?),\\s+(.+?)\\s+(?:Pokemon|Trainer)\\s+card`, "i")
  );
  if (descMatch) {
    name = descMatch[1].trim();
    rarity = descMatch[2].trim();
    stage = descMatch[3].trim();
  }

  if (!name) {
    const title = $("title").text();
    const titleMatch = title.match(/^(.+?)\s+Card\s*[-|]/);
    if (titleMatch) name = titleMatch[1].trim();
  }

  if (!expansion_code) {
    $("img[data-src]").each((_, el) => {
      const alt = $(el).attr("alt") ?? "";
      const width = parseInt($(el).attr("width") ?? "0");
      if (width >= 200 && width <= 220 && !expansion_code) {
        const altCodeMatch = alt.match(new RegExp(`^(${CODE_PATTERN}\\s+\\d+)\\s`));
        if (altCodeMatch) expansion_code = altCodeMatch[1].trim();
      }
    });
  }

  if (!expansion_code) {
    const bodyText = $.text();
    const bodyCodeMatch = bodyText.match(new RegExp(`\\((${CODE_PATTERN}\\s+\\d{3})\\)`));
    if (bodyCodeMatch) expansion_code = bodyCodeMatch[1].trim();
  }

  $("th").each((_, el) => {
    const text = $(el).text().trim();
    if (text === "HP" && !hp) {
      const row = $(el).closest("tr").next("tr");
      const firstTd = row.find("td").first().text().trim();
      const hpMatch = firstTd.match(/(\d+)/);
      if (hpMatch) hp = parseInt(hpMatch[1]);
    }
  });

  $("th").each((_, el) => {
    const text = $(el).text().trim();
    if (text === "Type" && !type) {
      const thIndex = $(el).index();
      const row = $(el).closest("tr").next("tr");
      const td = row.find("td").eq(thIndex);
      const img = td.find("img[data-src]");
      if (img.length > 0) {
        type = img.attr("alt")?.replace(/Pokemon TCG Pocket\s*-?\s*/i, "").trim() ?? null;
      }
      if (!type) {
        type = td.text().trim() || null;
      }
    }
  });

  $("img[data-src]").each((_, el) => {
    const alt = $(el).attr("alt") ?? "";
    const width = parseInt($(el).attr("width") ?? "0");
    if (width >= 200 && width <= 220 && (alt.includes(name ?? "NOMATCH") || (expansion_code && alt.includes(expansion_code)))) {
      const src = $(el).attr("data-src");
      if (src && !image_url) image_url = src.replace("/show", "/original");
    }
  });

  if (!image_url) {
    $("a[data-micromodal-trigger='js-archive-open-image-modal']").each(
      (_, el) => {
        const href = $(el).attr("href");
        if (href && href.includes("img.game8.co") && !image_url) {
          image_url = href;
        }
      }
    );
  }

  const attacks: ScrapedAttack[] = [];
  const movesHeader = $("h3").filter((_, el) => $(el).text().includes("Moves and Abilities"));
  if (movesHeader.length > 0) {
    const movesTable = movesHeader.next("table");
    movesTable.find("tr").each((_, tr) => {
      const th = $(tr).find("th");
      if (th.length > 0) {
        const alignDiv = th.find("div.align");
        if (alignDiv.length > 0) {
          const energy: string[] = [];
          alignDiv.find("img[data-src]").each((_, img) => {
            const alt = $(img).attr("alt") ?? "";
            const energyMatch = alt.match(/^(\w+)(?:\s+(\d+))?$/);
            if (energyMatch) {
              const count = parseInt(energyMatch[2] ?? "1");
              for (let i = 0; i < count; i++) energy.push(energyMatch[1]);
            }
          });
          const moveName = alignDiv.text().trim();
          if (moveName) {
            attacks.push({ name: moveName, energy, damage: null, effect: null });
          }
        }
      }
      const td = $(tr).find("td");
      if (td.length > 0 && attacks.length > 0) {
        const current = attacks[attacks.length - 1];
        const tdText = td.text().trim();
        const dmgMatch = tdText.match(/Damage:\s*(\d+)/);
        if (dmgMatch) current.damage = parseInt(dmgMatch[1]);
        const effectMatch = tdText.match(/Effect:\s*([\s\S]+)/);
        if (effectMatch) current.effect = effectMatch[1].trim();
      }
    });
  }

  let retreat_cost: number | null = null;
  $("th").each((_, el) => {
    const text = $(el).text().trim();
    if (text === "Retreat Cost" && retreat_cost === null) {
      const thIndex = $(el).index();
      const row = $(el).closest("tr").next("tr");
      const td = row.find("td").eq(thIndex);
      const imgs = td.find("img[data-src]");
      if (imgs.length > 0) {
        let cost = 0;
        imgs.each((_, img) => {
          const alt = $(img).attr("alt") ?? "";
          const m = alt.match(/(\d+)$/);
          cost += m ? parseInt(m[1]) : 1;
        });
        retreat_cost = cost;
      } else {
        const costText = td.text().trim();
        const m = costText.match(/(\d+)/);
        if (m) retreat_cost = parseInt(m[1]);
      }
    }
  });

  return { name, type, hp, rarity, stage, image_url, expansion_code, attacks, retreat_cost };
}
