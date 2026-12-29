import { layoutGraph, type GraphNode } from "./layout.ts";

export interface Point {
  col: number;
  row: number;
}

export interface RoutedEdge {
  from: string;
  to: string;
  /** Every column the line passes through, both ends included. */
  points: Point[];
}

/**
 * Lays out the graph, then gives long lines their own lane. A line that skips columns would run
 * behind the cards in between, so each skipped column gets an invisible placeholder node and the
 * layout runs again with those included.
 */
export function routeGraph(nodes: GraphNode[]) {
  const first = layoutGraph(nodes);
  const placeholders: GraphNode[] = [];
  const chains = first.edges.map(({ from, to }) => {
    const chain = [from];
    const gap = first.position.get(to)!.col - first.position.get(from)!.col;
    for (let i = 1; i < gap; i++) {
      const id = `lane:${from}>${to}:${i}`;
      placeholders.push({ id, name: id, upstream: [chain.at(-1)!] });
      chain.push(id);
    }
    chain.push(to);
    return { from, to, chain };
  });

  const rewired = nodes.map((n) => ({
    ...n,
    upstream: chains.filter((c) => c.to === n.id).map((c) => c.chain.at(-2)!),
  }));
  const { position, columns } = layoutGraph([...rewired, ...placeholders]);
  const rows = Math.max(0, ...columns.map((c) => c.length));

  // Center short columns against the tallest one.
  const place = (id: string): Point => {
    const { col, row } = position.get(id)!;
    return { col, row: row + (rows - columns[col]!.length) / 2 };
  };

  return {
    columns: columns.length,
    rows,
    nodes: new Map(nodes.map((n) => [n.id, place(n.id)])),
    edges: chains.map(({ from, to, chain }): RoutedEdge => ({ from, to, points: chain.map(place) })),
  };
}

/** Everything connected to `id` by following lines one way, upstream or downstream, plus itself. */
export function related(nodes: GraphNode[], id: string): Set<string> {
  const upstream = new Map(nodes.map((n) => [n.id, n.upstream]));
  const downstream = new Map(nodes.map((n) => [n.id, nodes.filter((o) => o.upstream.includes(n.id)).map((o) => o.id)]));
  const seen = new Set([id]);
  for (const next of [upstream, downstream]) {
    const queue = [id];
    while (queue.length) {
      for (const other of next.get(queue.pop()!) ?? []) {
        if (!seen.has(other)) {
          seen.add(other);
          queue.push(other);
        }
      }
    }
  }
  return seen;
}
