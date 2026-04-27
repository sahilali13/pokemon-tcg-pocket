import * as cheerio from "cheerio";

export interface ScrapedDeckCard {
  expansion_code: string;
  name: string;
  quantity: number;
  card_page_url: string;
}

export interface ScrapedDeck {
  name: string;
  cards: ScrapedDeckCard[];
}

const CODE_PATTERN = "(?:[A-Z]\\d[a-z]?|P-[A-Z])";

export async function scrapeGame8Decks(url: string): Promise<ScrapedDeck[]> {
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

  const decks: ScrapedDeck[] = [];
  let currentDeck: ScrapedDeck | null = null;

  const codeRegex = new RegExp(`${CODE_PATTERN}\\s+\\d+`);

  $("h3.a-header--3").each((_, h3) => {
    const rawName = $(h3).text().trim();
    if (!rawName) return;
    const deckName = rawName.replace(/\s+Deck\s*$/i, "").trim();

    currentDeck = { name: deckName, cards: [] };

    let el = $(h3).next();
    while (el.length > 0 && !el.is("h2, h3")) {
      el.find("img[data-src]").each((_, img) => {
        const alt = $(img).attr("alt") ?? "";
        const match = alt.match(new RegExp(`(${CODE_PATTERN}\\s+\\d+)`));
        if (!match || !currentDeck) return;

        const code = match[1];
        const parent = $(img).closest("td") .length
          ? $(img).closest("td")
          : $(img).closest("li, div");
        const linkEl = parent.find("a.a-link").last();
        const nameText = linkEl.text().trim();
        const qtyMatch = parent.text().match(/×(\d+)/);
        const cardUrl = linkEl.attr("href") ?? "";

        if (nameText && qtyMatch) {
          const existing = currentDeck.cards.find((c) => c.expansion_code === code);
          if (!existing) {
            currentDeck.cards.push({
              expansion_code: code,
              name: nameText,
              quantity: parseInt(qtyMatch[1]),
              card_page_url: cardUrl.startsWith("http")
                ? cardUrl
                : `https://game8.co${cardUrl}`,
            });
          }
        }
      });

      el = el.next();
    }

    if (currentDeck.cards.length > 0) {
      decks.push(currentDeck);
    }
  });

  return decks;
}
