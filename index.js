const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());



function isValidEdge(str) {
  if (!str || typeof str !== 'string') return false;
  const s = str.trim();
  return /^[A-Z]->[A-Z]$/.test(s) && s[0] !== s[3];
}



function processData(data) {
  const invalid_entries = [];
  const duplicate_edges = [];
  const seen = new Set();

  const edges = [];

  
  for (let item of data) {
    const trimmed = (item || '').trim();

    if (!isValidEdge(trimmed)) {
      invalid_entries.push(item);
      continue;
    }

    if (seen.has(trimmed)) {
      if (!duplicate_edges.includes(trimmed)) {
        duplicate_edges.push(trimmed);
      }
      continue;
    }

    seen.add(trimmed);
    edges.push(trimmed);
  }

  

  const graph = {};
  const parentMap = {};
  const nodes = new Set();

  for (let edge of edges) {
    const [p, c] = edge.split('->');

    nodes.add(p);
    nodes.add(c);

    // Multi-parent rule: first parent wins
    if (parentMap[c]) continue;
    parentMap[c] = p;

    if (!graph[p]) graph[p] = [];
    graph[p].push(c);
  }

  

  const roots = [...nodes].filter(n => !parentMap[n]);

  

  const visitedGlobal = new Set();

  function detectCycle(node, visiting) {
    if (visiting.has(node)) return true;
    if (visitedGlobal.has(node)) return false;

    visiting.add(node);

    for (let child of (graph[node] || [])) {
      if (detectCycle(child, visiting)) return true;
    }

    visiting.delete(node);
    visitedGlobal.add(node);

    return false;
  }

  function buildTree(node) {
    const obj = {};
    for (let child of (graph[node] || [])) {
      obj[child] = buildTree(child);
    }
    return obj;
  }

  function getDepth(node) {
    if (!graph[node] || graph[node].length === 0) return 1;
    return 1 + Math.max(...graph[node].map(getDepth));
  }

  

  const hierarchies = [];
  let total_trees = 0;
  let total_cycles = 0;
  let maxDepth = 0;
  let largest_tree_root = "";

  const processed = new Set();

  function collectComponent(start, set) {
    if (set.has(start)) return;
    set.add(start);

    for (let child of (graph[start] || [])) {
      collectComponent(child, set);
    }

    for (let n of nodes) {
      if (graph[n]?.includes(start)) {
        collectComponent(n, set);
      }
    }
  }

  for (let node of nodes) {
    if (processed.has(node)) continue;

    const component = new Set();
    collectComponent(node, component);

    component.forEach(n => processed.add(n));

    
    let hasCycle = false;
    for (let n of component) {
      if (detectCycle(n, new Set())) {
        hasCycle = true;
        break;
      }
    }

    if (hasCycle) {
      total_cycles++;

      
      const root = [...component].sort()[0];

      hierarchies.push({
        root,
        tree: {},
        has_cycle: true
      });

    } else {
      
      let compRoots = [...component].filter(n => !parentMap[n]);
      let root = compRoots.length ? compRoots[0] : [...component].sort()[0];

      const tree = { [root]: buildTree(root) };
      const depth = getDepth(root);

      total_trees++;

      if (
        depth > maxDepth ||
        (depth === maxDepth && root < largest_tree_root)
      ) {
        maxDepth = depth;
        largest_tree_root = root;
      }

      hierarchies.push({
        root,
        tree,
        depth
      });
    }
  }

  return {
    invalid_entries,
    duplicate_edges,
    hierarchies,
    summary: {
      total_trees,
      total_cycles,
      largest_tree_root
    }
  };
}



app.post('/bfhl', (req, res) => {
  const { data } = req.body;

  const result = processData(data || []);

  res.json({
    user_id: "varun_01012000", // change this
    email_id: "your_email@srmist.edu.in", // change this
    college_roll_number: "YOUR_ROLL", // change this
    ...result
  });
});


const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});