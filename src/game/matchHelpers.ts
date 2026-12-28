import type { DrinkType, TargetKey, Tile } from '../types/game';

export const GRID_SIZE = 8;

export interface MatchCluster {
  cells: Array<{ r: number; c: number }>;
  type: DrinkType;
  maxHoriz: number;
  maxVert: number;
  hasIntersection: boolean;
  pivot: { r: number; c: number };
}

export interface RankedMove {
  a: { r: number; c: number };
  b: { r: number; c: number };
  score: number;
}

export function cellKey(r: number, c: number): string {
  return `${r},${c}`;
}

export function findMatchClusters(
  grid: Array<Array<Tile | null>>,
  preferredPivots: Array<{ r: number; c: number }> = []
): MatchCluster[] {
  interface Run {
    cells: Array<{ r: number; c: number }>;
    type: DrinkType;
    dir: 'h' | 'v';
  }

  const size = grid.length;
  const runs: Run[] = [];

  for (let r = 0; r < size; r++) {
    let c = 0;
    while (c < size) {
      const t = grid[r]?.[c];
      if (!t || t.iced || t.special === 'golden') {
        c++;
        continue;
      }
      let end = c + 1;
      while (
        end < size &&
        grid[r]?.[end] &&
        !grid[r][end]!.iced &&
        grid[r][end]!.special !== 'golden' &&
        grid[r][end]!.type === t.type
      ) {
        end++;
      }
      if (end - c >= 3) {
        const cells: Array<{ r: number; c: number }> = [];
        for (let k = c; k < end; k++) cells.push({ r, c: k });
        runs.push({ cells, type: t.type, dir: 'h' });
      }
      c = end;
    }
  }

  for (let c = 0; c < size; c++) {
    let r = 0;
    while (r < size) {
      const t = grid[r]?.[c];
      if (!t || t.iced || t.special === 'golden') {
        r++;
        continue;
      }
      let end = r + 1;
      while (
        end < size &&
        grid[end]?.[c] &&
        !grid[end][c]!.iced &&
        grid[end][c]!.special !== 'golden' &&
        grid[end][c]!.type === t.type
      ) {
        end++;
      }
      if (end - r >= 3) {
        const cells: Array<{ r: number; c: number }> = [];
        for (let k = r; k < end; k++) cells.push({ r: k, c });
        runs.push({ cells, type: t.type, dir: 'v' });
      }
      r = end;
    }
  }

  if (runs.length === 0) return [];

  const visited = new Array(runs.length).fill(false);
  const clusters: MatchCluster[] = [];

  for (let i = 0; i < runs.length; i++) {
    if (visited[i]) continue;
    visited[i] = true;
    const queue = [i];
    const groupRuns: Run[] = [runs[i]];
    const cellMap = new Map<string, { r: number; c: number }>();
    runs[i].cells.forEach((cell) => cellMap.set(cellKey(cell.r, cell.c), cell));

    while (queue.length > 0) {
      const idx = queue.shift()!;
      const current = runs[idx];
      for (let j = 0; j < runs.length; j++) {
        if (visited[j] || runs[j].type !== current.type) continue;
        const overlaps = runs[j].cells.some((cell) =>
          cellMap.has(cellKey(cell.r, cell.c))
        );
        if (overlaps) {
          visited[j] = true;
          queue.push(j);
          groupRuns.push(runs[j]);
          runs[j].cells.forEach((cell) =>
            cellMap.set(cellKey(cell.r, cell.c), cell)
          );
        }
      }
    }

    let maxHoriz = 0;
    let maxVert = 0;
    let hasH = false;
    let hasV = false;
    for (const run of groupRuns) {
      if (run.dir === 'h') {
        hasH = true;
        maxHoriz = Math.max(maxHoriz, run.cells.length);
      } else {
        hasV = true;
        maxVert = Math.max(maxVert, run.cells.length);
      }
    }

    const cells = Array.from(cellMap.values());
    let pivot = cells[Math.floor(cells.length / 2)];
    const prefMatch = preferredPivots.find((p) => cellMap.has(cellKey(p.r, p.c)));
    if (prefMatch) {
      pivot = prefMatch;
    } else if (hasH && hasV) {
      const hSet = new Set<string>();
      groupRuns
        .filter((gr) => gr.dir === 'h')
        .forEach((gr) => gr.cells.forEach((c) => hSet.add(cellKey(c.r, c.c))));
      const inter = groupRuns
        .filter((gr) => gr.dir === 'v')
        .flatMap((gr) => gr.cells)
        .find((c) => hSet.has(cellKey(c.r, c.c)));
      if (inter) pivot = inter;
    }

    clusters.push({
      cells,
      type: runs[i].type,
      maxHoriz,
      maxVert,
      hasIntersection: hasH && hasV,
      pivot,
    });
  }

  return clusters;
}

/**
 * Finds and ranks all valid moves, prioritizing special-creating matches
 * (Match-5 > L/T Bomb > Match-4 > Special+Special) and objective-progressing plays.
 */
export function rankValidMoves(
  grid: Array<Array<Tile | null>>,
  remainingTargets?: Partial<Record<TargetKey, number>>
): RankedMove[] {
  const size = grid.length;
  const moves: RankedMove[] = [];
  const dirs = [
    [0, 1],
    [1, 0],
  ];

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const a = grid[r]?.[c];
      if (!a || a.iced) continue;
      for (const [dr, dc] of dirs) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= size || nc >= size) continue;
        const b = grid[nr]?.[nc];
        if (!b || b.iced) continue;

        if (
          (a.special !== 'none' && b.special !== 'none') ||
          a.special === 'golden' ||
          b.special === 'golden'
        ) {
          const bothSpecial = a.special !== 'none' && b.special !== 'none';
          const score =
            a.special === 'golden' && b.special === 'golden'
              ? 140
              : bothSpecial
                ? 115
                : 92;
          moves.push({ a: { r, c }, b: { r: nr, c: nc }, score });
          continue;
        }

        if (a.type === b.type) continue;

        grid[r][c] = b;
        grid[nr][nc] = a;
        const clusters = findMatchClusters(grid);
        grid[r][c] = a;
        grid[nr][nc] = b;

        if (clusters.length > 0) {
          let score = 0;
          for (const cl of clusters) {
            if (cl.maxHoriz >= 5 || cl.maxVert >= 5) {
              score += 105;
            } else if (cl.hasIntersection) {
              score += 88;
            } else if (cl.maxHoriz === 4 || cl.maxVert === 4) {
              score += 72;
            } else {
              score += 30 + cl.cells.length * 2;
            }

            if (remainingTargets && (remainingTargets[cl.type] ?? 0) > 0) {
              score += 14;
            }

            // Bonus if adjacent to Frosted Ice
            for (const cell of cl.cells) {
              const adj = [
                [cell.r - 1, cell.c],
                [cell.r + 1, cell.c],
                [cell.r, cell.c - 1],
                [cell.r, cell.c + 1],
              ];
              for (const [ar, ac] of adj) {
                if (grid[ar]?.[ac]?.iced) {
                  score += 16;
                }
              }
            }
          }

          moves.push({ a: { r, c }, b: { r: nr, c: nc }, score });
        }
      }
    }
  }

  moves.sort((x, y) => y.score - x.score);
  return moves;
}

/** Quadratic Bezier interpolation for flying objective particles */
export function evalQuadBezier(
  t: number,
  x0: number,
  y0: number,
  cx: number,
  cy: number,
  x1: number,
  y1: number
): { x: number; y: number } {
  const u = 1 - t;
  return {
    x: u * u * x0 + 2 * u * t * cx + t * t * x1,
    y: u * u * y0 + 2 * u * t * cy + t * t * y1,
  };
}
