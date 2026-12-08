// Windows 11 / Fluent style thin icons for Thorium, generated directly as
// Chromium .icon DSL (no raster/stroke libraries): capsules + arcs, 1.5 px.
import { writeFile, mkdir } from "node:fs/promises";
import { parseIcon } from "./icon2svg.mjs";
import { Resvg } from "@resvg/resvg-js";

const W = 1.5;          // stroke width
const H = W / 2;        // half width
const r2 = (n) => (Math.round(n * 100) / 100).toString();

function capsule(ax, ay, bx, by, h = H) {
  const dx = bx - ax, dy = by - ay;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len, uy = dy / len;
  const nx = -uy * h, ny = ux * h;
  const a1x = ax + nx, a1y = ay + ny;
  const b1x = bx + nx, b1y = by + ny;
  const b2x = bx - nx, b2y = by - ny;
  const a2x = ax - nx, a2y = ay - ny;
  const bt1x = bx + ux * h, bt1y = by + uy * h; // cap apex at B
  const at1x = ax - ux * h, at1y = ay - uy * h; // cap apex at A
  return [
    `MOVE_TO, ${r2(a1x)}, ${r2(a1y)},`,
    `LINE_TO, ${r2(b1x)}, ${r2(b1y)},`,
    `ARC_TO, ${r2(h)}, ${r2(h)}, 0, 0, 0, ${r2(bt1x)}, ${r2(bt1y)},`,
    `ARC_TO, ${r2(h)}, ${r2(h)}, 0, 0, 0, ${r2(b2x)}, ${r2(b2y)},`,
    `LINE_TO, ${r2(a2x)}, ${r2(a2y)},`,
    `ARC_TO, ${r2(h)}, ${r2(h)}, 0, 0, 0, ${r2(at1x)}, ${r2(at1y)},`,
    `ARC_TO, ${r2(h)}, ${r2(h)}, 0, 0, 0, ${r2(a1x)}, ${r2(a1y)},`,
    `CLOSE,`,
  ].join("\n");
}

function polyline(points, { closed = false, h = H } = {}) {
  const pts = closed ? [...points, points[0]] : points;
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i];
    const [bx, by] = pts[i + 1];
    if (Math.hypot(bx - ax, by - ay) < 0.01) continue;
    out.push(capsule(ax, ay, bx, by, h));
  }
  return out.join("\n");
}

function arc(cx, cy, r, a0Deg, a1Deg, { h = H, steps = null } = {}) {
  const a0 = (a0Deg * Math.PI) / 180;
  const a1 = (a1Deg * Math.PI) / 180;
  const span = Math.abs(a1 - a0);
  const n = steps || Math.max(4, Math.ceil((span / (Math.PI * 2)) * 96));
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n;
    pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
  }
  return polyline(pts, { h });
}

function starPoints(cx, cy, rOut, rIn, points = 5) {
  const pts = [];
  for (let i = 0; i < points * 2; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / points;
    const r = i % 2 === 0 ? rOut : rIn;
    pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
  }
  return pts;
}

function dots(cxList, cy, r = 1.35) {
  return cxList.map((x) => `CIRCLE, ${r2(x)}, ${r2(cy)}, ${r2(r)},`).join("\n");
}

const COLORS = {
  blue: "0xFF, 0x1A, 0x73, 0xE8",
  red: "0xFF, 0xE5, 0x1C, 0x23",
  black: "0xFF, 0x00, 0x00, 0x00",
};

const HEADER = `// Copyright 2026 The Chromium Authors and Alex313031
// Use of this source code is governed by a BSD-style license that can be
// found in the LICENSE file.
//
// Windows 11 / Fluent style: 20x20 grid, 1.5 px stroke, round caps and joins.
`;

const ICONS = {
  back_arrow: { color: "blue", body: polyline([[12.5, 4.25], [6.9, 10], [12.5, 15.75]]) },
  forward_arrow: { color: "blue", body: polyline([[7.5, 4.25], [13.1, 10], [7.5, 15.75]]) },
  submenu_arrow: { color: "blue", body: polyline([[8.1, 5.6], [12.5, 10], [8.1, 14.4]]) },
  close: { color: "red", body: polyline([[5.7, 5.7], [14.3, 14.3]]) + "\n" + polyline([[14.3, 5.7], [5.7, 14.3]]) },
  navigate_stop: { color: "red", body: polyline([[5.7, 5.7], [14.3, 14.3]]) + "\n" + polyline([[14.3, 5.7], [5.7, 14.3]]) },
  navigate_home: {
    color: "blue",
    body: polyline([[4.6, 9.7], [10, 5.2], [15.4, 9.7], [15.4, 15.3], [11.7, 15.3], [11.7, 11.5], [8.3, 11.5], [8.3, 15.3], [4.6, 15.3], [4.6, 9.7]]),
  },
  reload: {
    color: "blue",
    body:
      arc(10, 10, 5.6, 300, 630) +
      "\n" +
      "MOVE_TO, 11.7, 7.05,\nLINE_TO, 15.4, 6.65,\nLINE_TO, 13.9, 3.25,\nCLOSE,",
  },
  trash_can: {
    color: "red",
    body: [
      polyline([[4.5, 6.4], [15.5, 6.4]]),
      polyline([[8.2, 6.4], [8.2, 4.95], [8.95, 4.2], [11.05, 4.2], [11.8, 4.95], [11.8, 6.4]]),
      polyline([[6.0, 6.4], [6.6, 15.0], [6.95, 15.75], [13.05, 15.75], [13.4, 15.0], [14.0, 6.4]]),
      polyline([[8.7, 9.1], [8.7, 13.1]]),
      polyline([[11.3, 9.1], [11.3, 13.1]]),
    ].join("\n"),
  },
  extension: {
    color: "blue",
    body: [
      // Top edge with a puzzle knob, right edge with a notch, bottom and left.
      polyline([[4.6, 7.6], [4.6, 5.4], [5.4, 4.6], [8.2, 4.6]]),
      arc(10, 4.6, 1.8, 180, 360),
      polyline([[11.8, 4.6], [14.6, 4.6], [15.4, 5.4], [15.4, 8.2]]),
      arc(15.4, 10, 1.8, 90, 270),
      polyline([[15.4, 11.8], [15.4, 14.6], [14.6, 15.4], [5.4, 15.4], [4.6, 14.6], [4.6, 7.6]]),
    ].join("\n"),
  },
  star: { color: "black", body: polyline(starPoints(10, 10.4, 7.15, 3.15), { closed: true }) },
  star_active: {
    color: "black",
    fill: true,
    body: (() => {
      const pts = starPoints(10, 10.4, 6.4, 2.95);
      const [first, ...rest] = pts;
      return [
        `MOVE_TO, ${r2(first[0])}, ${r2(first[1])},`,
        ...rest.map(([x, y]) => `LINE_TO, ${r2(x)}, ${r2(y)},`),
        "CLOSE,",
      ].join("\n");
    })(),
  },
  browser_tools: { color: "blue", fill: true, body: dots([4.7, 10, 15.3], 10) },
  volume_up: {
    color: "blue",
    body: [
      polyline([[4.2, 8.1], [6.7, 8.1], [10, 5.2], [10, 14.8], [6.7, 11.9], [4.2, 11.9], [4.2, 8.1]]),
      arc(10, 10, 2.9, -52, 52),
      arc(10, 10, 5.1, -48, 48),
    ].join("\n"),
  },
  volume_off: {
    color: "blue",
    body: [
      polyline([[4.2, 8.1], [6.7, 8.1], [10, 5.2], [10, 14.8], [6.7, 11.9], [4.2, 11.9], [4.2, 8.1]]),
      polyline([[12.4, 7.6], [16.4, 12.4]]),
      polyline([[16.4, 7.6], [12.4, 12.4]]),
    ].join("\n"),
  },
  back_to_tab: {
    color: "blue",
    body: [
      polyline([[10.6, 5.4], [15.2, 5.4], [15.6, 5.8], [15.6, 14.2], [15.2, 14.6], [10.6, 14.6]]),
      polyline([[4.4, 10], [12.6, 10]]),
      polyline([[8.6, 6.4], [12.2, 10], [8.6, 13.6]]),
    ].join("\n"),
  },
  find_in_page: {
    color: "blue",
    body: [
      arc(9.4, 9.4, 4.4, 0, 360),
      polyline([[12.6, 12.6], [15.8, 15.8]]),
      polyline([[7.2, 7.6], [11.6, 7.6]]),
      polyline([[7.2, 10.6], [10.4, 10.6]]),
    ].join("\n"),
  },
  arrow_drop_down: {
    color: "black",
    fill: true,
    body: "MOVE_TO, 6.2, 8.4,\nLINE_TO, 13.8, 8.4,\nLINE_TO, 10, 12.6,\nCLOSE,",
  },
};

await mkdir(new URL("./out/", import.meta.url), { recursive: true });
const rendered = [];
for (const [name, spec] of Object.entries(ICONS)) {
  const rule = "FILL_RULE_NONZERO";
  const text = `${HEADER}
CANVAS_DIMENSIONS, 20,
PATH_COLOR_ARGB, ${COLORS[spec.color]},
${rule},
${spec.body}
`;
  await writeFile(new URL(`./out/${name}.icon`, import.meta.url), text, "utf8");
  rendered.push([name, text]);
}

// Preview: render generated DSL to a grid PNG.
const cell = 96, cols = 6;
const rows = Math.ceil(rendered.length / cols);
const parts = [];
rendered.forEach(([name, text], idx) => {
  const c = parseIcon(text)[0];
  const x = (idx % cols) * cell, y = Math.floor(idx / cols) * cell;
  const s = (cell - 28) / c.width;
  parts.push(
    `<g transform="translate(${x + (cell - c.width * s) / 2} ${y + (cell - c.height * s) / 2}) scale(${s.toFixed(4)})">` +
      c.shapes.map((sh) => `<path d="${sh.d}" fill="${sh.fill}" fill-rule="${sh.rule}"/>`).join("") +
      `</g>`
  );
});
const sheet = `<svg xmlns="http://www.w3.org/2000/svg" width="${cols * cell}" height="${rows * cell}" viewBox="0 0 ${cols * cell} ${rows * cell}"><rect width="100%" height="100%" fill="#f3f3f3"/>${parts.join("")}</svg>`;
await writeFile(new URL("./out/after.svg", import.meta.url), sheet, "utf8");
await writeFile(
  new URL("./out/after.png", import.meta.url),
  new Resvg(sheet, { fitTo: { mode: "width", value: cols * cell } }).render().asPng()
);
console.log(rendered.map(([n]) => n).join(" | "));
