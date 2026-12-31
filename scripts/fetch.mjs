// カメラのキタムラ中古一覧（更新日順）を取得して data/items.json に新着を追加する
import { readFile, writeFile } from "node:fs/promises";

const LIST_URL =
  process.env.KITAMURA_URL ||
  "https://shop.kitamura.jp/ec/list?type=u&limit=40&page=1&sort=update_date";
const DATA_PATH = new URL("../data/items.json", import.meta.url);
const MAX_ITEMS = 500;

function htmlToLines(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, "\n")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
}

export function parseItems(html) {
  const items = [];
  const seen = new Set();
  const codeRe = /管理コード[：:]\s*([0-9]{10,})/g;
  let m;
  while ((m = codeRe.exec(html)) !== null) {
    const code = m[1];
    if (seen.has(code)) continue;
    seen.add(code);
    const before = html.slice(Math.max(0, m.index - 4000), m.index);
    const lines = htmlToLines(before);
    let price = "";
    let name = "";
    for (let i = lines.length - 1; i >= 0; i--) {
      if (!price && /[0-9,]+円/.test(lines[i])) price = lines[i];
      if (
        !name &&
        lines[i].length >= 6 &&
        !/円|管理コード|状態|プロメンテ|Sold Out|絞り込み|並び替え|表示件数|良品|美品|並品|難あり/.test(
          lines[i]
        ) &&
        !/^[A-C]{1,2}\s*\(/.test(lines[i])
      ) {
        name = lines[i];
      }
      if (price && name) break;
    }
    items.push({ code, name, price });
  }
  return items;
}

async function main() {
  const res = await fetch(LIST_URL, {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36",
      Accept:
        "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
      "Accept-Language": "ja,en-US;q=0.9,en;q=0.8",
      Referer: "https://shop.kitamura.jp/",
      "Sec-Ch-Ua": '"Chromium";v="126", "Google Chrome";v="126", "Not-A.Brand";v="99"',
      "Sec-Ch-Ua-Mobile": "?0",
      "Sec-Ch-Ua-Platform": '"Windows"',
      "Sec-Fetch-Dest": "document",
      "Sec-Fetch-Mode": "navigate",
      "Sec-Fetch-Site": "same-origin",
      "Upgrade-Insecure-Requests": "1",
    },
  });
  let html;
  if (res.ok) {
    html = await res.text();
  } else {
    console.log(`直接取得 HTTP ${res.status}、テキスト化サービス経由で再試行`);
    const readerUrl = "https://" + "r.jina.ai" + "/" + LIST_URL;
    const readerRes = await fetch(readerUrl, {
      headers: { Accept: "text/plain" },
    });
    if (!readerRes.ok) throw new Error(`HTTP ${res.status} / reader HTTP ${readerRes.status}`);
    html = await readerRes.text();
  }
  const fetched = parseItems(html);
  if (fetched.length === 0) {
    throw new Error("商品が読み取れませんでした（ページ形式が変わった可能性）");
  }

  let existing = [];
  try {
    existing = JSON.parse(await readFile(DATA_PATH, "utf8"));
  } catch {
    existing = [];
  }
  const known = new Set(existing.map((i) => i.code));
  const now = new Date().toISOString();
  const fresh = fetched
    .filter((i) => !known.has(i.code))
    .map((i) => ({ ...i, firstSeen: now }));

  const merged = [...fresh, ...existing].slice(0, MAX_ITEMS);
  await writeFile(DATA_PATH, JSON.stringify(merged, null, 2) + "\n");
  console.log(`取得 ${fetched.length}件 / 新着 ${fresh.length}件 / 合計 ${merged.length}件`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
