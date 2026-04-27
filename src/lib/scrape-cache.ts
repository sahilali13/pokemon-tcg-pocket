import fs from "fs";
import path from "path";
import crypto from "crypto";
import { ScrapedCard } from "./scraper";

const CACHE_DIR = path.join(process.cwd(), ".scrape-cache");
const IMAGE_DIR = path.join(process.cwd(), "public", "card-images");
const TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

interface CacheEntry {
  scraped: ScrapedCard;
  localImagePath: string | null;
  cachedAt: number;
}

function ensureDirs() {
  if (!fs.existsSync(CACHE_DIR)) fs.mkdirSync(CACHE_DIR, { recursive: true });
  if (!fs.existsSync(IMAGE_DIR)) fs.mkdirSync(IMAGE_DIR, { recursive: true });
}

function cacheKey(url: string): string {
  return crypto.createHash("md5").update(url).digest("hex");
}

function cachePath(url: string): string {
  return path.join(CACHE_DIR, `${cacheKey(url)}.json`);
}

export function getCached(url: string): CacheEntry | null {
  ensureDirs();
  const file = cachePath(url);
  if (!fs.existsSync(file)) return null;

  const entry: CacheEntry = JSON.parse(fs.readFileSync(file, "utf-8"));
  if (Date.now() - entry.cachedAt > TTL_MS) {
    fs.unlinkSync(file);
    return null;
  }

  return entry;
}

export async function downloadImage(
  imageUrl: string,
  cardId: string
): Promise<string | null> {
  ensureDirs();
  const safeName = cardId.replace(/\s+/g, "_").replace(/[^a-zA-Z0-9_-]/g, "");
  const ext = imageUrl.match(/\.(png|jpg|jpeg|webp)/i)?.[1] ?? "png";
  const filename = `${safeName}.${ext}`;
  const localPath = path.join(IMAGE_DIR, filename);

  if (fs.existsSync(localPath)) return `/api/images/${filename}`;

  try {
    const res = await fetch(imageUrl, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36",
      },
    });
    if (!res.ok) return null;

    const buffer = Buffer.from(await res.arrayBuffer());
    fs.writeFileSync(localPath, buffer);
    return `/api/images/${filename}`;
  } catch {
    return null;
  }
}

export function setCache(
  url: string,
  scraped: ScrapedCard,
  localImagePath: string | null
) {
  ensureDirs();
  const entry: CacheEntry = {
    scraped,
    localImagePath,
    cachedAt: Date.now(),
  };
  fs.writeFileSync(cachePath(url), JSON.stringify(entry));
}
