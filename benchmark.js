// benchmark.js - random campaigns where greedy and DP diverge, then budget scaling.
const { greedy, dp } = require("./knapsack");

function rng(seed) { // mulberry32, so results are repeatable
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randomItems(n, rand) {
  return Array.from({ length: n }, (_, i) => {
    const cost = 5 + Math.floor(rand() * 56);
    const value = Math.round(cost * (0.8 + rand() * 1.2) + rand() * 10);
    return { name: "C" + (i + 1), cost, value };
  });
}

function timeIt(fn) {
  const t = process.hrtime.bigint();
  const out = fn();
  return { out, ms: Number(process.hrtime.bigint() - t) / 1e6 };
}

console.log("Part 1: random campaigns where greedy and DP diverge (budget = 40% of total cost)\n");
console.log("n   budget  greedy   dp    gap   gap%    DP ms   seed");
for (const n of [10, 20, 30]) {
  for (let seed = 1; ; seed++) {
    const rand = rng(seed * 1000 + n);
    const items = randomItems(n, rand);
    const budget = Math.floor(items.reduce((s, x) => s + x.cost, 0) * 0.4);
    const g = greedy(items, budget);
    const { out: d, ms } = timeIt(() => dp(items, budget));
    if (d.revenue > g.revenue) {
      const gap = d.revenue - g.revenue;
      console.log(
        `${String(n).padEnd(4)}${String(budget).padEnd(8)}${String(g.revenue).padEnd(9)}${String(d.revenue).padEnd(6)}${String(gap).padEnd(6)}${((gap / d.revenue) * 100).toFixed(2).padEnd(8)}${ms.toFixed(3).padEnd(8)}${seed}`
      );
      break;
    }
  }
}

console.log("\nPart 2: DP runtime as budget W grows (n = 30 fixed) -> O(n*W)\n");
console.log("W          DP ms      ms per 1000 W");
const items30 = randomItems(30, rng(42));
for (let k = 0; k < 5; k++) dp(items30, 20000); // JIT warm-up
for (const W of [1e3, 1e4, 1e5, 1e6, 5e6]) {
  dp(items30, W); // warm-up run
  const ms = Math.min(...[1, 2, 3].map(() => timeIt(() => dp(items30, W)).ms)); // best of 3
  console.log(`${String(W).padEnd(11)}${ms.toFixed(2).padEnd(11)}${((ms / W) * 1000).toFixed(4)}`);
}
console.log("\nRuntime grows roughly linearly with W (and with n): the O(n*W) cost.");
