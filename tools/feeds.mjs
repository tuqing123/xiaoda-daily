const sections = ["\u5168\u90E8", "AI \u4EA4\u901A", "\u5927\u6A21\u578B", "\u667A\u80FD\u4F53", "\u5177\u8EAB\u667A\u80FD", "\u7B97\u529B\u82AF\u7247", "\u884C\u4E1A\u5E94\u7528", "\u653F\u7B56\u4E0E\u6CBB\u7406"];
function day(t) {
  return new Date(t + 288e5).toISOString().slice(0, 10);
}
const questions = [
  "",
  "\u8FD9\u9879\u8FDB\u5C55\u9002\u5408\u54EA\u4E9B\u8DEF\u6BB5\uFF1F\u73B0\u6709\u8DEF\u4FA7\u8BBE\u5907\u80FD\u63D0\u4F9B\u6240\u9700\u7684\u6570\u636E\u5417\uFF1F",
  "\u5982\u679C\u6362\u6210\u6536\u8D39\u653F\u7B56\u95EE\u7B54\u548C\u4E8B\u6545\u62A5\u544A\uFF0C\u56DE\u7B54\u7684\u51C6\u786E\u7387\u548C\u63A8\u7406\u6210\u672C\u4F1A\u600E\u6837\u53D8\u5316\uFF1F",
  "\u54EA\u4E9B\u64CD\u4F5C\u53EF\u4EE5\u4EA4\u7ED9\u667A\u80FD\u4F53\uFF0C\u54EA\u4E9B\u6B65\u9AA4\u4ECD\u8981\u503C\u73ED\u5458\u786E\u8BA4\uFF1F",
  "\u653E\u5230\u96A7\u9053\u6216\u6536\u8D39\u7AD9\u73B0\u573A\uFF0C\u591C\u95F4\u3001\u96E8\u96FE\u548C\u65AD\u7F51\u4F1A\u600E\u6837\u5F71\u54CD\u4F5C\u4E1A\uFF1F",
  "\u628A\u540C\u4E00\u6BB5\u8DEF\u4FA7\u89C6\u9891\u4EA4\u7ED9\u8FD9\u5957\u786C\u4EF6\u5904\u7406\uFF0C\u6BCF\u8DEF\u5EF6\u8FDF\u3001\u529F\u8017\u548C\u6210\u672C\u4F1A\u600E\u6837\u53D8\u5316\uFF1F",
  "\u5982\u679C\u9009\u4E00\u4E2A\u4EA4\u901A\u4E1A\u52A1\u8BD5\u70B9\uFF0C\u4EC0\u4E48\u6307\u6807\u80FD\u8BF4\u660E\u5B83\u786E\u5B9E\u8282\u7701\u4E86\u4EBA\u5DE5\uFF1F",
  "\u5BF9\u7167\u73B0\u6709\u6570\u636E\u91C7\u96C6\u3001\u6743\u9650\u548C\u7559\u75D5\u6D41\u7A0B\uFF0C\u54EA\u4E2A\u73AF\u8282\u9700\u8981\u5148\u590D\u6838\uFF1F"
];
const feeds = [
  ["\u4EA4\u901A\u8FD0\u8F93\u90E8", "https://www.mot.gov.cn/", "\u56FD\u5185", 1],
  ["IT\u4E4B\u5BB6", "https://www.ithome.com/rss/", "\u56FD\u5185", 0],
  ["\u91CF\u5B50\u4F4D", "https://www.qbitai.com/feed", "\u56FD\u5185", 2],
  ["36\u6C2A", "https://www.36kr.com/feed", "\u56FD\u5185", 0],
  ["InfoQ \u4E2D\u6587\u7AD9", "https://www.infoq.cn/feed", "\u56FD\u5185", 0],
  ["Waymo", "https://waymo.com/blog/rss.xml", "\u6D77\u5916", 1],
  ["OpenAI", "https://openai.com/news/rss.xml", "\u6D77\u5916", 2],
  ["Google DeepMind", "https://deepmind.google/blog/rss.xml", "\u6D77\u5916", 2],
  ["NVIDIA", "https://blogs.nvidia.com/feed/", "\u6D77\u5916", 5],
  ["TechCrunch", "https://techcrunch.com/category/transportation/feed/", "\u6D77\u5916", 0],
  ["TechCrunch AI", "https://techcrunch.com/category/artificial-intelligence/feed/", "\u6D77\u5916", 6],
  ["Google AI", "https://blog.google/technology/ai/rss/", "\u6D77\u5916", 6],
  ["MIT News", "https://news.mit.edu/rss/topic/artificial-intelligence2", "\u6D77\u5916", 0]
];
function categorize(t, base) {
  if (/自动驾驶|无人驾驶|智能驾驶|辅助驾驶|智驾|智慧交通|智慧高速|车路|车联网|智能网联|智慧公路|智慧物流|路网监测|高速公路|交通大模型|公路.*监测|robotaxi|waymo|autonomous (driv|vehicle|truck)|self.driving|driverless|cybercab|traffic prediction/i.test(t) || base === 1) return 1;
  if (/机器人|机械臂|具身|人形|robotic|humanoid|\brobot\b/i.test(t)) return 4;
  if (/算力|GPU|半导体|芯片|加速卡|推理卡|semiconductor|chip\b|data cent(er|re)|accelerator/i.test(t)) return 5;
  if (/监管|治理|隐私|立法|安全|版权|合规|法规|法案|policy|regulat|safety|privacy|copyright|lawsuit|governance/i.test(t)) return 7;
  if (/智能体|agent|MCP|Claude Code|Codex|Copilot|工作流/i.test(t)) return 3;
  if (/医疗|金融|教育|工业|视频生成|制药|动画|film|animation|health|financial|manufactur|education|medical/i.test(t)) return 6;
  if (/大模型|多模态|推理|模型|OpenAI|ChatGPT|Gemini|Claude|DeepSeek|千问|豆包|Qwen|LLM|GPT-|model\b/i.test(t)) return 2;
  return base || 6;
}
function cover(t, cat) {
  if (cat === 1) return /无人|智驾|车企|驾驶|Waymo|robotaxi|Uber|Tesla|Lucid|autonomous|driverless/i.test(t) ? 1 : /桥|隧|边坡/.test(t) ? 9 : 6;
  if (/openai|chatgpt|gpt-/i.test(t)) return 0;
  if (/Gemini|DeepMind|Google AI/i.test(t)) return 4;
  return [8, 6, 8, 5, 2, 3, 8, 7][cat];
}
const entity = { amp: "&", quot: '"', apos: "'", lt: "<", gt: ">", nbsp: " ", hellip: "\u2026", rsquo: "\u2019", lsquo: "\u2018", ldquo: "\u201C", rdquo: "\u201D", mdash: "\u2014" };
function clean(s) {
  return s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/&(#x?[\da-f]+|\w+);/gi, (all, k) => {
    const n = k[1] === "x" ? parseInt(k.slice(2), 16) : Number(k.slice(1));
    return k[0] === "#" && n >= 0 && n <= 1114111 ? String.fromCodePoint(n) : entity[k] ?? all;
  }).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}
function tag(block, key) {
  return clean(block.match(new RegExp("<" + key + "(?:\\s[^>]*)?>([\\s\\S]*?)</" + key + ">", "i"))?.[1] || "");
}
function clip(s) {
  const size = /[\u4e00-\u9fff]/.test(s) ? 134 : 260;
  if (s.length <= size) return s;
  const p = s.slice(0, size);
  const end = Math.max(p.lastIndexOf("\u3002"), p.lastIndexOf(". "));
  return end > size * 0.4 ? p.slice(0, end + 1) : p + "\u2026";
}
function parse(xml, f, now) {
  const [source, home, region, base] = f, stories = [];
  function add(title, desc, href, time) {
    if (!title || !href || !time || time > now + 12e4 || now - time > 30 * 864e5) return;
    if (/抽奖|优惠|京东|红包|特价|直降|优惠券|广告|top deals|giveaway|sponsored|AI 时代面试|cryptanalysis|密码告危/i.test(title)) return;
    if (!base && !/AI\b|人工智能|智能体|机器人|具身|自动驾驶|智驾|车联网|智慧交通|大模型|LLM|机器学习|算力|GPU|OpenAI|ChatGPT|Google DeepMind|GPT-|Gemini|Claude|DeepSeek|千问|豆包|Qwen|NVIDIA|MCP|robotaxi|cybercab|autonomous|waymo|self.driving|driverless|machine learning|neural network/i.test(title)) return;
    let url;
    try {
      url = new URL(href, home);
    } catch {
      return;
    }
    if (!["https:", "http:"].includes(url.protocol)) return;
    for (const key of [...url.searchParams.keys()]) if (key.startsWith("utm_")) url.searchParams.delete(key);
    const cat = categorize(title, base);
    desc = desc.replace(/^IT之家\s*\d+\s*月\s*\d+\s*日消息[，, ]*/, "").replace(/点击查看原文>?/g, "").trim();
    if (desc === title) desc = "";
    stories.push({ title: title.slice(0, 190), desc: clip(desc), url: url.href, source, time, cat, region, pic: cover(title + " " + source, cat) });
  }
  if (source === "\u4EA4\u901A\u8FD0\u8F93\u90E8") {
    for (const m of xml.matchAll(/<a\b[^>]*?href\s*=\s*["']([^"']+)["']([^>]*)>([\s\S]{1,560}?)<\/a>/gi)) {
      const title = clean(m[2].match(/title=["']([^"']+)/)?.[1] || m[3]);
      if (!/智能|智慧|数字化|自动驾驶|监测|车路|大数据|无人|北斗|人工智能|新技术|机器人|物联网|预警系统/.test(title)) continue;
      const dt = m[1].match(/t(\d{4})(\d{2})(\d{2})_/);
      if (dt) add(title, "", m[1], Date.parse(dt[1] + "-" + dt[2] + "-" + dt[3] + "T00:00:00+08:00"));
    }
  } else for (const block of xml.split(/<item(?:\s[^>]*)?>/i).slice(1, 46)) {
    add(tag(block, "title"), tag(block, "description"), tag(block, "link"), Date.parse(tag(block, "pubDate").replace(/\s{2,}/g, " ")));
  }
  return stories;
}
function rank(all, now) {
  const seen = /* @__PURE__ */ new Set(), urls = /* @__PURE__ */ new Set(), out = [];
  const score = (a) => (a.weight || 0) + a.time / 864e5 + (a.cat === 1 ? 2 : 0) + (a.desc ? 1 : 0) + (/Waymo|OpenAI|DeepMind|交通运输部|NVIDIA/.test(a.source) ? 1 : 0) + (/[\u4e00-\u9fff]/.test(a.title) ? 0.6 : 0);
  for (const a of all.filter((a2) => a2.time <= now + 12e4 && now - a2.time < 30 * 864e5).sort((a2, b) => score(b) - score(a2))) {
    const key = a.title.toLowerCase().replace(/[\s\p{P}]/gu, "").slice(0, 38);
    if (seen.has(key) || urls.has(a.url)) continue;
    seen.add(key);
    urls.add(a.url);
    out.push(a);
  }
  const counts = {};
  return out.filter((a) => (counts[a.source] = (counts[a.source] || 0) + 1) <= 18).slice(0, 120);
}
export {
  cover,
  day,
  feeds,
  parse,
  questions,
  rank,
  sections
};
