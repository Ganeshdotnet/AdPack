// knapsack.js - greedy vs 0/1 knapsack DP for sponsorship selection.
// Each item: { name, cost, value }  (cost = integer weight, value = expected return)

function pack(selected) {
  return {
    selected,
    revenue: selected.reduce((s, x) => s + x.value, 0),
    budgetUsed: selected.reduce((s, x) => s + x.cost, 0),
  };
}

// Greedy: sort by value/cost ratio, take whatever still fits. O(n log n).
function greedy(items, budget) {
  const order = [...items].sort((a, b) => b.value / b.cost - a.value / a.cost);
  const selected = [];
  let used = 0;
  for (const it of order) {
    if (used + it.cost <= budget) {
      selected.push(it);
      used += it.cost;
    }
  }
  return pack(selected);
}

// DP: best[w] = max revenue with budget w. keep[i][w] remembers choices so we can
// backtrack the chosen items. Time O(n*W), memory O(n*W) bytes for keep.
function dp(items, budget) {
  const n = items.length;
  const best = new Float64Array(budget + 1);
  const keep = items.map(() => new Uint8Array(budget + 1));
  for (let i = 0; i < n; i++) {
    const { cost, value } = items[i];
    for (let w = budget; w >= cost; w--) {
      const candidate = best[w - cost] + value;
      if (candidate > best[w]) {
        best[w] = candidate;
        keep[i][w] = 1;
      }
    }
  }
  const selected = [];
  let w = budget;
  for (let i = n - 1; i >= 0; i--) {
    if (keep[i][w]) {
      selected.push(items[i]);
      w -= items[i].cost;
    }
  }
  return pack(selected.reverse());
}

function compare(items, budget) {
  const g = greedy(items, budget);
  const d = dp(items, budget);
  const lost = d.revenue - g.revenue;
  return {
    greedy: g,
    dp: d,
    revenueLostByGreedy: lost,
    revenueLostPercent: d.revenue ? (lost / d.revenue) * 100 : 0,
  };
}

module.exports = { greedy, dp, compare };

// Terminal test: node knapsack.js
if (require.main === module) {
  const items = [
    { name: "A", cost: 6, value: 10 },
    { name: "B", cost: 5, value: 6 },
    { name: "C", cost: 5, value: 6 },
  ];
  const r = compare(items, 10);
  const names = (x) => x.selected.map((s) => s.name).join(",");
  console.log("Budget 10 with A(6,10), B(5,6), C(5,6)");
  console.log(`Greedy: ${r.greedy.revenue} [${names(r.greedy)}]`);
  console.log(`DP:     ${r.dp.revenue} [${names(r.dp)}]`);
  const ok = r.greedy.revenue === 10 && r.dp.revenue === 12;
  console.log(ok ? "PASS: greedy 10, DP 12" : "FAIL");
  process.exit(ok ? 0 : 1);
}
