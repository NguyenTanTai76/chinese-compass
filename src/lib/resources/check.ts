import { validateResourceUrl, type Resource } from "./model";

const stamp = () => new Date().toISOString();
export async function checkResource(resource: Resource, fetcher: typeof fetch = fetch) {
  const checked_at = stamp();
  const parsed = validateResourceUrl(resource.url, resource.provider);
  let status: Resource["status"] = "unconfirmed";
  let embeddable = false;
  if (!parsed) return { status: "unavailable" as const, checked_at, embeddable };
  // MDBG explicitly prohibits scripted access. Existing verification is kept by the caller.
  if (resource.provider === "mdbg") return { status: "unconfirmed" as const, checked_at, embeddable };
  parsed.hash = "";
  let endpoint = parsed.href;
  if (resource.provider === "youtube") {
    endpoint = `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(parsed.href)}`;
  }
  if (resource.provider === "bilibili") {
    endpoint = `https://api.bilibili.com/x/web-interface/view?bvid=${parsed.pathname.split("/")[2]}`;
  }
  try {
    const response = await fetcher(endpoint, { redirect: "manual", signal: AbortSignal.timeout(7000), cache: "no-store" });
    if ([404, 410].includes(response.status)) status = "unavailable";
    else if (response.ok && resource.provider === "youtube") {
      const data = await response.json();
      embeddable = data.type === "video" && typeof data.html === "string" &&
        data.html.includes(`https://www.youtube.com/embed/${parsed.searchParams.get("v")}?`);
      status = embeddable ? "active" : "unavailable";
    } else if (response.ok && resource.provider === "bilibili") {
      const data = await response.json();
      if (data.code === 0 && data.data?.duration > 0 && data.data.duration <= 600) status = "active";
      if ([-404, -403, 62002].includes(data.code)) status = "unavailable";
    } else if (response.ok) {
      const html = await response.text();
      if (/no (matching )?(results|entries|words) (found|for)|no pronunciations found/i.test(html)) {
        status = "unavailable";
      } else if (!/captcha|verify (that )?you are human|access denied/i.test(html.slice(0, 5000))) {
        status = "active";
      }
    }
  } catch {
    // An outage or a provider rate limit is inconclusive.
  }
  return { status, checked_at, embeddable, ...(status === "active" ? { verified_at: checked_at } : {}) };
}
