// server.js - zero-dependency API + static UI.  Run: node server.js  ->  http://localhost:3000
const http = require("http");
const fs = require("fs");
const path = require("path");
const { compare } = require("./knapsack");

const PORT = process.env.PORT || 3000;
const MAX_ITEMS = 200;
const MAX_BUDGET = 5_000_000;

function validate(body) {
  const budget = Number(body.budget);
  if (!Number.isInteger(budget) || budget < 0 || budget > MAX_BUDGET)
    throw new Error(`budget must be a whole number between 0 and ${MAX_BUDGET}`);
  const list = body.campaigns;
  if (!Array.isArray(list) || list.length === 0 || list.length > MAX_ITEMS)
    throw new Error(`campaigns must be a list of 1 to ${MAX_ITEMS} items`);
  const campaigns = list.map((c, i) => {
    const cost = Number(c.cost), value = Number(c.value);
    if (!Number.isInteger(cost) || cost < 1) throw new Error(`campaign ${i + 1}: cost must be a whole number of at least 1`);
    if (!Number.isFinite(value) || value < 0) throw new Error(`campaign ${i + 1}: value must be a number of 0 or more`);
    return { name: String(c.name || `Option ${i + 1}`), cost, value };
  });
  return { budget, campaigns };
}

function send(res, code, obj) {
  res.writeHead(code, { "Content-Type": "application/json" });
  res.end(JSON.stringify(obj));
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let data = "";
    req.on("data", (c) => { data += c; if (data.length > 1e6) req.destroy(); });
    req.on("end", () => { try { resolve(JSON.parse(data || "{}")); } catch { reject(new Error("body is not valid JSON")); } });
  });
}

const server = http.createServer(async (req, res) => {
  try {
    if (req.method === "POST" && req.url === "/optimize") {
      const { budget, campaigns } = validate(await readJson(req));
      const t = process.hrtime.bigint();
      const result = compare(campaigns, budget);
      result.dpMs = Number(process.hrtime.bigint() - t) / 1e6;
      return send(res, 200, { budget, ...result });
    }
    // Gap versus budget, used by the chart: POST /sweep {campaigns, budget, steps}
    if (req.method === "POST" && req.url === "/sweep") {
      const body = await readJson(req);
      const { budget, campaigns } = validate(body);
      const steps = Math.min(Math.max(Number(body.steps) || 40, 2), 100);
      const points = [];
      for (let k = 1; k <= steps; k++) {
        const b = Math.round((budget * k) / steps);
        const r = compare(campaigns, b);
        points.push({ budget: b, greedy: r.greedy.revenue, dp: r.dp.revenue, gap: r.revenueLostByGreedy });
      }
      return send(res, 200, { points });
    }
    if (req.method === "GET" && (req.url === "/" || req.url === "/index.html")) {
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      return res.end(fs.readFileSync(path.join(__dirname, "public", "index.html")));
    }
    if (req.method === "GET" && req.url === "/campaign-template.html") {
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      return res.end(fs.readFileSync(path.join(__dirname, "public", "campaign-template.html")));
    }
    if (req.method === "GET" && req.url === "/sample_campaigns.csv") {
      res.writeHead(200, { "Content-Type": "text/csv" });
      return res.end(fs.readFileSync(path.join(__dirname, "sample_campaigns.csv")));
    }
    send(res, 404, { error: "not found" });
  } catch (e) {
    send(res, 400, { error: e.message });
  }
});

if (require.main === module) server.listen(PORT, () => console.log(`Sponsorship planner running at http://localhost:${PORT}`));
module.exports = server;
