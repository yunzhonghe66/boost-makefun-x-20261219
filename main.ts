// Validates POSTS.json and hands it to the grader.
//
// The bounty entry is a short list of X post links. This program reads
// that list from the bot directory, checks its shape, and copies it into
// the output directory untouched when everything looks right.

import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const botDir = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const source = join(botDir, 'POSTS.json');

function fail(message: string): never {
  console.error(`POSTS.json rejected: ${message}`);
  process.exit(1);
}

let data: unknown;
try {
  data = JSON.parse(readFileSync(source, 'utf8'));
} catch (error) {
  fail(`cannot parse ${source} (${(error as Error).message})`);
}

const posts = (data as { posts?: unknown }).posts;
if (!Array.isArray(posts)) fail('"posts" must be an array');
if (posts.length < 1 || posts.length > 4) {
  fail(`expected 1 to 4 posts, found ${posts.length}`);
}

const pattern = /^https:\/\/x\.com\/[A-Za-z0-9_]+\/status\/\d+$/;
const seen = new Set<string>();
let account: string | null = null;

for (const [index, post] of posts.entries()) {
  if (typeof post !== 'string' || !pattern.test(post)) {
    fail(`posts[${index}] is not an X post URL: ${String(post)}`);
  }
  if (seen.has(post)) fail(`posts[${index}] duplicates an earlier post: ${post}`);
  seen.add(post);

  const handle = post.split('/')[3].toLowerCase();
  if (account === null) account = handle;
  else if (handle !== account) {
    fail(`posts[${index}] is from @${handle}, but earlier posts are from @${account}`);
  }
}

mkdirSync(outputDir, { recursive: true });
copyFileSync(source, join(outputDir, 'POSTS.json'));
console.log(`accepted ${posts.length} post(s) from @${account}`);
