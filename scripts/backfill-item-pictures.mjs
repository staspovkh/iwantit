// One-off: give every saved wish our own picture (as server/utils/itemPicture.ts
// does on save): the source photo fitted into 800×800, background cut out
// unless the item keeps it, WebP in R2 at img.iwantit.com.ua, and the item's
// picture becomes [ours, source]. Safe to run again: done items are skipped,
// existing files are reused.
//
// node --env-file=.env scripts/backfill-item-pictures.mjs [--dry]
// needs SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY and the NUXT_R2_* variables

import { createHash } from "node:crypto";
import { AwsClient } from "aws4fetch";

const OWN = "https://img.iwantit.com.ua/";
const SITE = "https://iwantit.com.ua";
const SIZE = 800;
const dry = process.argv.includes("--dry");

const env = (name) => {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} is not set`);
  }
  return value;
};
const supabaseUrl = env("SUPABASE_URL").replace(/\/$/, "");
const serviceKey = env("SUPABASE_SERVICE_ROLE_KEY");
const r2 = new AwsClient({
  accessKeyId: env("NUXT_R2_ACCESS_KEY_ID"),
  secretAccessKey: env("NUXT_R2_SECRET_ACCESS_KEY"),
  service: "s3",
  region: "auto",
});
const bucket = `https://${env("NUXT_R2_ACCOUNT_ID")}.r2.cloudflarestorage.com/${process.env.NUXT_R2_BUCKET || "iwantit-pictures"}`;

const rest = (path, init = {}) =>
  fetch(`${supabaseUrl}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      "Content-Type": "application/json",
      ...init.headers,
    },
  });

const items = await (
  await rest("wishlist_item?select=id,picture,picture_remove_background")
).json();
const todo = items.filter((item) => {
  const first = item.picture?.[0];
  return (
    typeof first === "string" &&
    /^https?:\/\//i.test(first) &&
    !first.startsWith(OWN)
  );
});
console.log(
  `${items.length} items, ${todo.length} to do${dry ? " (dry run)" : ""}`,
);
if (dry) {
  process.exit(0);
}

let done = 0;
let failed = 0;
const work = async (item) => {
  const source = item.picture[0];
  const cutOut = Boolean(item.picture_remove_background);
  const key = `items/${createHash("sha256")
    .update(`${cutOut ? "cut" : "photo"}:${source}`)
    .digest("hex")
    .slice(0, 40)}.webp`;
  try {
    if (!(await r2.fetch(`${bucket}/${key}`, { method: "HEAD" })).ok) {
      const options = [
        `w=${SIZE}`,
        `h=${SIZE}`,
        "fit=contain",
        "f=webp",
        "q=85",
        ...(cutOut ? ["segment=foreground"] : []),
      ].join(",");
      const image = await fetch(`${SITE}/cdn-cgi/image/${options}/${source}`, {
        headers: { Accept: "image/webp" },
        signal: AbortSignal.timeout(20_000),
      });
      if (
        !image.ok ||
        !(image.headers.get("content-type") ?? "").startsWith("image/webp")
      ) {
        throw new Error(`transform ${image.status}`);
      }
      const put = await r2.fetch(`${bucket}/${key}`, {
        method: "PUT",
        body: await image.arrayBuffer(),
        headers: {
          "Content-Type": "image/webp",
          "Cache-Control": "public, max-age=31536000, immutable",
        },
      });
      if (!put.ok) {
        throw new Error(`R2 ${put.status}`);
      }
    }
    const update = await rest(`wishlist_item?id=eq.${item.id}`, {
      method: "PATCH",
      body: JSON.stringify({ picture: [`${OWN}${key}`, ...item.picture] }),
    });
    if (!update.ok) {
      throw new Error(`update ${update.status}`);
    }
    done++;
  } catch (err) {
    failed++;
    console.log(`✗ ${item.id} ${source.slice(0, 80)}: ${err.message}`);
  }
};

// A few at a time: the shops and Cloudflare stay comfortable
const queue = [...todo];
await Promise.all(
  Array.from({ length: 4 }, async () => {
    while (queue.length) {
      await work(queue.shift());
    }
  }),
);
console.log(`done ${done}, failed ${failed}`);
