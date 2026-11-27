export const providerNames = { youtube: "YouTube", bilibili: "Bilibili", youglish: "YouGlish", forvo: "Forvo", hanzii: "Hanzii", mdbg: "MDBG", tatoeba: "Tatoeba", allset: "Chinese Grammar Wiki" } as const;
export type Provider = keyof typeof providerNames;
export type VideoProvider = "youtube" | "bilibili";
export type ResourceLink = { target_type: "word" | "sound" | "grammar" | "topic"; target_key: string };
export type Resource = {
  id: string;
  provider: Provider;
  type: "video" | "reference";
  title: string;
  url: string;
  lang: string;
  level: number | null;
  skill: string;
  topic_tags: string[];
  duration_seconds: number | null;
  start_seconds: number | null;
  end_seconds: number | null;
  embeddable: boolean;
  license_terms: string;
  attribution: string;
  verified_at: string | null;
  checked_at: string | null;
  status: "pending" | "active" | "unavailable" | "unconfirmed";
  published: boolean;
  resource_links: ResourceLink[];
};

export function buildResourceLinks(word: string, options: { pinyin?: string; level?: number } = {}) {
  const text = word.trim().normalize("NFC");
  if (!/^\p{Script=Han}{1,32}$/u.test(text)) return [];
  const query = encodeURIComponent(text);
  return [
    { provider: "youglish", url: `https://youglish.com/pronounce/${query}/chinese` },
    { provider: "forvo", url: `https://forvo.com/word/${query}/#zh` },
    { provider: "hanzii", url: `https://hanzii.net/search/word/${query}?hl=vi` },
    { provider: "mdbg", url: `https://www.mdbg.net/chinese/dictionary?page=worddict&wdrst=0&wdqb=${query}` },
    { provider: "tatoeba", url: `https://tatoeba.org/en/sentences/search?from=cmn&query=${query}` },
  ].map(link => ({ ...link, pinyin: options.pinyin, level: options.level }));
}

const hosts: Record<Provider, string> = {
  youtube: "www.youtube.com", bilibili: "www.bilibili.com", youglish: "youglish.com",
  forvo: "forvo.com", hanzii: "hanzii.net", mdbg: "www.mdbg.net",
  tatoeba: "tatoeba.org", allset: "resources.allsetlearning.com",
};

export function validateResourceUrl(value: string, provider: Provider) {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.host !== hosts[provider] || url.username || url.password) return null;
    switch (provider) {
      case "youtube":
        return url.pathname === "/watch" && /^[\w-]{11}$/.test(url.searchParams.get("v") ?? "") ? url : null;
      case "bilibili":
        return /^\/video\/BV[0-9A-Za-z]{10}\/?$/.test(url.pathname) ? url : null;
      case "youglish": return /^\/pronounce\/[^/]+\/chinese\/?$/.test(url.pathname) ? url : null;
      case "forvo": return /^\/word\/[^/]+\/$/.test(url.pathname) ? url : null;
      case "hanzii": return /^\/search\/word\/[^/]+$/.test(url.pathname) ? url : null;
      case "mdbg": return url.pathname === "/chinese/dictionary" && url.searchParams.has("wdqb") ? url : null;
      case "tatoeba": return url.pathname === "/en/sentences/search" && url.searchParams.get("from") === "cmn" ? url : null;
      case "allset": return url.pathname.startsWith("/chinese/grammar/") ? url : null;
    }
  } catch {
    return null;
  }
}

export function videoEmbed(resource: Resource) {
  if (resource.provider !== "youtube" || !resource.embeddable || !resource.verified_at) return null;
  const url = validateResourceUrl(resource.url, "youtube");
  if (!url) return null;
  const params = new URLSearchParams({ autoplay: "1", cc_load_policy: "1" });
  if (resource.start_seconds) params.set("start", String(resource.start_seconds));
  if (resource.end_seconds) params.set("end", String(resource.end_seconds));
  return `https://www.youtube-nocookie.com/embed/${url.searchParams.get("v")}?${params}`;
}
