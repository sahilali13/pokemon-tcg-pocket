import * as cheerio from "cheerio";

const CODE_PATTERN = "(?:[A-Z]\\d[a-z]?|P-[A-Z])";

export interface ScrapedPackCard {
  expansion_code: string;
  name: string;
  card_page_url: string;
  is_exclusive: boolean;
}

export interface ScrapedPack {
  name: string;
  expansion: string;
  cards: ScrapedPackCard[];
}

export async function scrapeGame8Pack(url: string): Promise<ScrapedPack> {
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

  const title = $("title").text();
  const titleMatch = title.match(/List of (.+?) Cards? in (.+?)\s*\(([^)]+)\)/);
  let name = "";
  let expansion = "";
  if (titleMatch) {
    name = `${titleMatch[2]} - ${titleMatch[1]}`;
    expansion = titleMatch[3];
  } else {
    const h1 = $("h1").first().text().trim();
    name = h1.replace(/\s*\|.*$/, "");
  }

  const cards: ScrapedPackCard[] = [];
  const codeRegex = new RegExp(`(${CODE_PATTERN}\\s+\\d+)`);
  const seen = new Set<string>();

  $("h3.a-header--3").each((_, h3) => {
    const headerText = $(h3).text().trim();
    const isExclusive = headerText.toLowerCase().includes("exclusive") &&
      !headerText.toLowerCase().includes("non-exclusive");

    let el = $(h3).next();
    while (el.length > 0 && !el.is("h2, h3")) {
      el.find("img[data-src]").each((_, img) => {
        const alt = $(img).attr("alt") ?? "";
        const match = alt.match(codeRegex);
        if (!match) return;

        const code = match[1];
        if (seen.has(code)) return;
        seen.add(code);

        const td = $(img).closest("td");
        const link = td.find("a.a-link").first();
        const cardName = link.text().trim();
        let cardUrl = link.attr("href") ?? "";
        if (cardUrl && !cardUrl.startsWith("http")) {
          cardUrl = `https://game8.co${cardUrl}`;
        }

        if (cardName) {
          cards.push({
            expansion_code: code,
            name: cardName,
            card_page_url: cardUrl,
            is_exclusive: isExclusive,
          });
        }
      });
      el = el.next();
    }
  });

  return { name, expansion, cards };
}
