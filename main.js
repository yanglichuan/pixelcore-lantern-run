// @ts-check
// Lantern Ridge — a playable pixelcore mini-game showcasing deferred WebGL2 pixel lighting,
// parallax depth planes, procedural strata, interactive life kits, collectible shards, and Web Audio SFX.

import plan from './plan.json' with { type: 'json' };
import {
  createApp, STEP, setFrame, withUrlEnv, bakeScene, blockoutScene, planGrid, planShapeBox, Z, FACE_MIN_H,
  rampFrom, buildPalette, registerPalette, hexToLinear,
  shapeMask, shapeFn, formRelief, formPlane, patternOf, paintSurface,
  createTilemap, createMoverWorld, createPlatformer, createPilot, createVirtualInput, createCamera, createHero,
  createWind, createLife, createLamp, createCollider, createParticles, defineEmitters, bridgeLife,
  createBlades, createHanger, createCritters, createAmbience, createFeel,
} from './engine/pixelcore.js';
import { createGameSfx } from './sfx.js';

const [W, H] = plan.size;
const S = setFrame(W, H);
const px = S.px;

// ---- 1. Plan, Palette & Collision Grid --------------------------------------------------------------------------
const PLAY = (plan.planes.find((/** @type {any} */ p) => p.depth === 0 && p.name !== 'sky') ?? {}).name;
/** @param {any} shape */
const isSlab = (shape) => shape.plane === PLAY && shape.material?.cast === 'slab' && shape.figure !== true;

const B = blockoutScene(plan, { view: [W, H], figures: false });
const ART = blockoutScene(
  { ...plan, shapes: plan.shapes.filter((/** @type {any} */ s) => !isSlab(s)) },
  { view: [W, H], figures: false },
);
const GRID = planGrid(plan, [W, H], { slopes: true });

const largestSlab = plan.shapes
  .filter(isSlab)
  .sort((/** @type {any} */ a, /** @type {any} */ b) => (b.shape.box?.[2] * b.shape.box?.[3]) - (a.shape.box?.[2] * a.shape.box?.[3]))[0];
const GROUND_RAMP = (largestSlab && plan.palette.ramps[largestSlab.material.ramp])
  || [0x2b313c, 0x454d5a, 0x5f6878, 0x848e9d, 0xa9b3c2];
const GROUND_BODY = Math.min(GROUND_RAMP.length - 2, Math.max(1, largestSlab?.material.body ?? (GROUND_RAMP.length >> 1)));

// Hero & living-world ramps (dark -> light)
const SKIN_RAMP = rampFrom([0x361e16, 0x7c4a38, 0xc28664, 0xebb994, 0xfce1c7], 6);
const COAT_RAMP = rampFrom([0x2e3545, 0x586278, 0x8d99b0, 0xcbd3e0], 6);
const LEGS_RAMP = rampFrom([0x10131c, 0x222836, 0x394357], 5);
const SCARF_RAMP = rampFrom([0x0c3e45, 0x1d8a8e, 0x6ce3cc], 5);
const HAIR_RAMP = rampFrom([0x3d140e, 0x9e3a1c, 0xe87b35], 5);
const GRASS_RAMP = rampFrom([0x142429, 0x244242, 0x3d6658, 0x628c6e], 5);
const IRON_RAMP = rampFrom([0x12151e, 0x282f3e, 0x4a5366], 4);
const SPARK_RAMP = rampFrom([0x9e4814, 0xf09d30, 0xffe48a, 0xfff8d6], 5);
const DUST_RAMP = rampFrom([0x474d61, 0x7a8399, 0xb8c0d4], 4);
const BIRD_COLORS = [0x1b2130, 0x323b52, 0xe3b878];

registerPalette('lantern_ridge', buildPalette({
  colors: B.colors,
  ramps: [SKIN_RAMP, COAT_RAMP, LEGS_RAMP, SCARF_RAMP, HAIR_RAMP, GRASS_RAMP, IRON_RAMP, SPARK_RAMP, DUST_RAMP],
}));

const ENV = withUrlEnv(B.stack.apply({
  ...B.env,
  palette: 'lantern_ridge',
  areas: [],
  bloom: { halo: 0 },
  lights: { dither: 0.02 },
}));

const LIGHTS = B.lamps.map((lamp, idx) => {
  const [lw, lh] = B.layerBox[lamp.layer];
  const hitCount = [0, 0];
  for (const shape of /** @type {any[]} */ (plan.shapes)) {
    const box = B.layerOf[shape.plane] === lamp.layer && !shape.figure && planShapeBox(shape.shape);
    const u = box && lamp.x / lw - box[0];
    const v = box && lamp.y / lh - box[1];
    if (box && u >= 0 && u <= box[2] && v >= 0 && v <= box[3]) {
      hitCount[/light|opening/.test(shape.role) ? 0 : 1]++;
    }
  }
  return {
    name: `lamp${idx + 1}`,
    ...lamp,
    color: hexToLinear(lamp.color),
    kind: 'point',
    intensity: 0.62,
    ...(hitCount[0] && hitCount[1] ? { soft: true, intensity: 0.32 } : {}),
  };
});

/** Strata ground stage painted directly from the collision grid. @type {import('./engine/world/bake.js').StageDef} */
const groundStage = {
  name: 'ground',
  paint(ctx) {
    const layer = ctx.layers.surface;
    const surf = /** @type {NonNullable<typeof ctx.surface>} */ (ctx.surface);
    const seed = ctx.seed;
    const body = shapeMask(surf.solid, surf.w, surf.h);
    const crust = shapeFn(0, 0, surf.w, surf.h, (x, y) => (surf.solid[y * surf.w + x] && surf.up[y * surf.w + x] <= 2 ? 1 : 0));
    paintSurface(
      layer,
      body,
      formRelief({ surface: surf, round: px(8), bumps: [[0.024 / S.k, S.len(9)], [0.065 / S.k, S.len(4)]], seed }),
      { ramp: GROUND_RAMP, body: GROUND_BODY, pattern: patternOf('courses', { cell: [px(40), px(7)], seed: seed + 1 }), wear: 0.38, occ: 255, seed: seed + 1 },
      { z: Z.SURFACE },
    );
    paintSurface(
      layer,
      crust,
      formPlane({ pitch: 60 }),
      { ramp: GROUND_RAMP, body: GROUND_BODY + 1, occ: 255 },
      { z: Z.SURFACE, ztest: false },
    );
  },
};

// ---- 2. Hero, Tilemap & Collectible Shard Definitions -----------------------------------------------------------
const RAW_HERO_H = px(26);
const HERO_H = RAW_HERO_H >= 20 && RAW_HERO_H < FACE_MIN_H + 2 ? FACE_MIN_H + 2 : RAW_HERO_H;
const END_INSET = Math.ceil(HERO_H / 2);
const MAP = createTilemap(GRID, { inset: END_INSET });

const HERO = createHero({
  H: HERO_H,
  skin: SKIN_RAMP,
  top: COAT_RAMP,
  legs: LEGS_RAMP,
  hair: HAIR_RAMP,
  brow: LEGS_RAMP[0],
  outline: 0x0a0c11,
  head: 0.32,
  z: Z.HERO,
  name: 'hero',
  face: true,
  cloth: { joint: 'neck', ramp: SCARF_RAMP, n: 6 },
  ground: (x, y) => MAP.groundBelow(x, y - 2, H),
});
const IDLE_INPUT = createVirtualInput(['left', 'right', 'up', 'down', 'jump']);

const SHARD_LOCATIONS = [
  { x: 148, y: 212 },
  { x: 240, y: 186 },
  { x: 414, y: 162 },
  { x: 560, y: 140 },
  { x: 695, y: 206 },
  { x: 774, y: 158 },
  { x: 924, y: 208 },
  { x: 1028, y: 184 },
];

const LANTERN_COLOR = hexToLinear(0xffc978);
const SHARD_COLOR = hexToLinear(0xffe184);
const BEACON_LIT_COLOR = hexToLinear(0xffe89e);
const sfx = createGameSfx();

/** Find first solid standing spot at or after world column x. @param {number} x */
function findStandPosition(x) {
  const edgeTiles = (END_INSET >> 3) + 1;
  const startTx = Math.max(edgeTiles, Math.min(GRID.w - 1 - edgeTiles, x >> 3));
  for (let tx = startTx; tx < GRID.w - edgeTiles; tx++) {
    for (let ty = 1; ty < GRID.h; ty++) {
      if (GRID.kinds[ty * GRID.w + tx] === 1 && GRID.kinds[(ty - 1) * GRID.w + tx] === 0) {
        return [tx * 8 + 4, ty * 8];
      }
    }
  }
  return [x, GRID.pxH - 8];
}

// ---- 3. HUD DOM Bridge (Browser Only, Safe No-op in Node) -------------------------------------------------------
const hudElements = typeof document !== 'undefined' ? {
  shards: document.getElementById('hud-shards'),
  timer: document.getElementById('hud-timer'),
  banner: document.getElementById('win-banner'),
  winSummary: document.getElementById('win-summary'),
  muteBtn: document.getElementById('btn-mute'),
  resetBtn: document.getElementById('btn-reset'),
  playAgainBtn: document.getElementById('btn-play-again'),
} : null;

/** @param {number} seconds */
function formatClock(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  const tenths = Math.floor((seconds * 10) % 10);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
}

/** @param {number} collected @param {number} total @param {number} elapsed @param {boolean} isDone */
function syncHud(collected, total, elapsed, isDone) {
  if (!hudElements) return;
  if (hudElements.shards) hudElements.shards.textContent = `${collected} / ${total}`;
  if (hudElements.timer) hudElements.timer.textContent = formatClock(elapsed);
  if (hudElements.banner) {
    hudElements.banner.hidden = !isDone;
    if (isDone && hudElements.winSummary) {
      hudElements.winSummary.textContent = `点亮灯塔！收集星火 ${collected}/${total} · 用时 ${formatClock(elapsed)}`;
    }
  }
}

// ---- 4. Simulation & Interactive Life Setup ---------------------------------------------------------------------
/** @param {any} life @param {any} ps */
function populateLivingWorld(life, ps) {
  // Grass patches that part when the hero walks through
  life.add(createBlades({ x: 84, y: 232, w: 96, colors: GRASS_RAMP, preset: 'grass' }));
  life.add(createBlades({ x: 344, y: 235, w: 120, colors: GRASS_RAMP, preset: 'grass' }));
  life.add(createBlades({ x: 660, y: 229, w: 110, colors: GRASS_RAMP, preset: 'grass' }));
  life.add(createBlades({ x: 930, y: 232, w: 72, colors: GRASS_RAMP, preset: 'grass' }));

  // Proximity-kindled hanging lanterns along the bridge path
  const h1 = life.add(createHanger({
    x: 410, y: 176, len: 24, preset: 'lantern', colors: IRON_RAMP,
    light: { color: 0xffc87a, radius: 72, model: 'flame', lit: false, proximity: { radius: 68, hold: 12 } },
  }));
  const h2 = life.add(createHanger({
    x: 782, y: 172, len: 24, preset: 'lantern', colors: IRON_RAMP,
    light: { color: 0xffc87a, radius: 72, model: 'flame', lit: false, proximity: { radius: 68, hold: 12 } },
  }));

  // Perched twilight birds that scatter when approached
  life.add(createCritters({ spots: [[224, 206], [238, 206]], preset: 'birds', colors: BIRD_COLORS }));
  life.add(createCritters({ spots: [[548, 160], [562, 160]], preset: 'birds', colors: BIRD_COLORS }));

  // Floating warm motes near key lantern landmarks
  const ambience = life.add(createAmbience(ps, [
    { source: 'shaft', x: 120, w: 50, y0: 90, y1: 230, emit: 'motes', colors: [SPARK_RAMP[2]], rate: 4 },
    { source: 'light', lamp: h1.lamp, emit: 'motes', colors: [SPARK_RAMP[3]], rate: 3 },
    { source: 'light', lamp: h2.lamp, emit: 'motes', colors: [SPARK_RAMP[3]], rate: 3 },
    { source: 'shaft', x: 1086, w: 46, y0: 76, y1: 230, emit: 'motes', colors: [SPARK_RAMP[3]], rate: 6 },
  ]));
  return ambience;
}

/** @param {any} app */
function createSim(app) {
  const seed = app.seed;
  const isDemo = !!app.param('demo', false);
  const [startX, startY] = findStandPosition(B.start[0]);
  const beaconX = Math.round(GRID.pxW * 0.918);
  const cam = createCamera({ viewW: W, viewH: H, seed });

  /** @type {any} */
  const sim = {
    cam,
    goal: beaconX,
    done: false,
    stuck: 0,
    elapsed: 0,
    beaconFlash: 0,
    collectedCount: 0,
    shards: /** @type {Array<{x: number, y: number, collected: boolean}>} */ ([]),
    world: null,
    ctl: null,
    pilot: null,
    life: null,
    wind: null,
    ps: null,
    emit: null,
    ambience: null,
    feel: null,
    unsubBridge: null,
    unsubSfx: /** @type {Array<() => void>} */ ([]),

    reset() {
      if (sim.unsubBridge) { sim.unsubBridge(); sim.unsubBridge = null; }
      for (const unsub of sim.unsubSfx) unsub();
      sim.unsubSfx = [];
      if (sim.feel?.dispose) sim.feel.dispose();

      sim.world = createMoverWorld(MAP);
      sim.ctl = createPlatformer(sim.world, startX - 4, startY - 16, {
        onEvent: (/** @type {string} */ type, /** @type {any} */ e) => app.events.emit(type, e),
      });
      sim.pilot = createPilot(sim.ctl, [{ to: beaconX }], {
        onEvent: (/** @type {string} */ type) => { if (type === 'stuck') sim.stuck++; },
      });

      sim.done = false;
      sim.stuck = 0;
      sim.elapsed = 0;
      sim.beaconFlash = 0;
      sim.collectedCount = 0;
      sim.shards = SHARD_LOCATIONS.map((pos) => ({ x: pos.x, y: pos.y, collected: false }));

      HERO.reset(sim.ctl.anim.x, sim.ctl.anim.y, 1);

      sim.wind = createWind({ x: S.len(10), gust: S.len(18), seed });
      sim.ps = createParticles({ capacity: 512, seed: seed + 11 });
      sim.emit = defineEmitters(sim.ps, {
        dust: { colors: [DUST_RAMP[2], DUST_RAMP[1]] },
        sparks: { colors: [SPARK_RAMP[3], SPARK_RAMP[2], SPARK_RAMP[1]] },
      });

      ENV.areas.length = 0;
      const collider = createCollider({ tilemap: MAP });
      sim.life = createLife({
        wind: sim.wind,
        particles: sim.ps,
        events: app.events,
        collider,
        emit: sim.emit,
        view: [W, H],
        seed,
        layers: B.stack,
      });

      for (const [idx, lamp] of B.lamps.entries()) {
        const plane = B.stack.planes.find((p) => p.name === lamp.layer);
        const { name, color, intensity, soft } = LIGHTS[idx];
        sim.life.add(createLamp({
          x: lamp.x, y: lamp.y, color, intensity, soft, radius: lamp.radius,
          model: idx === B.lamps.length - 1 ? 'flame' : 'steady',
          important: idx === 0 || idx === B.lamps.length - 1,
          name,
          ...(plane ? { plane } : {}),
        }));
      }

      sim.ambience = populateLivingWorld(sim.life, sim.ps);
      sim.unsubBridge = bridgeLife(app.events, sim.life, {
        jump: { burst: ['dust', 4, -75], puff: [16, 35, 0.18] },
        land: { puff: [24, 52, 0.25], burst: ['dust', 6, -90], disturb: [18, 70] },
        pickup: { burst: ['sparks', 14, -100], disturb: [20, 90] },
        beacon: { burst: ['sparks', 36, -120], puff: [40, 90, 0.5] },
      });

      sim.feel = createFeel({
        events: app.events,
        camera: cam,
        loop: app.loop,
        table: {
          land: { kick: (e) => (e?.hard ? [0, 3] : null) },
          pickup: { trauma: 0.14 },
          beacon: { trauma: 0.42, hitstop: 5 },
        },
      });
      app.feel = sim.feel;

      sim.unsubSfx.push(
        app.events.on('jump', () => sfx.playJump()),
        app.events.on('land', (/** @type {any} */ e) => sfx.playLand(!!e?.hard)),
      );

      cam.setScene({ pxW: GRID.pxW, pxH: GRID.pxH });
      cam.snap(sim.ctl.body);
      syncHud(sim.collectedCount, sim.shards.length, sim.elapsed, sim.done);
    },

    /** @param {number} dt @param {any} input */
    step(dt, input) {
      const { world, ctl, pilot, life, wind, ps } = sim;
      world.update(dt);
      if (isDemo) pilot.update(dt);
      ctl.update(dt, isDemo ? pilot.input : input);

      if (!sim.done) sim.elapsed += dt;
      if (sim.beaconFlash > 0) sim.beaconFlash = Math.max(0, sim.beaconFlash - dt * 1.4);

      if (ctl.body.y > GRID.pxH + px(40)) {
        ctl.body.x = startX - 4;
        ctl.body.y = startY - 16;
      }

      const heroCenterX = ctl.anim.x;
      const heroCenterY = ctl.anim.y - HERO_H * 0.45;
      for (const shard of sim.shards) {
        if (shard.collected) continue;
        const dx = heroCenterX - shard.x;
        const dy = heroCenterY - shard.y;
        if (dx * dx + dy * dy <= 16 * 16) {
          shard.collected = true;
          sfx.playShard(sim.collectedCount);
          sim.collectedCount++;
          app.events.emit('pickup', { x: shard.x, y: shard.y });
        }
      }

      if (!sim.done && ctl.anim.x >= beaconX - 18) {
        sim.done = true;
        sim.beaconFlash = 1.0;
        sfx.playBeacon();
        app.events.emit('beacon', { x: beaconX, y: 120 });
      }

      HERO.update(dt, ctl.anim, wind.sample);
      life.actor(ctl.body, ctl.anim.vx, ctl.anim.vy);
      life.update(dt, cam);
      ps.update(dt, createCollider({ tilemap: MAP }), wind.sample);
      cam.update(dt, ctl.body);
      syncHud(sim.collectedCount, sim.shards.length, sim.elapsed, sim.done);
    },
  };

  sim.reset();
  return sim;
}

// ---- 5. Scene Render & App Wiring -------------------------------------------------------------------------------
let lifeStats = () => /** @type {any} */ (null);
/** @type {any} */
let activeSim = null;

/** @param {any} app */
function level(app) {
  const baked = bakeScene({
    grid: GRID,
    layers: B.stack.layers,
    stages: [groundStage, ...ART.stages],
    view: [W, H],
    size: B.size,
    seed: B.seed,
  });
  const sim = createSim(app);
  activeSim = sim;
  lifeStats = () => sim.life.stats;

  return {
    camera: sim.cam,
    enter() {
      app.renderer.setEnvironment(ENV);
      app.renderer.preloadPalette('lantern_ridge');
      app.setLayers(baked);
    },
    update(/** @type {number} */ dt) {
      sim.step(dt, app.input);
    },
    time(/** @type {number} */ t) {
      sim.reset();
      for (let i = 0, n = Math.round(t / STEP); i < n; i++) sim.step(STEP, IDLE_INPUT);
    },
    render(/** @type {any} */ r) {
      sim.life.draw(r.batch, 0, r.camera);
      HERO.draw(r);
      sim.life.draw(r.batch, 1);

      // Particles & ambience motes
      sim.ps.drawInto(r.batch, r.fx, sim.ambience?.styles);
      sim.life.drawFx(r.fx);

      // Draw collectible floating lantern shards + real WebGL2 point lights
      r.fx.style({ blend: 'add', lit: false });
      for (let i = 0; i < sim.shards.length; i++) {
        const shard = sim.shards[i];
        if (shard.collected) continue;
        const bobY = Math.round(shard.y + Math.sin(sim.elapsed * 3.6 + i * 1.1) * 2.5);
        r.fx.glow(shard.x, bobY, 12, 0xffd86b, 0.65, 2);
        r.fx.star(shard.x, bobY, 6, 0xfff0b0, 1.0, 2);
        r.fx.point(shard.x, bobY, 2, 0xfffce0, 1.0);
        r.addLight({ x: shard.x, y: bobY, color: SHARD_COLOR, intensity: 0.58, radius: 46, kind: 'point' });
      }

      // Hero's portable warm lantern (casts real-time light onto stone masonry normals)
      const facing = sim.ctl.anim.facing || 1;
      const lanternX = Math.round(sim.ctl.anim.x + facing * 7);
      const lanternY = Math.round(sim.ctl.anim.y - HERO_H * 0.56);
      const pulse = 0.94 + Math.sin(sim.elapsed * 7.5) * 0.06;
      r.fx.glow(lanternX, lanternY, 6, 0xffc978, 0.55, 2);
      r.fx.point(lanternX, lanternY, 2, 0xfff4cc, 0.95);
      r.addLight({ x: lanternX, y: lanternY, color: LANTERN_COLOR, intensity: 0.74 * pulse, radius: 68, kind: 'point' });

      // Beacon celebration light pulse
      if (sim.done) {
        const beaconIntensity = 1.45 + sim.beaconFlash * 1.4 + Math.sin(sim.elapsed * 5) * 0.15;
        r.addLight({ x: sim.goal + 10, y: 108, color: BEACON_LIT_COLOR, intensity: beaconIntensity, radius: 190, kind: 'point' });
        r.fx.glow(sim.goal + 10, 108, 32 + Math.round(sim.beaconFlash * 18), 0xffe89e, 0.55, 2);
      }

      sim.life.lights(r);
      sim.life.areas(ENV);
    },
    inspect() {
      const anim = sim.ctl.anim;
      return {
        x: Math.round(anim.x),
        y: Math.round(anim.y),
        vx: Math.round(anim.vx),
        vy: Math.round(anim.vy),
        grounded: !!anim.grounded,
        state: anim.state,
        pose: HERO.states.state,
        camX: Math.round(sim.cam.x),
        goal: sim.goal,
        inset: END_INSET,
        done: sim.done,
        stuck: sim.stuck,
        picked: sim.collectedCount,
        totalShards: sim.shards.length,
        warnings: [...B.warnings, ...sim.life.warnings],
        lamps: B.lamps.length,
        regions: B.regions.length,
        life: { ...sim.life.stats },
      };
    },
    boxes() {
      const anim = sim.ctl.anim;
      return [{ name: 'hero', role: 'hero', state: HERO.states.state, x: anim.x - px(8), y: anim.y - HERO_H - 2, w: px(16), h: HERO_H + 2 }];
    },
  };
}

const canvas = /** @type {HTMLCanvasElement} */ (document.getElementById('view'));
const app = await createApp({
  canvas,
  width: W,
  height: H,
  seed: B.seed,
  scenes: { level },
  initial: 'level',
  input: { preset: 'platformer' },
  rendererOptions: { depth: B.stack.depth },
  audio: { manifest: {}, storageKey: 'lantern_ridge.audio' },
});

const page = /** @type {any} */ (globalThis).__px;
if (page) {
  page.life = () => lifeStats();
  page.lights = () => LIGHTS;
}

if (typeof window !== 'undefined') {
  window.addEventListener('pointerdown', () => sfx.unlock(), { once: true });
  window.addEventListener('keydown', (event) => {
    sfx.unlock();
    if (event.code === 'KeyR' && activeSim) {
      activeSim.reset();
      canvas.focus();
    } else if (event.code === 'KeyM') {
      const muted = sfx.toggleMute();
      if (hudElements?.muteBtn) hudElements.muteBtn.textContent = muted ? '静音中 (M)' : '音效开 (M)';
    }
  });
  hudElements?.muteBtn?.addEventListener('click', () => {
    const muted = sfx.toggleMute();
    if (hudElements.muteBtn) hudElements.muteBtn.textContent = muted ? '静音中 (M)' : '音效开 (M)';
    canvas.focus();
  });
  hudElements?.resetBtn?.addEventListener('click', () => {
    activeSim?.reset();
    canvas.focus();
  });
  hudElements?.playAgainBtn?.addEventListener('click', () => {
    activeSim?.reset();
    canvas.focus();
  });
}

app.start();
canvas.focus();
