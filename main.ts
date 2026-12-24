// Boost-X Daily, 23 December 2026 edition.
// The scored entry is the set of X quote posts named in POSTS.json.
// This program only sanity-checks that list and mirrors it, unchanged,
// into the output folder, so repeated grader runs agree byte for byte.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const sourceDir = process.env.MAKEFUN_BOT_DIR ?? ".";
const targetDir = process.env.MAKEFUN_OUTPUT_DIR ?? "out";

function reject(why: string): never {
  console.error(`POSTS.json rejected: ${why}`);
  process.exit(1);
}

const bytes = readFileSync(join(sourceDir, "POSTS.json"));

let document: unknown;
try {
  document = JSON.parse(bytes.toString("utf8"));
} catch {
  reject("the file is not valid JSON");
}

const listed = (document as { posts?: unknown }).posts;
if (!Array.isArray(listed) || listed.length === 0 || listed.length > 4) {
  reject("expected between 1 and 4 post addresses");
}

const statusPattern =
  /^https:\/\/(?:www\.|mobile\.)?(?:x|twitter)\.com\/([A-Za-z0-9_]{1,15})\/status\/(\d{10,})$/;

const idsSeen = new Set<string>();
let onlyAuthor: string | undefined;

for (const item of listed) {
  if (typeof item !== "string") reject("every entry must be a string address");
  const found = statusPattern.exec(item);
  if (!found) reject(`not an X status address: ${item}`);
  const handle = found[1].toLowerCase();
  const statusId = found[2];
  if (handle === "makefunai") reject("our own posts only, never @makefunai's");
  if (/^0+$/.test(statusId)) reject("placeholder status id, not a real post");
  onlyAuthor ??= handle;
  if (handle !== onlyAuthor) reject("all posts must share one X account");
  if (idsSeen.has(statusId)) reject(`duplicate status id ${statusId}`);
  idsSeen.add(statusId);
}

mkdirSync(targetDir, { recursive: true });
writeFileSync(join(targetDir, "POSTS.json"), bytes);
