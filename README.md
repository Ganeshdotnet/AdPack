  # Fest Sponsorship Planner (AdPack)

Greedy vs 0/1 knapsack DP for choosing college fest sponsorship options within a budget.
Zero dependencies: you only need Node.js 16+ (https://nodejs.org).

## Run it
    node knapsack.js      # terminal test: Budget 10, A(6,10) B(5,6) C(5,6) -> greedy 10, DP 12
    node benchmark.js     # 10/20/30 random campaigns + budget scaling (O(n*W))
    node server.js        # web app at http://localhost:3000

## Files
- knapsack.js        greedy() and dp() with backtracking, compare()
- server.js          POST /optimize, POST /sweep (chart data), serves the UI
- benchmark.js       divergence benchmark and runtime scaling
- public/index.html  UI: table, budget, what-if slider, result cards, badge, chart, CSV upload
- sample_campaigns.csv  CSV format: name,cost,value

## API
POST /optimize  {"budget":10,"campaigns":[{"name":"A","cost":6,"value":10}, ...]}
-> {greedy:{selected,revenue,budgetUsed}, dp:{...}, revenueLostByGreedy, revenueLostPercent, dpMs}

Costs must be whole numbers (use units like Rs 1,000). The DP table is n x budget.
