// Render the original paths at build time. Plymouth only needs small PNGs.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [
  out = join(import.meta.dirname, 'pollen'),
  logo = join(import.meta.dirname, '../pollen/brand/logo/pollen-logo.svg'),
  script = join(import.meta.dirname, 'pollen.script.in'),
] = process.argv.slice(2);
const paths = new Map(
  Array.from(readFileSync(logo, 'utf8').matchAll(/<path id="([^"]+)"[^>]* d="([^"]+)"/g), ([, id, d]) => [
    id,
    d,
  ]),
);
const petals = ['upper-right', 'lower-right', 'bottom', 'lower-left', 'upper-left'];
const fps = 25;
const opening = 40;
const sweep = 80;
const closing = 30;
const frameCount = opening + sweep + closing;
const tau = 2 * Math.PI;
const orange = '#fd9900';
const light = '#ffe2b7';

function smooth(t) {
  const u = Math.max(0, Math.min(1, t));
  return u * u * (3 - 2 * u);
}

// A petal reaches a little past its final size before settling.
function bloom(t) {
  const u = Math.max(0, Math.min(1, t)) - 1;
  return 1 + u * u * (2.55 * u + 1.55);
}

function path(id, fill, scale, angle, opacity = 1) {
  if (!paths.has(id)) throw new Error(`Missing logo path: ${id}`);
  if (opacity <= 0) return '';
  return `<path fill="${fill}" opacity="${opacity}" d="${paths.get(id)}"
    transform="rotate(${angle}) scale(${scale}) translate(-653 -655)"/>`;
}

// Keep particles inside the sprite. They brighten and disappear before wrapping.
function grain(x, y, radius, alpha, star) {
  if (alpha <= 0) return '';
  if (!star) return `<circle cx="${x}" cy="${y}" r="${radius}" fill="${orange}" opacity="${alpha}"/>`;
  return `<path transform="translate(${x} ${y}) scale(${radius * alpha})" fill="${light}"
    d="M0 -1 Q.1 -.1 1 0 Q.1 .1 0 1 Q-.1 .1 -1 0 Q-.1 -.1 0 -1Z"/>`;
}

function render(frame) {
  const time = frame / fps;
  const phase = (frame - opening) / sweep;
  const close = (frame - opening - sweep) / closing;
  const angle = tau * phase - Math.PI / 2;
  const breath = (1 - Math.cos(tau * phase)) / 2;
  const settle = smooth((time - 0.8) / 0.8) * (1 - smooth(close / 0.8));
  const x = 653 + 402 * Math.cos(angle);
  const y = 655 + 402 * Math.sin(angle);
  // The travelling light crosses the gaps and the petals in one continuous pass.
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="-760 -760 1520 1520">
    <defs>
      <radialGradient id="frame" gradientUnits="userSpaceOnUse" cx="${x}" cy="${y}" r="365">
        <stop stop-color="${light}"/><stop offset=".46" stop-color="#f3b35a"/>
        <stop offset="1" stop-color="#8a8a8a"/>
      </radialGradient>
      <radialGradient id="petal" gradientUnits="userSpaceOnUse" cx="${x}" cy="${y}" r="355">
        <stop stop-color="#ffcf72"/><stop offset="1" stop-color="${orange}"/>
      </radialGradient>
      <radialGradient id="halo">
        <stop stop-color="${orange}" stop-opacity=".16"/>
        <stop offset="1" stop-color="${orange}" stop-opacity="0"/>
      </radialGradient>
    </defs>`;
  const flash = Math.sin(Math.PI * smooth(time / 1.25));
  svg += `<circle r="${690 * bloom(time / 1.02)}" fill="url(#halo)" opacity="${flash + 0.14 * breath * settle}"/>`;

  for (let i = 0; i < 5; i++) {
    const t = (time - 0.46 - 0.055 * i) / 0.72;
    const remaining = 1 - smooth(t);
    const release = smooth((close - i * 0.05) / 0.42);
    svg += path(
      `outer-segment-${i + 1}`,
      'url(#frame)',
      1 + 0.48 * remaining + 0.05 * breath * settle + 0.36 * release,
      14 * (remaining ** 2 + release ** 2),
      smooth(t * 1.6) * (1 - release),
    );
  }
  for (const [i, petal] of petals.entries()) {
    const t = (time - 0.14 - i * 0.055) / 0.68;
    const fold = smooth((close - 0.2 - i * 0.05) / 0.45);
    svg += path(
      `petal-${petal}`,
      'url(#petal)',
      bloom(t) * (1 - fold),
      45 * (smooth(t) - 1 + fold),
      smooth(t * 3),
    );
  }
  // The pentagon turns in 72° steps. Both ends meet at the same size and orientation, at rest.
  const seed = 0.24;
  const size = seed + (1 - seed) * bloom(smooth(time / 0.46)) * smooth((1 - close) / 0.24);
  const turn = smooth(time / 0.55) - 1 + smooth((close - 0.54) / 0.46);
  svg += path('center-pentagon', orange, size, 72 * turn);

  // A single burst on opening, then a few grains drifting off the flower.
  for (let i = 0; i < 12; i++) {
    const t = (time - 0.39 - (i % 5) * 0.062) / (0.62 + (i % 3) * 0.14);
    if (t <= 0 || t >= 1) continue;
    const a = i * 2.4 + 0.33 * t;
    const r = 388 + (178 + (i % 4) * 41) * (1 - (1 - t) ** 2);
    svg += grain(
      r * Math.cos(a),
      r * Math.sin(a) - 30 * t,
      i % 4 ? 8 + (i % 3) * 3 : 32,
      Math.sin(t * Math.PI),
      i % 4 === 0,
    );
  }
  for (let i = 0; i < 5; i++) {
    const t = (phase + 2 - i / 5 + 0.06) % 1;
    if (t >= 0.43) continue;
    const life = t / 0.43;
    const a = (tau * i) / 5 - Math.PI / 2 + 0.16 * life;
    const r = 466 + 190 * life;
    const star = i === 0 || i === 3;
    svg += grain(
      r * Math.cos(a),
      r * Math.sin(a) - 63 * life * life,
      star ? 25 : 10,
      settle * Math.sin(Math.PI * life),
      star,
    );
  }
  return svg + '</svg>';
}

mkdirSync(out, { recursive: true });
for (let frame = 0; frame < frameCount; frame++) {
  execFileSync('rsvg-convert', ['-o', join(out, `pollen-${frame}.png`)], {
    input: render(frame),
    timeout: 10000,
  });
}
writeFileSync(
  join(out, 'pollen.script'),
  readFileSync(script, 'utf8')
    .replace('@fps@', fps)
    .replace('@opening@', opening)
    .replace('@frames@', frameCount),
);
writeFileSync(
  join(out, 'pollen.plymouth'),
  `[Plymouth Theme]
Name=Pollen
Description=The Pollen flower opens at startup
ModuleName=script

[script]
ImageDir=/usr/share/plymouth/themes/pollen
ScriptFile=/usr/share/plymouth/themes/pollen/pollen.script
`,
);
