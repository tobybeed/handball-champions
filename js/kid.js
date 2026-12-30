// Kid: movement plus a fully procedural character rig.
// Feet are planted by distance travelled (so they don't skate), limbs are solved with two-bone IK,
// and actions such as hits, dives and marks are keyframes blended over the top of the run cycle.
// Local space: the kid faces +z, y is up, and the kid's RIGHT side is -x.

// Each key: t (seconds), R/L hand positions from the hips, plus lean, twist, crouch, roll and bat direction.
const ACTIONS = {
  hit: { len: 0.38, in: 0.03, out: 0.16, keys: [
    { t: 0, R: [-0.46, 0.3, -0.22], twist: -0.7, lean: 0.12, crouch: 0.06 },
    { t: 0.07, R: [-0.24, 0.16, 0.42], twist: 0.35, lean: 0.4, crouch: 0.1 },
    { t: 0.17, R: [0.2, 0.2, 0.36], twist: 0.75, lean: 0.34, crouch: 0.06 },
    { t: 0.38, R: [-0.2, 0.1, 0.2], twist: 0, lean: 0.1, crouch: 0.03 }] },
  ready: { hold: true, in: 0.12, out: 0.15, keys: [{ t: 0, R: [-0.3, 0.2, 0.26], L: [0.3, 0.2, 0.26], lean: 0.32, crouch: 0.1 }] },
  carry: { hold: true, in: 0.1, out: 0.15, keys: [{ t: 0, R: [-0.24, 0.24, 0.32], lean: 0.05 }] },
  hug: { hold: true, in: 0.08, out: 0.15, keys: [{ t: 0, R: [-0.05, 0.26, 0.26], L: [0.12, 0.2, 0.25], lean: 0.1 }] },
  throw: { len: 0.46, in: 0.05, out: 0.18, keys: [
    { t: 0, R: [-0.4, 0.62, -0.26], L: [0.2, 0.55, 0.34], twist: -0.8, lean: -0.15 },
    { t: 0.13, R: [-0.22, 0.86, 0.22], L: [0.3, 0.2, 0.1], twist: 0.3, lean: 0.25 },
    { t: 0.25, R: [0.1, 0.12, 0.4], L: [0.32, 0.1, -0.2], twist: 0.8, lean: 0.5 },
    { t: 0.46, R: [-0.2, 0.06, 0.12], L: [0.25, 0.05, 0.05], twist: 0, lean: 0.1 }] },
  // A proper over-arm windmill.
  bowl: { len: 0.72, in: 0.1, out: 0.2, keys: [
    { t: 0, R: [-0.24, 0.02, 0.2], L: [0.16, 0.7, 0.3], twist: -0.5, lean: -0.1 },
    { t: 0.14, R: [-0.3, 0.02, -0.3], L: [0.14, 0.86, 0.22], twist: -0.8, lean: -0.2 },
    { t: 0.24, R: [-0.3, 0.62, -0.34], L: [0.2, 0.5, 0.4], twist: -0.3, lean: 0 },
    { t: 0.32, R: [-0.2, 0.92, 0.1], L: [0.3, 0.1, 0.2], twist: 0.3, lean: 0.3 },
    { t: 0.42, R: [0.06, 0.2, 0.42], L: [0.3, 0.1, -0.28], twist: 0.8, lean: 0.62 },
    { t: 0.72, R: [-0.2, 0.05, 0.1], L: [0.26, 0.05, 0.05], twist: 0, lean: 0.12 }] },
  mark: { hold: true, in: 0.09, out: 0.2, keys: [{ t: 0, R: [-0.1, 0.9, 0.2], L: [0.1, 0.9, 0.2], lean: -0.1 }] },
  tag: { len: 0.34, in: 0.04, out: 0.14, keys: [{ t: 0, R: [-0.2, 0.3, 0.1], lean: 0.2 }, { t: 0.1, R: [-0.1, 0.34, 0.46], lean: 0.5, twist: 0.4 }, { t: 0.34, R: [-0.2, 0.1, 0.2], lean: 0.1 }] },
  dive: { hold: true, in: 0.06, out: 0.18, keys: [{ t: 0, R: [-0.16, 0.86, 0.12], L: [0.16, 0.86, 0.12], lean: 0.05 }] },
  tumble: { hold: true, in: 0.06, out: 0.2, keys: [{ t: 0, R: [-0.42, 0.5, 0.1], L: [0.42, 0.5, 0.1], lean: 0.1 }] },
  kick: { len: 0.55, in: 0.05, out: 0.2, keys: [
    { t: 0, R: [-0.12, 0.1, 0.36], L: [0.1, 0.1, 0.36], lean: 0.2, legR: [-0.1, 0.24, -0.42] },
    { t: 0.12, R: [-0.4, 0.3, -0.1], L: [0.34, 0.3, 0.3], lean: 0.1, twist: 0.3, legR: [-0.08, 0.1, 0.12] },
    { t: 0.2, R: [-0.5, 0.36, -0.2], L: [0.36, 0.4, 0.34], lean: -0.12, twist: 0.45, legR: [-0.06, 0.55, 0.52] },
    { t: 0.32, R: [-0.46, 0.3, -0.16], L: [0.34, 0.3, 0.3], lean: -0.16, twist: 0.3, legR: [-0.06, 0.62, 0.5] },
    { t: 0.55, R: [-0.26, 0.05, 0.05], L: [0.26, 0.05, 0.05], lean: 0, legR: [-0.1, 0.05, 0.1] }] },
  // A lost point: a look at the floor, one shake of the head, and back to work.
  sad: { len: 1.15, in: 0.15, out: 0.3, keys: [
    { t: 0 }, { t: 0.25, nod: 0.42, lean: 0.07 }, { t: 0.42, nod: 0.4, lean: 0.07, shake: 0.2 }, { t: 0.6, nod: 0.36, lean: 0.06, shake: -0.2 }, { t: 0.78, nod: 0.25, lean: 0.03 }, { t: 1.15 }] },
  // Winning moves and time between points: short, controlled, nothing silly. nod and shake move the head. out: elbows wide, last: how long a held one runs.
  // More head and body keys: up and spin lift and turn the whole body, tip tilts the head, fR/fL move the feet, pR/pL point the toes. low: elbows under the hands. turn: rolls the hands. grip: hand shapes, right then left. shot: the moment used for its picture.
  fist: { len: 0.95, in: 0.09, out: 0.3, grip: ['fist'], shot: 0.32, keys: [
    { t: 0, R: [-0.27, 0.2, 0.2] }, { t: 0.16, R: [-0.21, 0.47, 0.27], lean: 0.02 }, { t: 0.3, R: [-0.24, 0.27, 0.22], lean: 0.13, crouch: 0.03, nod: 0.12 }, { t: 0.62, R: [-0.24, 0.28, 0.22], lean: 0.1, crouch: 0.02, nod: 0.08 }, { t: 0.95, R: [-0.25, 0.05, 0.1] }] },
  raise: { len: 2.6, in: 0.18, out: 0.4, grip: ['fist'], shot: 1, keys: [{ t: 0, R: [-0.26, 0.4, 0.16] }, { t: 0.3, R: [-0.24, 0.87, 0.07], lean: -0.03 }, { t: 2.2, R: [-0.24, 0.87, 0.07], lean: -0.03 }, { t: 2.6, R: [-0.25, 0.2, 0.12] }] },
  arms: { hold: true, last: 3, in: 0.3, out: 0.35, shot: 1, keys: [{ t: 0, R: [0.1, 0.32, 0.165], L: [-0.1, 0.25, 0.195], out: 0.3, lean: -0.03 }] },
  hips: { hold: true, last: 3, in: 0.3, out: 0.35, shot: 1, keys: [{ t: 0, R: [-0.185, 0.03, 0.05], L: [0.185, 0.03, 0.05], out: 0.75 }] },
  nod: { len: 0.95, in: 0.1, out: 0.25, shot: 0.24, keys: [{ t: 0 }, { t: 0.22, nod: 0.3 }, { t: 0.45, nod: 0.02 }, { t: 0.62, nod: 0.14 }, { t: 0.95 }] },
  still: { len: 1.2, in: 0.1, out: 0.2, shot: 0.5, keys: [{ t: 0 }, { t: 1.2 }] },
  shush: { len: 2.7, in: 0.15, out: 0.35, grip: ['point'], shot: 1, keys: [{ t: 0, R: [-0.2, 0.3, 0.2] }, { t: 0.35, R: [-0.035, 0.495, 0.262], low: 1, turn: 1, lean: 0.05 }, { t: 1.2, R: [-0.035, 0.495, 0.262], low: 1, turn: 1, lean: 0.05, shake: 0.22 }, { t: 1.9, R: [-0.035, 0.495, 0.262], low: 1, turn: 1, lean: 0.05, shake: -0.2 }, { t: 2.3, R: [-0.035, 0.495, 0.262], low: 1, turn: 1, lean: 0.05 }, { t: 2.7, R: [-0.24, 0.1, 0.14] }] },
  ears: { len: 2.7, in: 0.15, out: 0.35, grip: ['open'], shot: 1, keys: [{ t: 0, R: [-0.26, 0.3, 0.14] }, { t: 0.35, R: [-0.285, 0.64, 0.045], out: 0.7, roll: 0.1, lean: 0.08, shake: 0.32, turn: 0.5 }, { t: 2.3, R: [-0.285, 0.64, 0.045], out: 0.7, roll: 0.13, lean: 0.1, shake: 0.36, turn: 0.5 }, { t: 2.7, R: [-0.25, 0.1, 0.1] }] },
  point: { len: 2.5, in: 0.12, out: 0.35, grip: ['point'], shot: 1, keys: [{ t: 0, R: [-0.24, 0.3, 0.2] }, { t: 0.25, R: [-0.13, 0.46, 0.42], lean: 0.05, twist: 0.12 }, { t: 2.1, R: [-0.13, 0.46, 0.42], lean: 0.07, twist: 0.12, nod: 0.06 }, { t: 2.5, R: [-0.25, 0.1, 0.1] }] },
  sleep: { len: 2.8, in: 0.2, out: 0.4, grip: ['open', 'open'], shot: 1.2, keys: [{ t: 0, R: [-0.15, 0.4, 0.24], L: [0.15, 0.4, 0.24] }, { t: 0.4, R: [0.1, 0.54, 0.16], L: [0.165, 0.53, 0.13], low: 0.7, tip: -0.42, nod: 0.05 }, { t: 2.35, R: [0.1, 0.54, 0.16], L: [0.165, 0.53, 0.13], low: 0.7, tip: -0.46, nod: 0.09 }, { t: 2.8, R: [-0.24, 0.1, 0.1], L: [0.24, 0.1, 0.1] }] },
  brush: { len: 2.3, in: 0.15, out: 0.3, grip: ['open'], shot: 0.45, keys: [{ t: 0, R: [-0.1, 0.35, 0.22] }, { t: 0.32, R: [0.09, 0.44, 0.16], shake: 0.35, out: 0.5 }, { t: 0.55, R: [0.21, 0.5, 0.16], shake: 0.35, out: 0.5 }, { t: 0.8, R: [0.09, 0.44, 0.16], shake: 0.35, out: 0.5 }, { t: 1.03, R: [0.21, 0.5, 0.16], shake: 0.35, out: 0.5 }, { t: 1.28, R: [0.09, 0.44, 0.16], shake: 0.3, out: 0.5 }, { t: 1.5, R: [0.23, 0.52, 0.17], shake: 0.2, out: 0.5 }, { t: 2.3, R: [-0.24, 0.08, 0.1] }] },
  ice: { len: 2.6, in: 0.18, out: 0.35, grip: ['point', 'fist'], shot: 0.7, keys: [{ t: 0, R: [-0.15, 0.3, 0.2], L: [0.2, 0.3, 0.2] }, { t: 0.4, R: [0.0, 0.29, 0.27], L: [0.06, 0.36, 0.3], nod: 0.22, turn: 0.4 }, { t: 0.65, R: [-0.03, 0.35, 0.32], L: [0.06, 0.36, 0.3], nod: 0.2, turn: 0.4 }, { t: 0.9, R: [0.0, 0.29, 0.27], L: [0.06, 0.36, 0.3], nod: 0.22, turn: 0.4 }, { t: 1.15, R: [-0.03, 0.35, 0.32], L: [0.06, 0.36, 0.3], nod: 0.1, turn: 0.4 }, { t: 1.4, R: [0.0, 0.29, 0.27], L: [0.06, 0.36, 0.3], turn: 0.4 }, { t: 2.2, R: [0.0, 0.29, 0.27], L: [0.06, 0.36, 0.3], turn: 0.4 }, { t: 2.6, R: [-0.24, 0.1, 0.1], L: [0.24, 0.1, 0.1] }] },
  // The odd ones, for people who want them. Always done with a straight face.
  griddy: { len: 3.1, in: 0.1, out: 0.3, grip: ['open', 'open'], shot: 0.02, keys: [
    ...Array.from({ length: 9 }, (_, i) => { const heel = i % 2 === 0, r = i % 4 === 0; return { t: i * 0.21, R: heel ? [-0.29, 0.02, -0.16] : [-0.25, 0.27, 0.3], L: heel ? [0.29, 0.02, -0.16] : [0.25, 0.27, 0.3], crouch: heel ? 0.06 : 0.015, lean: heel ? 0.13 : 0.03, sway: heel ? (r ? 0.03 : -0.03) : 0, ...(heel ? (r ? { fR: [-0.03, 0.045, 0.2], pR: -0.6 } : { fL: [0.03, 0.045, 0.2], pL: -0.6 }) : {}) }; }),
    { t: 2.0, R: [-0.085, 0.665, 0.25], L: [0.085, 0.665, 0.25], out: 0.8, lean: -0.05, turn: 1 }, { t: 2.8, R: [-0.085, 0.665, 0.25], L: [0.085, 0.665, 0.25], out: 0.8, lean: 0.06, turn: 1 }, { t: 3.1, R: [-0.24, 0.1, 0.1], L: [0.24, 0.1, 0.1] }] },
  spin: { len: 2.9, in: 0.08, out: 0.35, grip: ['open', 'open'], shot: 1.6, keys: [
    { t: 0, R: [-0.28, 0.1, 0.1], L: [0.28, 0.1, 0.1] }, { t: 0.28, R: [-0.32, 0.05, -0.22], L: [0.32, 0.05, -0.22], crouch: 0.17, lean: 0.25 }, { t: 0.55, R: [-0.26, 0.8, 0.1], L: [0.26, 0.8, 0.1], up: 0.5, spin: Math.PI }, { t: 0.88, R: [-0.4, 0.42, 0], L: [0.4, 0.42, 0], spin: TAU, crouch: 0.14, fR: [-0.1, 0, 0], fL: [0.1, 0, 0] }, { t: 1.02, R: [-0.38, -0.02, -0.1], L: [0.38, -0.02, -0.1], crouch: 0.07, lean: -0.06, fR: [-0.12, 0, 0], fL: [0.12, 0, 0], out: 0.6 }, { t: 2.5, R: [-0.38, -0.02, -0.1], L: [0.38, -0.02, -0.1], crouch: 0.05, lean: -0.08, nod: -0.1, fR: [-0.12, 0, 0], fL: [0.12, 0, 0], out: 0.6 }, { t: 2.9, R: [-0.25, 0.02, 0.06], L: [0.25, 0.02, 0.06] }] },
  robot: { hold: true, loop: 1.2, last: 2.8, in: 0.12, out: 0.25, grip: ['open', 'open'], shot: 0.2, keys: [
    { t: 0, R: [-0.36, 0.62, 0.16], L: [0.36, 0.2, 0.17], out: 1, twist: 0.32, shake: -0.3 }, { t: 0.48, R: [-0.36, 0.62, 0.16], L: [0.36, 0.2, 0.17], out: 1, twist: 0.32, shake: -0.3 }, { t: 0.6, R: [-0.36, 0.2, 0.17], L: [0.36, 0.62, 0.16], out: 1, twist: -0.32, shake: 0.3, crouch: 0.03 }, { t: 1.08, R: [-0.36, 0.2, 0.17], L: [0.36, 0.62, 0.16], out: 1, twist: -0.32, shake: 0.3, crouch: 0.03 }, { t: 1.2, R: [-0.36, 0.62, 0.16], L: [0.36, 0.2, 0.17], out: 1, twist: 0.32, shake: -0.3 }] },
  chicken: { hold: true, loop: 0.36, last: 2.7, in: 0.15, out: 0.3, grip: ['fist', 'fist'], shot: 0.18, keys: [{ t: 0, R: [-0.15, 0.36, 0.1], L: [0.15, 0.36, 0.1], out: 0.25, crouch: 0.02 }, { t: 0.18, R: [-0.17, 0.38, 0.06], L: [0.17, 0.38, 0.06], out: 1, crouch: 0.09, nod: -0.12 }, { t: 0.36, R: [-0.15, 0.36, 0.1], L: [0.15, 0.36, 0.1], out: 0.25, crouch: 0.02 }] },
  guitar: { hold: true, loop: 0.34, last: 2.8, in: 0.18, out: 0.3, grip: ['fist', 'fist'], shot: 0.1, keys: [{ t: 0, R: [-0.12, 0.2, 0.23], L: [0.4, 0.42, 0.17], lean: -0.1, crouch: 0.05, nod: 0.1, fR: [-0.07, 0, 0], fL: [0.07, 0, 0] }, { t: 0.17, R: [-0.03, 0.05, 0.25], L: [0.38, 0.4, 0.18], lean: -0.04, crouch: 0.08, nod: 0.36, fR: [-0.07, 0, 0], fL: [0.07, 0, 0] }, { t: 0.34, R: [-0.12, 0.2, 0.23], L: [0.4, 0.42, 0.17], lean: -0.1, crouch: 0.05, nod: 0.1, fR: [-0.07, 0, 0], fL: [0.07, 0, 0] }] },
  floss: { hold: true, loop: 0.5, last: 2.7, in: 0.12, out: 0.3, grip: ['fist', 'fist'], shot: 0.02, keys: [
    { t: 0, R: [-0.45, 0.06, 0.1], L: [-0.03, 0.03, 0.27], sway: 0.06, roll: -0.07 }, { t: 0.25, R: [0.03, 0.03, 0.27], L: [0.45, 0.06, 0.1], sway: -0.06, roll: 0.07 }, { t: 0.5, R: [-0.45, 0.06, 0.1], L: [-0.03, 0.03, 0.27], sway: 0.06, roll: -0.07 }] },
  flex: { len: 2.6, in: 0.12, out: 0.3, grip: ['fist', 'fist'], shot: 0.4, keys: [
    { t: 0, R: [-0.3, 0.2, 0.2], L: [0.3, 0.2, 0.2], crouch: 0.06 }, { t: 0.28, R: [-0.3, 0.6, 0.06], L: [0.3, 0.6, 0.06], out: 1, lean: -0.1 }, { t: 1.1, R: [-0.3, 0.6, 0.06], L: [0.3, 0.6, 0.06], out: 1, lean: -0.1 }, { t: 1.4, R: [-0.09, 0.14, 0.26], L: [0.09, 0.14, 0.26], out: 1, lean: 0.26, crouch: 0.07 }, { t: 2.2, R: [-0.08, 0.13, 0.27], L: [0.08, 0.13, 0.27], out: 1, lean: 0.3, crouch: 0.08 }, { t: 2.6, R: [-0.24, 0, 0.1], L: [0.24, 0, 0.1] }] },
  batStance: { hold: true, in: 0.15, out: 0.15, keys: [{ t: 0, R: [-0.12, -0.02, 0.32], L: [-0.06, 0.08, 0.32], lean: 0.32, crouch: 0.09, bat: [-0.25, -1, 0.3] }] },
  batBack: { hold: true, in: 0.16, out: 0.1, keys: [{ t: 0, R: [-0.3, 0.24, 0.2], L: [-0.2, 0.3, 0.24], lean: 0.25, crouch: 0.1, twist: -0.4, bat: [-0.6, 0.75, 0.1] }] },
  batUp: { hold: true, in: 0.25, out: 0.25, keys: [{ t: 0, R: [-0.24, 0.62, 0.22], lean: -0.06, bat: [-0.12, 1, 0.12] }, { t: 0.35, R: [-0.26, 0.84, 0.16], lean: -0.12, bat: [-0.12, 1, 0.12] }] },
  batSwing: { len: 0.58, in: 0.02, out: 0.2, keys: [
    { t: 0, R: [-0.34, 0.3, 0.14], L: [-0.24, 0.36, 0.2], twist: -0.55, lean: 0.25, crouch: 0.1, bat: [-0.7, 0.7, 0] },
    { t: 0.09, R: [0.0, 0.0, 0.36], L: [0.06, 0.1, 0.34], twist: 0.1, lean: 0.4, crouch: 0.14, bat: [0.05, -0.8, 0.6] },
    { t: 0.17, R: [0.24, 0.28, 0.32], L: [0.26, 0.36, 0.26], twist: 0.6, lean: 0.2, crouch: 0.08, bat: [0.9, 0.3, 0.3] },
    { t: 0.32, R: [0.26, 0.6, 0.08], L: [0.3, 0.62, -0.02], twist: 0.9, lean: 0.05, bat: [0.4, 0.5, -0.8] },
    { t: 0.58, R: [0.2, 0.5, 0.12], L: [0.24, 0.52, 0.04], twist: 0.6, lean: 0.05, bat: [0.4, 0.6, -0.6] }] },
};

// What the Celebration tab offers: [name, odd]. Everybody else in the game sticks to the serious ones.
RL.MOVES = { fist: ['Fist pump'], shush: ['Shush the crowd'], ears: ['Can’t hear you'], point: ['Point them out'], ice: ['Ice cold'], sleep: ['Good night'], brush: ['Dust it off'], arms: ['Arms crossed'], raise: ['Raise a fist'], hips: ['Hands on hips'], nod: ['Just a nod'], still: ['No reaction'],
  griddy: ['Griddy', 1], spin: ['Jump and spin', 1], robot: ['Robot', 1], floss: ['Floss', 1], guitar: ['Air guitar', 1], chicken: ['Chicken', 1], flex: ['Muscles', 1] };
const _v = new THREE.Vector3(), _d = new THREE.Vector3(), _p = new THREE.Vector3(), _a = new THREE.Vector3(), _e = new THREE.Vector3(), _t = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0), _q = new THREE.Quaternion(), _m = new THREE.Matrix4();

// Two-bone IK: from A reach towards T, bending towards the pole. Writes the middle joint and the end.
function solveLimb(A, T, l1, l2, pole, mid, end) {
  _d.subVectors(T, A); let len = _d.length() || 0.001; _d.divideScalar(len); len = clamp(len, 0.06, l1 + l2 - 0.002);
  const m = (l1 * l1 - l2 * l2 + len * len) / (2 * len), h = Math.sqrt(Math.max(0, l1 * l1 - m * m));
  _p.copy(pole).addScaledVector(_d, -pole.dot(_d)).normalize();
  mid.copy(A).addScaledVector(_d, m).addScaledVector(_p, h); end.copy(A).addScaledVector(_d, len);
}

// Limbs hang from A down to B, which keeps hands, stripes and shoes facing the right way.
const _down = new THREE.Vector3(0, -1, 0), HEAD_Y = 0.268;
function placeLimb(mesh, A, B) { mesh.position.addVectors(A, B).multiplyScalar(0.5); _v.subVectors(B, A).normalize(); mesh.quaternion.setFromUnitVectors(_down, _v); }


class Kid {
  static you = { name: '', look: CAST[0].name }; // what the player picked
  static deck = [];
  static look() { if (typeof MAIN !== 'undefined') return (Kid.you.main ||= { ...MAIN }); return CAST.find((c) => c.name === Kid.you.look) || CAST[0]; }
  // Everyone else is dealt from the cast, so no two of the same kid turn up in one game (unless the cast is too small).
  static deal() { if (!Kid.deck.length) { const mine = (Kid.you.name || '').toLowerCase(), me = Kid.look(); Kid.deck = shuffle(CAST.filter((c) => c !== me && !(c.kind === me.kind && c.topC === me.topC && c.cut === me.cut) && c.name.toLowerCase() !== mine)); } return Kid.deck.pop() || CAST[0]; }
  constructor(scene, o = {}) {
    this.scene = scene;
    const who = o.who || (o.player ? Kid.look() : Kid.deal()); this.o = o = { ...BASE, ...who, ...(o.player ? { name: Kid.you.name || who.name } : {}), ...o };
    o.size *= o.scale || 1; this.name = o.name; this.isPlayer = !!o.player;
    this.pos = new THREE.Vector3(o.x || 0, 0, o.z || 0); this.prev = this.pos.clone(); this.view = this.pos.clone();
    this.vel = new THREE.Vector3(); this.want = { x: 0, z: 0 }; this.vy = 0; this.g = 13;
    this.speed = o.speed || 5; this.accel = o.accel || 34; this.radius = 0.32;
    this.yaw = o.yaw || 0; this.face = null; this.look = null;
    this.phase = rand(TAU); this.idle = rand(9); this.actions = []; this.reachW = 0; this.reachAt = new THREE.Vector3();
    this.leanF = new Spring(0, 130, 15); this.leanS = new Spring(0, 130, 13); this.tilt = new Spring(0, 150, 17); this.land = new Spring(0, 260, 17); this.hatS = new Spring(0, 170, 9);
    this.tiltGoal = 0; this.down = 0; this.lockT = 0; this.lungeT = 0; this.stun = 0; this.mouth = 0; this.mouthGoal = 0.15; this.blink = rand(1, 4); this.lastVel = new THREE.Vector3(); this.air = 0; this.headYaw = 0; this.headPitch = 0;
    this.build();
  }
  // ---- movement (fixed step) ----
  go(x, z, speed = this.speed, slowIn = 0.9) { const dx = x - this.pos.x, dz = z - this.pos.z, d = Math.hypot(dx, dz); if (d < 0.06) { this.want.x = this.want.z = 0; return d; } const s = speed * clamp(d / slowIn, 0.12, 1); this.want.x = (dx / d) * s; this.want.z = (dz / d) * s; return d; }
  move(dx, dz, speed = this.speed) { this.want.x = dx * speed; this.want.z = dz * speed; }
  stop() { this.want.x = this.want.z = 0; }
  jump(v) { this.vy = v; this.pos.y = Math.max(this.pos.y, 0.001); this.land.v = -1.5; RL.audio.whoosh(0.8); RL.fx.dust(this.pos.x, this.pos.z, 4, 0.7); }
  // Throw the body in a direction: used for dives, tags and sidesteps.
  lunge(dx, dz, speed, time, recover = 0, dive = false) {
    const d = Math.hypot(dx, dz) || 1; this.lx = dx / d; this.lz = dz / d; this.ls = speed; this.lungeT = this.lungeLen = time; this.recover = recover; this.diving = dive;
    if (dive) { this.act('dive'); this.tiltGoal = 1.35; this.down = 1; this.vy = 2.1; this.pos.y = Math.max(this.pos.y, 0.001); }
    RL.audio.whoosh(); RL.fx.dust(this.pos.x, this.pos.z, 5, 0.9);
  }
  fall(dx, dz, time = 0.9) { const d = Math.hypot(dx, dz) || 1; this.lungeT = 0; this.diving = false; this.vel.set((dx / d) * 3.6, 0, (dz / d) * 3.6); this.stun = time; this.act('tumble'); this.tiltGoal = 1.4; this.down = 1; this.vy = 2.4; this.pos.y = 0.001; this.mouthGoal = 1; RL.audio.thud(); RL.fx.dust(this.pos.x, this.pos.z, 9, 1.2); }
  getUp() { this.tiltGoal = 0; this.down = 0; this.end('dive'); this.end('tumble'); this.mouthGoal = 0.15; }
  get busy() { return this.lungeT > 0 || this.stun > 0; }
  step(dt) {
    this.prev.copy(this.pos); const v = this.vel;
    if (this.lungeT > 0) {
      this.lungeT -= dt; const s = this.ls * (this.diving ? 1 : 0.55 + 0.45 * Math.sin(Math.PI * clamp(this.lungeT / this.lungeLen)));
      v.x = this.lx * s; v.z = this.lz * s;
      if (this.lungeT <= 0) { this.stun = this.recover; if (this.diving) { RL.fx.dust(this.pos.x, this.pos.z, 8, 1); RL.audio.thud(); } }
    } else if (this.stun > 0) {
      this.stun -= dt; const f = Math.exp(-(this.down ? 5 : 9) * dt); v.x *= f; v.z *= f;
      if (this.down && this.stun < 0.34) this.getUp();
      if (this.stun <= 0) { this.diving = false; if (this.down) this.getUp(); }
    } else {
      // Push towards the wanted velocity; braking and turning bite harder than speeding up.
      const dx = this.want.x - v.x, dz = this.want.z - v.z, d = Math.hypot(dx, dz), turning = v.x * this.want.x + v.z * this.want.z < 0;
      const a = this.accel * (turning ? 1.5 : 1) * (this.pos.y > 0 ? 0.35 : 1) * dt;
      if (d > a) { v.x += (dx / d) * a; v.z += (dz / d) * a; } else { v.x = this.want.x; v.z = this.want.z; }
    }
    this.pos.x += v.x * dt; this.pos.z += v.z * dt;
    if (this.pos.y > 0 || this.vy > 0) {
      this.pos.y += this.vy * dt - 0.5 * this.g * dt * dt; this.vy -= this.g * dt;
      if (this.pos.y <= 0) { this.pos.y = 0; this.land.v = clamp(-this.vy * 0.55, 0.6, 4); if (this.vy < -3) { RL.fx.dust(this.pos.x, this.pos.z, 6, 0.8); RL.audio.step(3); } this.vy = 0; if (this.onLand) this.onLand(); }
    }
  }
  static separate(kids, push = 0.5) {
    for (let i = 0; i < kids.length; i++) for (let j = i + 1; j < kids.length; j++) {
      const a = kids[i], b = kids[j]; if (Math.abs(a.pos.y - b.pos.y) > 0.6 || a.ghost || b.ghost) continue;
      const dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z, d = Math.hypot(dx, dz), min = a.radius + b.radius;
      if (d < min && d > 1e-4) { const s = ((min - d) / d) * push * 0.5; a.pos.x -= dx * s; a.pos.z -= dz * s; b.pos.x += dx * s; b.pos.z += dz * s; }
    }
  }

  // ---- animation ----
  act(name, mirror = false) { const old = this.actions.find((a) => a.name === name); if (old && ACTIONS[name].hold) { old.ending = false; old.mirror = mirror; return; } if (old) this.actions.splice(this.actions.indexOf(old), 1); this.actions.push({ name, t: 0, w: old ? old.w : 0, mirror }); }
  end(name) { this.actions.forEach((a) => { if (a.name === name || !name) a.ending = true; }); }
  celebrate() { this.act(this.o.party && ACTIONS[this.o.party] ? this.o.party : 'fist'); if (this.o.party === 'shush') RL.audio.shh?.(); else if (!/still|sleep|nod/.test(this.o.party)) this.say('win'); }
  // The hand shapes asked for by whatever they are doing: right hand, then left.
  get grip() { return this.actions.findLast((a) => !a.ending && ACTIONS[a.name].grip) ? ACTIONS[this.actions.findLast((a) => !a.ending && ACTIONS[a.name].grip).name].grip : null; }
  say(what) { RL.audio.voice?.(what, this); }
  has(name) { return this.actions.some((a) => a.name === name && !a.ending); }
  reach(x, y, z) { this.reachAt.set(x, y, z); this.reachOn = 1; }
  handWorld(i, out) { this.root.updateWorldMatrix(true, true); return this.torso.localToWorld(out.copy(this.arms[i].end).add(_v.set(0, 0, 0.06))); }

  render(alpha, dt) {
    const view = this.view.lerpVectors(this.prev, this.pos, alpha), v = this.vel, sp = Math.hypot(v.x, v.z);
    this.idle += dt; const moving = smooth((sp - 0.15) / 1.1), run = smooth((sp - 1.8) / 3.2), air = (this.air = damp(this.air, this.pos.y > 0.06 && !this.down ? 1 : 0, 18, dt));
    // facing
    let goal = this.yaw;
    if (this.face) goal = Math.atan2(this.face.x - view.x, this.face.z - view.z); else if (sp > 0.35) goal = Math.atan2(v.x, v.z);
    if (this.yawLock !== undefined) goal = this.yawLock;
    this.yaw = dampAngle(this.yaw, goal, this.lungeT > 0 && this.diving ? 30 : 13, dt);
    const sy = Math.sin(this.yaw), cy = Math.cos(this.yaw);
    const lf = v.x * sy + v.z * cy, ls = v.x * cy - v.z * sy; // speed along facing / to the side
    const ax = (v.x - this.lastVel.x) / Math.max(dt, 0.004), az = (v.z - this.lastVel.z) / Math.max(dt, 0.004); this.lastVel.copy(v);
    const af = clamp(ax * sy + az * cy, -30, 30), as = clamp(ax * cy - az * sy, -30, 30);
    const leanF = this.leanF.update(lf * 0.05 + af * 0.011, dt), leanS = this.leanS.update(as * 0.013 + ls * 0.012, dt);
    const land = this.land.update(0, dt), tilt = this.tilt.update(this.tiltGoal, dt), lying = clamp(tilt / 1.35);

    // action layer: blend every running action's sampled pose
    const pose = { lean: 0, twist: 0, crouch: 0, roll: 0, hat: 0, out: 0, sway: 0, nod: 0, shake: 0, up: 0, spin: 0, tip: 0, low: 0, turn: 0, pR: 0, pL: 0 }, foot = [[0, 0, 0], [0, 0, 0]], hands = [null, null]; let legR = null, legW = 0, batGoal = null, handW = [0, 0];
    this.actions = this.actions.filter((a) => {
      const A = ACTIONS[a.name]; a.t += dt; a.n = (a.n || 0) + dt; if (A.last && a.n > A.last) a.ending = true; if (A.loop) a.t %= A.loop; if (!A.hold && a.t > A.len - A.out) a.ending = true;
      a.w = clamp(a.w + (a.ending ? -dt / A.out : dt / A.in)); if (a.ending && a.w <= 0) return false;
      const K = A.keys; let i = 0; while (i < K.length - 1 && K[i + 1].t < a.t) i++;
      const k0 = K[i], k1 = K[Math.min(i + 1, K.length - 1)], f = k1 === k0 ? 0 : smooth((a.t - k0.t) / (k1.t - k0.t)), w = smooth(a.w), sg = a.mirror ? -1 : 1;
      for (const n of ['lean', 'twist', 'crouch', 'roll', 'hat', 'out', 'sway', 'nod', 'shake', 'up', 'spin', 'tip', 'low', 'turn', 'pR', 'pL']) pose[n] = lerp(pose[n], (n === 'spin' && k0[n] === TAU ? 0 : lerp(k0[n] || 0, k1[n] === undefined && n === 'spin' ? k0[n] || 0 : k1[n] || 0, f)) * (n === 'twist' || n === 'roll' || n === 'sway' ? sg : 1), w);
      [['R', 0], ['L', 1]].forEach(([n, idx]) => { if (!k0[n]) return; const b = k1[n] || k0[n], to = a.mirror ? 1 - idx : idx, p = [0, 1, 2].map((q) => lerp(k0[n][q], b[q], f) * (q === 0 ? sg : 1)); if (!hands[to]) { hands[to] = p; handW[to] = w; } else { hands[to] = hands[to].map((h, q) => lerp(h, p[q], w)); handW[to] = Math.max(handW[to], w); } });
      ['fR', 'fL'].forEach((n, j) => foot[j].forEach((q, z) => (foot[j][z] = lerp(q, lerp(k0[n]?.[z] || 0, k1[n]?.[z] || 0, f), w))));
      if (k0.legR) { legR = k0.legR.map((q, j) => lerp(q, k1.legR[j], f)); legW = w; }
      if (k0.bat) batGoal = k0.bat.map((q, j) => lerp(q, k1.bat[j], f));
      return true;
    });

    // run cycle: phase advances with ground covered, so a planted foot stays put
    const own = sp / this.o.size, stride = 0.62 + 0.27 * own, stance = lerp(0.62, 0.38, run), before = this.phase;
    this.phase += (own / stride) * TAU * dt * (1 - air);
    if (sp > 1.5 && this.pos.y <= 0 && !this.down && Math.floor(before / Math.PI) !== Math.floor(this.phase / Math.PI)) { RL.audio.step(this.isPlayer ? run * 1.5 : run * 0.35, this); if (run > 0.6 && Math.random() < 0.6) RL.fx.dust(view.x, view.z, 1, 0.5); }
    const breathe = Math.sin(this.idle * 2.1) * 0.007;
    const bob = -Math.cos(2 * (this.phase - Math.PI * stance)) * lerp(0.012, 0.045, run) * moving;
    const crouch = pose.crouch + land * 0.7 + moving * 0.025 + Math.abs(leanS) * 0.08;
    const hipY = lerp(clamp(lerp(0.665, 0.6, moving) - crouch + bob + breathe, 0.3, 0.68), 0.17, lying);
    this.root.position.set(view.x, view.y + pose.up, view.z); this.root.rotation.y = this.yaw + pose.spin;
    this.body.position.set(pose.sway, hipY, 0); this.body.rotation.set(tilt, 0, 0);
    const dirF = sp > 0.1 ? lf / sp : 1, dirS = sp > 0.1 ? ls / sp : 0;
    this.legs.forEach((L, i) => {
      const p = (((this.phase / TAU + i * 0.5) % 1) + 1) % 1, half = (stride * stance) / 2; let off, y, pitch;
      if (p < stance) { off = lerp(half, -half, p / stance); y = 0; pitch = smooth((p / stance - 0.6) / 0.4) * 0.55 * run; }
      else { const u = (p - stance) / (1 - stance); off = lerp(-half, half, smooth(u)); y = Math.sin(Math.PI * u) * lerp(0.07, 0.24, run) + Math.sin(Math.PI * Math.min(1, u * 1.6)) * 0.07 * run; pitch = lerp(0.9, -0.25, smooth(u)) * run; }
      const wide = 0.1 + pose.crouch * 0.5 + (1 - moving) * 0.012;
      const x = L.s * wide - pose.sway + dirS * off * moving, z = dirF * off * moving + (1 - moving) * L.s * pose.crouch * -0.3, fy = 0.07 + y * moving - hipY;
      L.t.set(x + foot[i][0], fy + foot[i][1], z + foot[i][2]); pitch += i ? pose.pL : pose.pR;
      if (air > 0.01) { _t.set(L.s * 0.1, i === 0 ? -0.32 : -0.44, i === 0 ? 0.2 : -0.1); L.t.lerp(_t, air); pitch = lerp(pitch, 0.6, air); }
      if (lying > 0.02) { _t.set(L.s * (0.12 + 0.05 * Math.sin(this.idle * 14) * (this.lungeT > 0 ? 1 : 0)), -0.56, -0.04 + 0.1 * L.s); L.t.lerp(_t, lying); pitch = lerp(pitch, 0.9, lying); }
      if (legR && i === 0) { _t.set(legR[0], legR[1] - 0.53, legR[2]); L.t.lerp(_t, legW); pitch = lerp(pitch, 0, legW); }
      solveLimb(L.hip, L.t, 0.3, 0.31, _a.set(L.s * 0.12, 0, 1), L.knee, L.end);
      placeLimb(L.up, L.hip, L.knee); placeLimb(L.lo, L.knee, L.end);
      L.pitch = pitch; L.foot.position.set(L.end.x, L.end.y - 0.005, L.end.z + 0.045 * Math.cos(pitch)); L.foot.rotation.set(pitch, 0, 0);
    });
    const c1 = Math.cos(this.phase), twist = -c1 * lerp(0.08, 0.24, run) * moving + pose.twist;
    this.pelvis.rotation.y = c1 * 0.18 * moving;
    this.torso.rotation.set(leanF * (1 - lying) + pose.lean + air * 0.08, twist, clamp(-leanS, -0.5, 0.5) + pose.roll, 'YXZ');
    this.chest.scale.set(1 + breathe, 1 - land * 0.12, 1 + breathe * 2);

    // arms: opposite swing to the legs, then the action pose, then reaching for a point in the world
    this.reachW = damp(this.reachW, this.reachOn ? 1 : 0, this.reachOn ? 26 : 9, dt); this.reachOn = 0;
    let localReach = null;
    if (this.reachW > 0.01) { this.torso.updateWorldMatrix(true, false); localReach = this.torso.worldToLocal(_e.copy(this.reachAt)).clone(); }
    this.arms.forEach((A, i) => {
      const sw = c1 * (i === 0 ? -1 : 1), amp = lerp(0.1, 0.27, run) * moving;
      _t.set(A.s * (lerp(0.228, 0.222, run) + ((this.bulk || 1) - 1) * 0.07), lerp(-0.055, 0.17, run) + Math.max(0, sw) * 0.13 * run + breathe * 2, 0.03 + run * 0.07 + sw * amp);
      if (air > 0.01) { _a.set(A.s * 0.42, 0.44, 0.08); _t.lerp(_a, air * 0.8); }
      if (hands[i]) { _a.set(...hands[i]); _t.lerp(_a, handW[i]); }
      if (localReach && (i === (this.reachHand ?? 0) || this.reachBoth)) { _a.copy(localReach); if (this.reachBoth) _a.x += A.s * 0.07; _t.lerp(_a, this.reachW); }
      A.t.lerp(_t, 1 - Math.exp(-(handW[i] > 0.2 || this.reachW > 0.2 ? 60 : 26) * dt));
      solveLimb(A.sh, A.t, 0.215, 0.225, (A.pole ||= new THREE.Vector3()).set(A.s * lerp(lerp(0.32, 1, pose.out), 0.25, pose.low), lerp(-0.3, -1, pose.low), lerp(lerp(-1, -0.15, pose.out), 0.55, pose.low)), A.elbow, A.end);
      placeLimb(A.up, A.sh, A.elbow); placeLimb(A.lo, A.elbow, A.end); A.hand.position.copy(A.end);
      // Palms: facing the thighs when the arm hangs, facing each other when it points ahead, facing forward when it is up.
      _d.subVectors(A.elbow, A.end).normalize(); const up = -_d.y; _p.set(-A.s * Math.max(0, up) * 1.3, 1 - Math.abs(up), Math.max(0, -up) + 0.15); _p.addScaledVector(_d, -_p.dot(_d)).normalize(); _a.crossVectors(_d, _p); _m.makeBasis(_a, _d, _p); A.hand.quaternion.setFromRotationMatrix(_m); if (pose.turn && hands[i]) A.hand.rotateY(A.s * pose.turn * 1.57);
    });
    if (this.bat) {
      if (!batGoal) batGoal = [-0.15, 0.55 + 0.1 * c1, 0.7]; _a.set(...batGoal).normalize(); this.batDir.lerp(_a, 1 - Math.exp(-45 * dt)).normalize();
      this.bat.position.copy(this.arms[0].end); this.bat.quaternion.setFromUnitVectors(_up, this.batDir);
    }

    // head: look at things, blink, bob the hat
    let hy = 0, hp = 0;
    if (this.look) { const dx = this.look.x - view.x, dz = this.look.z - view.z, dy = (this.look.y || 1) - (view.y + 1.25); hy = clamp(wrapAngle(Math.atan2(dx, dz) - this.yaw - twist), -1.15, 1.15); hp = clamp(-Math.atan2(dy, Math.hypot(dx, dz)), -0.95, 0.5); }
    else if (moving < 0.2) hy = Math.sin(this.idle * 0.55) * 0.45 * Math.sin(this.idle * 0.23);
    this.headYaw = damp(this.headYaw, hy, 11, dt); this.headPitch = damp(this.headPitch, hp, 11, dt);
    this.head.rotation.set(this.headPitch + pose.nod - (this.torso.rotation.x + tilt * 0.55) * 0.75, this.headYaw + pose.shake, pose.tip - this.torso.rotation.z * 0.6, 'YXZ');
    const hatV = this.hatS.update(clamp(-bob * 5 - this.vy * 0.02 * (this.pos.y > 0 ? 1 : 0), -0.2, 0.2), dt); this.hat.position.y = Math.max(0, hatV * 0.1); this.hat.rotation.x = -leanF * 0.12 + hatV * 0.25 + pose.hat * 0.6;
    if (this.tail) this.tail.rotation.set(0.3 + run * 0.65 - leanF * 0.2 + hatV, 0, leanS * 0.9 + c1 * 0.25 * moving);
    if (this.plaits) this.plaits.forEach((m, i) => m?.rotation.set(0.05 + run * 0.7 + hatV, 0, (i ? 1 : -1) * 0.28 + c1 * 0.15 * moving));
    this.blink -= dt; if (this.blink < 0) this.blink = rand(1.5, 5); this.mouth = damp(this.mouth, this.mouthGoal, 14, dt);
  }
  dispose() { this.scene.remove(this.root); this.limbs?.forEach(({ l }) => l.geo.dispose()); }
}
