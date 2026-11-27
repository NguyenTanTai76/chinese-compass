import { test } from "vitest";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildResourceLinks, validateResourceUrl, videoEmbed, type Resource } from "../resources/model";
import { checkResource } from "../resources/check";
const seedResources = JSON.parse(readFileSync(new URL("../resources/seed.json", import.meta.url), "utf8")) as Resource[];

test("contextual links encode Han characters and reject URLs as words", () => {
  const links = buildResourceLinks(" 学校 ", { pinyin: "xué xiào", level: 1 });
  assert.equal(links.length, 5);
  const mdbg = links.find(link => link.provider === "mdbg")!;
  assert.equal(new URL(mdbg.url).searchParams.get("wdqb"), "学校");
  assert.ok(mdbg.url.includes("%E5%AD%A6%E6%A0%A1"));
  assert.equal(mdbg.level, 1);
  assert.deepEqual(buildResourceLinks("你/&其他"), []);
  assert.equal(validateResourceUrl("https://www.youtube.com.evil.test/watch?v=PgHelJXrBzM", "youtube"), null);
});

test("video frames require a verified supported source and include clip offsets", () => {
  const video = seedResources.find(row => row.provider === "youtube")!;
  const url = new URL(videoEmbed({ ...video, start_seconds: 15, end_seconds: 90 })!);
  assert.equal(url.hostname, "www.youtube-nocookie.com");
  assert.equal(url.searchParams.get("start"), "15");
  assert.equal(url.searchParams.get("end"), "90");
  assert.equal(videoEmbed({ ...video, verified_at: null }), null);
  assert.equal(videoEmbed(seedResources.find(row => row.provider === "bilibili")!), null);
});

test("bad URLs, missing results and throttled responses cannot verify a resource", async () => {
  const row = seedResources.find(item => item.provider === "youglish")! as Resource;
  const response = (status: number, html = "") => async (_input: RequestInfo | URL, init?: RequestInit) => {
    assert.equal(init?.redirect, "manual");
    return new Response(html, { status });
  };
  assert.equal((await checkResource(row, response(404))).status, "unavailable");
  assert.equal((await checkResource(row, response(429))).status, "unconfirmed");
  assert.equal((await checkResource(row, response(200, "No results found"))).status, "unavailable");
  const ok = await checkResource(row, response(200, "<main>Pronunciation examples</main>"));
  assert.equal(ok.status, "active");
  assert.ok(ok.verified_at);
});

test("MDBG verification never makes a scripted request", async () => {
  const row = seedResources.find(item => item.provider === "mdbg")!;
  let requests = 0;
  const checked = await checkResource(row, async () => {
    requests++;
    return new Response("Unexpected network request");
  });
  assert.equal(requests, 0);
  assert.equal(checked.status, "unconfirmed");
  assert.equal("verified_at" in checked, false);
});
