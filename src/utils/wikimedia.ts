import type { SavedCropPhoto, WikimediaCandidate } from '../types';

const LS_KEY = 'id_exam_crop_photos_v1';
const SS_CACHE_PREFIX = 'id_exam_wiki_cache_v1_';

function stripHtml(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  const doc = new DOMParser().parseFromString(raw, 'text/html');
  const text = doc.body.textContent?.replace(/\s+/g, ' ').trim();
  return text || undefined;
}

function isUsableImageUrl(url: string | undefined): url is string {
  if (!url) return false;
  const lower = url.split('?')[0].toLowerCase();
  return lower.endsWith('.jpg') || lower.endsWith('.jpeg') || lower.endsWith('.png');
}

function cleanEnglishName(name: string): string {
  return name.replace(/\([^)]*\)/g, '').replace(/\s+/g, ' ').trim();
}

async function searchCommons(query: string): Promise<WikimediaCandidate[]> {
  const endpoint =
    'https://commons.wikimedia.org/w/api.php?' +
    new URLSearchParams({
      action: 'query',
      generator: 'search',
      gsrnamespace: '6',
      gsrlimit: '8',
      gsrsearch: query,
      prop: 'imageinfo',
      iiprop: 'url|extmetadata',
      iiurlwidth: '500',
      format: 'json',
      origin: '*',
    }).toString();

  const res = await fetch(endpoint);
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }

  const data = (await res.json()) as {
    query?: {
      pages?: Record<
        string,
        {
          title?: string;
          imageinfo?: Array<{
            url?: string;
            thumburl?: string;
            extmetadata?: {
              Artist?: { value?: string };
              LicenseShortName?: { value?: string };
            };
          }>;
        }
      >;
    };
  };

  const pages = data.query?.pages ? Object.values(data.query.pages) : [];
  const results: WikimediaCandidate[] = [];
  const seen = new Set<string>();

  for (const page of pages) {
    const info = page.imageinfo?.[0];
    if (!info) continue;
    const candidateUrl = info.thumburl || info.url;
    // Check original url and thumburl so svg/pdf/tif are filtered out reliably
    if (!isUsableImageUrl(info.url) && !isUsableImageUrl(info.thumburl)) continue;
    if (!candidateUrl || seen.has(candidateUrl)) continue;
    seen.add(candidateUrl);

    results.push({
      url: candidateUrl,
      title: (page.title || '').replace(/^File:/i, ''),
      artist: stripHtml(info.extmetadata?.Artist?.value),
      license: stripHtml(info.extmetadata?.LicenseShortName?.value),
      source: 'wikimedia',
    });
  }

  return results.slice(0, 8);
}

async function fetchWikipediaSummaryImage(term: string): Promise<WikimediaCandidate | null> {
  const slug = encodeURIComponent(term.trim().replace(/\s+/g, '_'));
  const endpoint = `https://en.wikipedia.org/api/rest_v1/page/summary/${slug}`;
  const res = await fetch(endpoint);
  if (!res.ok) return null;

  const data = (await res.json()) as {
    title?: string;
    thumbnail?: { source?: string };
  };

  const thumb = data.thumbnail?.source;
  if (!thumb || !isUsableImageUrl(thumb)) return null;

  return {
    url: thumb,
    title: data.title || term,
    source: 'wikipedia',
  };
}

export async function findSeedPhotos(
  itemId: string,
  englishName: string,
  scientificName: string
): Promise<WikimediaCandidate[]> {
  const cacheKey = `${SS_CACHE_PREFIX}${itemId}`;
  try {
    const cached = sessionStorage.getItem(cacheKey);
    if (cached) {
      const parsed = JSON.parse(cached) as WikimediaCandidate[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // Ignore sessionStorage read failure
  }

  const cleanEn = cleanEnglishName(englishName);
  const cleanSci = cleanEnglishName(scientificName);

  // Step 1: "<English name> seeds"
  let results = await searchCommons(`${cleanEn} seeds`);

  // Retry with "<Scientific name> seed" if fewer than 3 usable results
  if (results.length < 3 && cleanSci) {
    const sciResults = await searchCommons(`${cleanSci} seed`);
    const existingUrls = new Set(results.map((r) => r.url));
    for (const item of sciResults) {
      if (!existingUrls.has(item.url)) {
        results.push(item);
        existingUrls.add(item.url);
      }
    }
    results = results.slice(0, 8);
  }

  // Step 2: Fallback if Commons returns nothing -> Wikipedia REST summary
  if (results.length === 0) {
    const wikiEn = await fetchWikipediaSummaryImage(cleanEn);
    if (wikiEn) results.push(wikiEn);

    if (results.length === 0 && cleanSci) {
      const wikiSci = await fetchWikipediaSummaryImage(cleanSci);
      if (wikiSci) results.push(wikiSci);
    }
  }

  if (results.length > 0) {
    try {
      sessionStorage.setItem(cacheKey, JSON.stringify(results));
    } catch {
      // Ignore sessionStorage quota failure
    }
  }

  return results;
}

export function loadSavedCropPhotos(): Record<string, SavedCropPhoto> {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, SavedCropPhoto>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveCropPhotoChoice(itemId: string, photo: SavedCropPhoto): Record<string, SavedCropPhoto> {
  const all = loadSavedCropPhotos();
  all[itemId] = photo;
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(all));
  } catch {
    // Ignore localStorage error
  }
  return all;
}

export function removeCropPhotoChoice(itemId: string): Record<string, SavedCropPhoto> {
  const all = loadSavedCropPhotos();
  delete all[itemId];
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(all));
  } catch {
    // Ignore localStorage error
  }
  return all;
}
