export function siteUrl() {
  try {
    const url = new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "");
    if (url.protocol === "https:" && !url.username && !url.password && !url.port) return url.origin;
  } catch { /* Preview deployments may omit a public domain. */ }
  return null;
}
