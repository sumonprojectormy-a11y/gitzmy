import { cats, type Product } from "./catalog";
// Category labels and use-case examples supplement the catalogue training data.
const intent: [RegExp, number][] = [
  [/projector screens?|skrin projektor|投影幕/, 24],
  [/projector lamps?|lampu projektor|投影灯/, 25],
  [/gaming laptop|laptops?|notebooks?|komputer riba|笔记本|游戏本/, 0],
  [/desktop|gaming pc|台式/, 1],
  [/monitors?|显示器/, 3],
  [/projectors?|projektor|投影|home cinema|home theatre/, 4],
  [/headphones?|headset|earbuds?|speakers?|耳机|音箱/, 5],
  [/phones?|telefon|手机/, 8],
  [/routers?|wifi router|路由器/, 10],
  [/printers?|pencetak|打印机/, 11],
  [/ssd|hard drive/, 12],
  [/tablets?|平板电脑/, 14],
  [/keyboards?|键盘/, 15],
  [/mouse|mice|tetikus|鼠标/, 16],
  [/graphics card|gpu|motherboard|显卡|主板/, 2],
];
const tokens = (s: string) =>
  s.toLowerCase().match(/[a-z0-9]+|[\u3400-\u9fff]/g) || [];
export function train(all: Product[]) {
  const freq = new Map<string, number>();
  const docs = all.map((p) => {
    const words = new Set(
      tokens(
        [
          p.name,
          p.brand,
          p.specs,
          p.description,
          ...(cats[p.cat] || []).slice(0, 3),
        ].join(" "),
      ),
    );
    for (const w of words) freq.set(w, (freq.get(w) || 0) + 1);
    return { p, words };
  });
  // Fit a smoothed naive Bayes category model on product labels. For open
  // queries, use the predicted category as a soft boost, never a hard filter.
  const groups = new Map<
    number,
    { counts: Map<string, number>; total: number }
  >();
  for (const { p, words } of docs) {
    const group = groups.get(p.cat) ?? {
      counts: new Map<string, number>(),
      total: 0,
    };
    for (const w of words) {
      group.counts.set(w, (group.counts.get(w) || 0) + 1);
      group.total++;
    }
    groups.set(p.cat, group);
  }
  function predict(terms: Set<string>) {
    let best = -Infinity,
      cat: number | undefined;
    for (const [id, { counts, total }] of groups) {
      let log = 0;
      for (const w of terms)
        log += Math.log(((counts.get(w) || 0) + 1) / (total + freq.size));
      if (log > best) {
        best = log;
        cat = id;
      }
    }
    return cat;
  }
  // TF-IDF cosine similarity with a category constraint and explicit price limits.
  const weight = (w: string) =>
    Math.log((1 + docs.length) / (1 + (freq.get(w) || 0))) + 1;
  const norm = (ws: Set<string>) =>
    Math.sqrt([...ws].reduce((n, w) => n + weight(w) ** 2, 0));
  const vectors = docs.map((d) => ({ ...d, length: norm(d.words) }));
  return (input: string) => {
    let q = input.toLowerCase().replace(/(\d),(?=\d{3})/g, "$1");
    const budget = q.match(
      /(?:rm|myr|under|below|within|bawah|bajet|budget|max|低于|预算|不超过)\s*(?:rm\s*)?(\d+(?:\.\d+)?)\s*(k\b)?|(\d+)\s*(?:令吉|以内|以下)/,
    );
    const cap = budget
      ? Number(budget[1] || budget[3]) * (budget[2] ? 1000 : 1)
      : Infinity;
    const strict = /\b(under|below|bawah)\b|低于/.test(q);
    if (budget) q = q.replace(budget[0], "");
    const category = intent.find(([r]) => r.test(q))?.[1];
    q = q
      .replace(/home cinema|home theatre|家庭影院/g, " cinema movie theatre ")
      .replace(/游戏|permainan/g, " gaming ")
      .replace(/pejabat|办公/g, " office ")
      .replace(/pelajar|学生/g, " student ")
      .replace(/wayarles|无线/g, " wireless ")
      .replace(/mudah alih|便携/g, " portable ");
    const terms = new Set(
      tokens(q).filter(
        (w) =>
          freq.has(w) &&
          ![
            "for",
            "a",
            "and",
            "to",
            "with",
            "the",
            "in",
            "i",
            "my",
            "is",
            "of",
            "on",
            "best",
            "want",
            "need",
            "untuk",
            "dan",
            "di",
            "的",
          ].includes(w),
      ),
    );
    const predicted = category ?? predict(terms);
    const len = norm(terms) || 1;
    const brands = [...new Set(all.map((p) => p.brand.toLowerCase()))].filter(
      (b) => b.length > 1 && tokens(b).length === 1 && terms.has(b),
    );
    const results = vectors
      .filter(
        ({ p }) =>
          (category === undefined || p.cat === category) &&
          (!brands.length || brands.includes(p.brand.toLowerCase())) &&
          (!budget ||
            (p.price > 0 && (strict ? p.price < cap : p.price <= cap))),
      )
      .map(({ p, words, length }) => {
        const matched = [...terms].filter((w) => words.has(w));
        const score =
          matched.reduce((s, w) => s + weight(w) ** 2, 0) / (len * length || 1);
        return { p, score: score * (p.cat === predicted ? 1.35 : 1), matched };
      })
      .filter((x) => x.score > 0 || category !== undefined)
      .sort(
        (a, b) =>
          b.score - a.score ||
          Number(b.p.stock > 0) - Number(a.p.stock > 0) ||
          a.p.price - b.p.price,
      );
    return { results, cap, category };
  };
}
