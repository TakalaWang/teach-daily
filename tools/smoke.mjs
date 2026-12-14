import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { setTimeout as wait } from "node:timers/promises";

const origin = "https://teach.takalawang.dev";
async function get(path) {
  const response = await fetch(origin + path, {
    signal: AbortSignal.timeout(20000),
  });
  assert.equal(response.status, 200, path);
  return response;
}

const html = await readFile("dist/index.html", "utf8");
const explanations = await readFile("dist/explanations.json");
const bank = await readFile("dist/bank.json");
for (let i = 0; i < 6; i++) {
  try {
    const live = await (await get("/")).text();
    const script = html.match(/src="(\/assets\/[^"]+\.js)"/)[1];
    assert(live.includes(script), "Production bundle has not updated yet");
    assert(live.includes(`rel="canonical" href="${origin}/"`));
    const sitemap = await (await get("/sitemap.xml")).text();
    assert(sitemap.includes(`<loc>${origin}/</loc>`));
    const robots = await (await get("/robots.txt")).text();
    assert(robots.includes(`Sitemap: ${origin}/sitemap.xml`));
    await get(script);
    const manifest = await (await get("/manifest.webmanifest")).json();
    assert.equal(manifest.display, "standalone");
    for (const icon of manifest.icons) await get(icon.src);
    const worker = await (await get("/sw.js")).text();
    assert(
      worker.includes(script.slice(1)) &&
        worker.includes("bank.json") &&
        worker.includes("explanations.json"),
      "PWA cache does not match the release",
    );
    assert(
      bank.equals(Buffer.from(await (await get("/bank.json")).arrayBuffer())),
      "Question bank differs",
    );
    assert(
      explanations.equals(
        Buffer.from(await (await get("/explanations.json")).arrayBuffer()),
      ),
      "Explanations differ",
    );
    assert.equal((await (await get("/api/account")).json()).user, "");
    assert.match(
      (await (await get("/api/auth/config")).json()).client,
      /\.apps\.googleusercontent\.com$/,
    );
    console.log("Verified", origin, script);
    break;
  } catch (error) {
    if (i === 5) throw error;
    await wait(5000);
  }
}
