// A store's stockpile, Stronghold-style: the floor of the warehouse (or the granary, or the armory) is a
// grid of squares, each kind of goods with its own place. Goods pile up on them as the stock grows — logs
// stacked, granite in blocks, ores and coal in heaps, the precious things in chests, wool in bales; in the
// granary fish in barrels, apples heaped, mutton in crates; in the armory weapons stood in racks, bars in
// stacks, gunpowder in kegs — a square filling before the next is started, so a full store is a floor
// covered end to end. Seen when the store is tapped (the building is then drawn see-through,
// GameSceneCanvas). Drawn live (the stock changes often), in steps so ordinary ticks don't redraw it.
import { memo } from 'react';
import { Group, Path } from '@shopify/react-native-skia';
import { ITEM_IDS, type ItemId } from '../../game/items';
import { RESOURCE_INFO, type Resource } from '../../game/resources';
import { iso, type Plot } from '../GameSceneLayout';
import { useSvgPaths } from '../skiaPaths';
import { poly, seg, type P } from './shapes';

/** Squares of the yard each resource gets: a resource at capacity fills both. */
export const SLOTS_PER_RESOURCE = 2;
/** A square's look changes in this many steps as it fills. */
export const STACK_STEPS = 8;
// The whole floor of the plot, inside the walls (buildingArt draws the stores 0.15 in from their edges).
const MARGIN = 0.15;
/** How a store's floor is cut into `slots` squares: six across the warehouse's wide floor, a near-square grid on a small one. */
function floorOf(plot: Plot, slots: number) {
  const columns = plot.w >= 5 ? 6 : Math.max(1, Math.ceil(Math.sqrt(slots)));
  const rows = Math.max(1, Math.ceil(slots / columns));
  return { columns, rows, w: (plot.w - 2 * MARGIN) / columns, d: (plot.d - 2 * MARGIN) / rows };
}
type Floor = ReturnType<typeof floorOf>;
/** How a store's floor is cut (for previews and tests). */
export const floorFor = floorOf;
const GROUND = 'rgba(96, 78, 52, 0.55)';
const GROUND_LINE = 'rgba(236, 222, 180, 0.35)';

type Look = 'logs' | 'blocks' | 'heap' | 'chest' | 'bale' | 'barrel' | 'rack';
/** One kind of goods on a stockpile: how it's stacked and its colours (for chests, barrels and racks, `color` is what's in them). */
export type Good = { look: Look; color: string; dark: string; light: string };
const LOOKS: Partial<Record<Resource, Look>> = { wood: 'logs', granite: 'blocks', wool: 'bale', gold: 'chest', silver: 'chest', diamond: 'chest', emerald: 'chest', mithril: 'chest', fish: 'barrel', mutton: 'chest' };
/** The warehouse's and granary's goods: each resource in its look and colours. */
export const resourceGoods = (resources: readonly Resource[]): Good[] =>
  resources.map((resource) => ({ look: LOOKS[resource] ?? 'heap', color: RESOURCE_INFO[resource].color, dark: RESOURCE_INFO[resource].dark, light: RESOURCE_INFO[resource].light }));
/** The armory's goods, in ITEM_IDS order: weapons in racks, bars stacked, gunpowder in kegs, the precious things in chests. */
const ITEM_GOODS: Record<ItemId, Good> = {
  steel: { look: 'blocks', color: '#8f949c', dark: '#5f646c', light: '#c9ccd2' },
  bronze: { look: 'blocks', color: '#b07a3a', dark: '#7a5226', light: '#d9a55e' },
  silverwork: { look: 'chest', color: '#dfe3ea', dark: '#9aa0a8', light: '#ffffff' },
  gunpowder: { look: 'barrel', color: '#3a3632', dark: '#24211e', light: '#5a554e' },
  bomb: { look: 'heap', color: '#3a3d44', dark: '#24262b', light: '#5a5e66' },
  burner: { look: 'chest', color: '#c9783a', dark: '#8a4f24', light: '#e8a05e' },
  tack: { look: 'bale', color: '#b8955a', dark: '#8a6c3c', light: '#d6b47a' },
  gemLure: { look: 'chest', color: '#4fb07a', dark: '#2f7a4f', light: '#8fdcae' },
  mithrilBar: { look: 'blocks', color: '#a8c4d8', dark: '#7290a8', light: '#d8ecf8' },
  pike: { look: 'rack', color: '#c9ccd2', dark: '#5f646c', light: '#f4f6f8' },
  crossbow: { look: 'rack', color: '#8c6a3c', dark: '#5e4630', light: '#c9ccd2' },
  sword: { look: 'rack', color: '#dfe3ea', dark: '#8f949c', light: '#e2b84f' },
  blessedStaff: { look: 'rack', color: '#e2b84f', dark: '#a8842f', light: '#fff2b0' },
  balloonRig: { look: 'bale', color: '#b8483a', dark: '#8a3328', light: '#e07a6a' },
  lance: { look: 'rack', color: '#b8483a', dark: '#8c6a3c', light: '#c9ccd2' },
  harness: { look: 'chest', color: '#9a7a32', dark: '#6e5424', light: '#c9a34a' },
  mithrilPlate: { look: 'chest', color: '#a8c4d8', dark: '#7290a8', light: '#d8ecf8' },
  relic: { look: 'chest', color: '#e2b84f', dark: '#a8842f', light: '#fff2b0' },
};
export const ARMORY_GOODS: Good[] = ITEM_IDS.map((item) => ITEM_GOODS[item]);
/** How many of one item fill its square in the armory (the armory has no cap; this is only the picture's scale). */
export const ARMORY_FULL = 10;
const CHEST = { side: '#6e4a2f', dark: '#4a2f1c', band: '#2a2620', light: '#8c6a3c' };

/** Where square `index` of a stockpile of `slots` squares on `plot` stands on the map (its top-left corner, in tiles). */
export function slotAt(plot: Plot, slots: number, index: number): P {
  const floor = floorOf(plot, slots);
  return { x: plot.x + MARGIN + (index % floor.columns) * floor.w, y: plot.y + MARGIN + Math.floor(index / floor.columns) * floor.d };
}

/** The yard's footprint (its goods reach `tall` pixels up), for telling what stands in front of it. */
export function stockpilePlot(plot: Plot, slots: number): Plot {
  const floor = floorOf(plot, slots);
  return { x: plot.x + MARGIN, y: plot.y + MARGIN, w: floor.columns * floor.w, d: floor.rows * floor.d, tall: 16 };
}

/**
 * How full every square is, 0…STACK_STEPS, as one short string (the stockpile's memo key): each kind has
 * `slotsPer` squares, the first filling with the first share of `capacity`, the next with the next.
 */
export function stockpileSteps(amounts: readonly number[], capacity: number, slotsPer = SLOTS_PER_RESOURCE): string {
  const per = Math.max(1, capacity) / slotsPer;
  const steps: number[] = [];
  for (const have of amounts) {
    for (let i = 0; i < slotsPer; i += 1) {
      const fill = Math.min(1, Math.max(0, (have - i * per) / per));
      steps.push(fill <= 0 ? 0 : Math.max(1, Math.ceil(fill * STACK_STEPS)));
    }
  }
  return steps.join();
}

// The shapes of one square's goods at `fill` (0…1): four SVG strings — the lit faces, the shaded faces,
// the top, and the lines drawn over them (log ends, mortar, the chest's band).
export function goods(look: Look, at: P, fill: number, floor: Floor): [string, string, string, string] {
  const [x0, y0] = [at.x + 0.06, at.y + 0.06];
  const [w, d] = [floor.w - 0.12, floor.d - 0.12];
  const box = (x: number, y: number, bw: number, bd: number, z: number, h: number): [string, string, string] => {
    const [A, B, C, D] = [iso(x, y, z + h), iso(x + bw, y, z + h), iso(x + bw, y + bd, z + h), iso(x, y + bd, z + h)];
    return [
      poly([iso(x, y + bd, z), iso(x + bw, y + bd, z), C, D]), // the left (lit) wall
      poly([iso(x + bw, y, z), iso(x + bw, y + bd, z), C, B]), // the right (shaded) wall
      poly([A, B, C, D]),
    ];
  };
  switch (look) {
    case 'heap': {
      // A heap: a low mound that rises and spreads as it fills.
      const spread = 0.55 + 0.45 * fill;
      const [hw, hd] = [(w / 2) * spread, (d / 2) * spread];
      const [cx, cy] = [x0 + w / 2, y0 + d / 2];
      const [A, B, C, D] = [iso(cx - hw, cy - hd), iso(cx + hw, cy - hd), iso(cx + hw, cy + hd), iso(cx - hw, cy + hd)];
      const apex = iso(cx, cy, 2 + 11 * fill);
      return [`${poly([A, D, apex])} ${poly([D, C, apex])}`, `${poly([A, B, apex])} ${poly([B, C, apex])}`, '', ''];
    }
    case 'logs': {
      // Logs stacked along the square, their ends showing on the right face.
      const h = 2 + 11 * fill;
      const [lit, shade, top] = box(x0, y0, w, d, 0, h);
      const lines: string[] = [];
      for (let z = 2.2; z < h - 0.5; z += 2.2) lines.push(seg(iso(x0, y0 + d, z), iso(x0 + w, y0 + d, z)));
      for (let u = 0.12; u < d; u += 0.15) lines.push(seg(iso(x0 + w, y0 + u, 0), iso(x0 + w, y0 + u, h)));
      return [lit, shade, top, lines.join(' ')];
    }
    case 'blocks': {
      // Dressed blocks in courses, the joints staggered.
      const h = 2 + 10 * fill;
      const [lit, shade, top] = box(x0, y0, w, d, 0, h);
      const lines: string[] = [];
      let course = 0;
      for (let z = 2.5; z < h - 0.5; z += 2.5, course += 1) {
        lines.push(seg(iso(x0, y0 + d, z), iso(x0 + w, y0 + d, z)), seg(iso(x0 + w, y0 + d, z), iso(x0 + w, y0, z)));
        for (let u = (course % 2) * 0.1 + 0.1; u < w; u += 0.2) lines.push(seg(iso(x0 + u, y0 + d, z), iso(x0 + u, y0 + d, Math.min(h, z + 2.5))));
      }
      return [lit, shade, top, lines.join(' ')];
    }
    case 'bale': {
      // Bales of wool, two by two, a layer more as it fills.
      const layers = Math.max(1, Math.ceil(fill * 3));
      const parts: [string[], string[], string[]] = [[], [], []];
      for (let layer = 0; layer < layers; layer += 1) {
        for (const [bx, by] of [[0, 0], [w / 2, 0], [0, d / 2], [w / 2, d / 2]]) {
          const [lit, shade, top] = box(x0 + bx + 0.03, y0 + by + 0.03, w / 2 - 0.06, d / 2 - 0.06, layer * 3.6, 3.4);
          parts[0].push(lit);
          parts[1].push(shade);
          parts[2].push(top);
        }
      }
      return [parts[0].join(' '), parts[1].join(' '), parts[2].join(' '), ''];
    }
    case 'barrel': {
      // Barrels, two by two, stacked two high past half full; hoops round each.
      const count = Math.max(1, Math.ceil(fill * 4));
      const parts: [string[], string[], string[], string[]] = [[], [], [], []];
      for (let i = 0; i < Math.min(4, count); i += 1) {
        const bx = (i % 2) * (w / 2);
        const by = i < 2 ? d * 0.4 : d * 0.05;
        const [lit, shade, top] = box(x0 + bx + 0.05, y0 + by, w / 2 - 0.1, d * 0.45, 0, 6);
        parts[0].push(lit);
        parts[1].push(shade);
        parts[2].push(top);
        for (const z of [1.5, 4.5]) parts[3].push(seg(iso(x0 + bx + 0.05, y0 + by + d * 0.45, z), iso(x0 + bx + w / 2 - 0.05, y0 + by + d * 0.45, z)));
      }
      return [parts[0].join(' '), parts[1].join(' '), parts[2].join(' '), parts[3].join(' ')];
    }
    case 'rack': {
      // A weapon rack: two posts and a rail across the square, weapons stood up along it, more as it fills.
      const count = Math.max(1, Math.ceil(fill * 4));
      const ry = y0 + d * 0.45;
      const parts: [string[], string[], string[], string[]] = [[], [], [], []];
      for (const [x, z, bw, h] of [[x0 + 0.02, 0, 0.06, 9], [x0 + w - 0.08, 0, 0.06, 9], [x0, 7, w, 1.2]]) {
        const [lit, shade, top] = box(x, ry, bw, 0.06, z, h);
        parts[0].push(lit);
        parts[1].push(shade);
        parts[2].push(top);
      }
      for (let i = 0; i < count; i += 1) {
        // Spread across the rack and staggered back a little each, so they stand apart on screen.
        const u = x0 + 0.06 + ((w - 0.12) * (i + 0.5)) / 4;
        const v = ry + 0.16 - i * 0.06;
        parts[3].push(seg(iso(u, v, 0), iso(u, v - 0.12, 12)));
      }
      return [parts[0].join(' '), parts[1].join(' '), parts[2].join(' '), parts[3].join(' ')];
    }
    case 'chest': {
      // Chests, up to four to a square, stacked two high when it's past half full.
      const count = Math.max(1, Math.ceil(fill * 4));
      const parts: [string[], string[], string[], string[]] = [[], [], [], []];
      for (let i = 0; i < Math.min(4, count); i += 1) {
        const bx = (i % 2) * (w / 2);
        const by = d * 0.25;
        const bz = i < 2 ? 0 : 4.4;
        const [lit, shade, top] = box(x0 + bx + 0.04, y0 + by, w / 2 - 0.08, d * 0.5, bz, 4);
        parts[0].push(lit);
        parts[1].push(shade);
        parts[2].push(top);
        parts[3].push(seg(iso(x0 + bx + 0.04, y0 + by + d * 0.5, bz + 2), iso(x0 + bx + w / 2 - 0.04, y0 + by + d * 0.5, bz + 2)));
      }
      return [parts[0].join(' '), parts[1].join(' '), parts[2].join(' '), parts[3].join(' ')];
    }
  }
}

/** A store's stockpile: `goods` (one per kind) with `slotsPer` squares each, `steps` from `stockpileSteps`, on the store's `plot`. */
export const Stockpile = memo(function Stockpile({ goods: kinds, steps, plot, slotsPer = SLOTS_PER_RESOURCE }: { goods: readonly Good[]; steps: string; plot: Plot; slotsPer?: number }) {
  const fills = steps.split(',').map(Number);
  const slots = kinds.length * slotsPer;
  const floor = floorOf(plot, slots);
  // The squares themselves: packed earth, outlined.
  const squares = Array.from({ length: slots }, (_, index) => {
    const at = slotAt(plot, slots, index);
    return poly([iso(at.x, at.y), iso(at.x + floor.w, at.y), iso(at.x + floor.w, at.y + floor.d), iso(at.x, at.y + floor.d)]);
  }).join(' ');
  const svgs = [squares];
  const drawn: { good: Good; index: number }[] = [];
  for (let index = 0; index < slots; index += 1) {
    const step = fills[index] ?? 0;
    if (step <= 0) continue;
    const good = kinds[Math.floor(index / slotsPer)];
    drawn.push({ good, index });
    svgs.push(...goods(good.look, slotAt(plot, slots, index), step / STACK_STEPS, floor));
  }
  const paths = useSvgPaths(svgs);
  return (
    <Group>
      <Path path={paths[0]} color={GROUND} />
      <Path path={paths[0]} style="stroke" strokeWidth={0.8} color={GROUND_LINE} />
      {drawn.map(({ good, index }, i) => {
        const [lit, shade, top, lines] = [paths[1 + i * 4], paths[2 + i * 4], paths[3 + i * 4], paths[4 + i * 4]];
        // Chests and barrels are wood with the goods' colour on the lid; a rack is wood with the weapons in
        // their colour; everything else is the goods themselves.
        const colors =
          good.look === 'chest' || good.look === 'barrel'
            ? { lit: CHEST.side, shade: CHEST.dark, top: good.color, lines: CHEST.band }
            : good.look === 'rack'
              ? { lit: CHEST.light, shade: CHEST.side, top: CHEST.light, lines: good.color }
              : { lit: good.color, shade: good.dark, top: good.light, lines: good.dark };
        return (
          <Group key={index}>
            <Path path={lit} color={colors.lit} />
            <Path path={shade} color={colors.shade} />
            {svgs[3 + i * 4] ? <Path path={top} color={colors.top} /> : null}
            {svgs[4 + i * 4] ? <Path path={lines} style="stroke" strokeWidth={good.look === 'rack' ? 1 : 0.6} color={colors.lines} /> : null}
          </Group>
        );
      })}
    </Group>
  );
});
