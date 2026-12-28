import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DRINK_TYPES,
  DRINKS,
  GOLDEN_BEAN_DATA_URI,
  GOLDEN_BEAN_SVG,
  ICE_ICON_DATA_URI,
  ICE_ICON_SVG,
} from '../data/drinks';
import {
  evalQuadBezier,
  findMatchClusters,
  rankValidMoves,
} from './matchHelpers';
import type { DrinkType, Tile } from '../types/game';

function makeGrid(rows: string[]): Array<Array<Tile | null>> {
  const map: Record<string, DrinkType> = {
    M: 'matcha',
    C: 'caramel',
    B: 'berry',
    K: 'coldbrew',
    P: 'pumpkin',
    V: 'vanilla',
  };
  let id = 1;
  return rows.map((line, r) =>
    line.split('').map((ch, c) => ({
      id: id++,
      type: map[ch] ?? 'matcha',
      special: 'none',
      row: r,
      col: c,
      iced: false,
    }))
  );
}

test('smart hint ranking prioritizes Match-4/5 and L-shape moves over plain Match-3', () => {
  // Row 0 has a potential Match-4 for Matcha by swapping (0,2) with (1,2)
  // Row 5 has a plain Match-3 for Berry by swapping (5,0) with (6,0)
  const grid = makeGrid([
    'MMCMMPVK',
    'CKMVPCBV',
    'PKVBCMKP',
    'VBPKMVPC',
    'KCPVBCMK',
    'CPBBVKMP',
    'BKMPCVPK',
    'VPBKCMKV',
  ]);

  assert.equal(findMatchClusters(grid).length, 0);
  const ranked = rankValidMoves(grid);
  assert.ok(ranked.length >= 2, 'should find multiple valid moves');

  const top = ranked[0];
  // Top move should be the Match-4 swap involving (0,2) and (1,2)
  const involvesMatch4 =
    (top.a.r === 0 && top.a.c === 2 && top.b.r === 1 && top.b.c === 2) ||
    (top.b.r === 0 && top.b.c === 2 && top.a.r === 1 && top.a.c === 2);
  assert.equal(involvesMatch4, true, 'top hint should prioritize Match-4 over Match-3');
  assert.ok(top.score >= 70);
});

test('all drink, golden bean, and ice SVGs have unique gradient IDs and valid data URIs', () => {
  const allSvgs = [
    ...DRINK_TYPES.map((t) => DRINKS[t].svg),
    GOLDEN_BEAN_SVG,
    ICE_ICON_SVG,
  ];
  const seenIds = new Set<string>();
  const idRegex = /\bid="([^"]+)"/g;

  for (const svg of allSvgs) {
    let match: RegExpExecArray | null;
    while ((match = idRegex.exec(svg)) !== null) {
      const id = match[1];
      assert.equal(seenIds.has(id), false, `Duplicate SVG id found: ${id}`);
      seenIds.add(id);
    }
  }

  for (const type of DRINK_TYPES) {
    assert.ok(DRINKS[type].dataUri.startsWith('data:image/svg+xml;charset=utf-8,'));
  }
  assert.ok(GOLDEN_BEAN_DATA_URI.startsWith('data:image/svg+xml;charset=utf-8,'));
  assert.ok(ICE_ICON_DATA_URI.startsWith('data:image/svg+xml;charset=utf-8,'));
});

test('quadratic Bezier evaluation hits exact start, midpoint lift, and destination', () => {
  const start = evalQuadBezier(0, 10, 20, 50, -30, 100, 40);
  assert.deepEqual(start, { x: 10, y: 20 });

  const end = evalQuadBezier(1, 10, 20, 50, -30, 100, 40);
  assert.deepEqual(end, { x: 100, y: 40 });

  const mid = evalQuadBezier(0.5, 10, 20, 50, -30, 100, 40);
  assert.equal(mid.y < 20, true, 'midpoint should arc upward toward control point');
});
