// Convert Chromium vector-icon (.icon) files to SVG, and build a contact sheet.
import { readFile, writeFile } from "node:fs/promises";
import { basename } from "node:path";
import { Resvg } from "@resvg/resvg-js";

const CMD_ARGC = {
  CANVAS_DIMENSIONS: 2,
  MOVE_TO: 2,
  R_MOVE_TO: 2,
  LINE_TO: 2,
  R_LINE_TO: 2,
  H_LINE_TO: 1,
  R_H_LINE_TO: 1,
  V_LINE_TO: 1,
  R_V_LINE_TO: 1,
  CUBIC_TO: 6,
  R_CUBIC_TO: 6,
  QUADRATIC_TO: 4,
  R_QUADRATIC_TO: 4,
  QUADRATIC_TO_SHORTHAND: 2,
  R_QUADRATIC_TO_SHORTHAND: 2,
  CUBIC_TO_SHORTHAND: 4,
  R_CUBIC_TO_SHORTHAND: 4,
  ARC_TO: 7,
  R_ARC_TO: 7,
  CLOSE: 0,
  CIRCLE: 3,
  OVAL: 4,
  ROUND_RECT: 5,
  ROUND_RECT_DIAGONAL: 6,
  PATH_COLOR_ARGB: 4,
  FILL_RULE_NONZERO: 0,
  FILL_RULE_EVENODD: 0,
  STROKE: 1,
  CANNOT_CLIP: 0,
  FLIPS_IN_RTL: 0,
  MIRRORS_IN_RTL: 0,
  CLIP: 0,
};

const num = (t) => {
  const s = String(t).trim();
  if (/^0x/i.test(s)) return parseInt(s, 16);
  return Number(s.replace(/f$/i, ""));
};

function tokenize(text) {
  const clean = text
    .replace(/\/\/[^\n]*/g, "")
    .replace(/\/\*[\s\S]*?\*\//g, "");
  const re = /0x[0-9A-Fa-f]+|[-+]?(?:\d+\.\d*|\.\d+|\d+)(?:[eE][-+]?\d+)?f?|[A-Z_]+/g;
  return clean.match(re) || [];
}

export function parseIcon(text) {
  const tokens = tokenize(text);
  const canvases = [];
  let cur = null;
  let active = null;
  let fill = "#000000";
  let rule = "nonzero";
  let i = 0;
  while (i < tokens.length) {
    const tok = tokens[i];
    if (/^[A-Z_]+$/.test(tok)) {
      if (tok === "CANVAS_DIMENSIONS") {
        const w = num(tokens[i + 1]);
        let h = w;
        let used = 2;
        if (tokens[i + 2] !== undefined && !/^[A-Z_]+$/.test(tokens[i + 2])) {
          h = num(tokens[i + 2]);
          used = 3;
        }
        i += used;
        cur = { width: w, height: h, shapes: [] };
        canvases.push(cur);
        continue;
      }
      const argc = CMD_ARGC[tok];
      if (argc === undefined) throw new Error(`unknown command ${tok}`);
      const args = tokens.slice(i + 1, i + 1 + argc).map(num);
      if (args.length !== argc) throw new Error(`bad args for ${tok}`);
      i += argc + 1;
      if (tok === "CANVAS_DIMENSIONS") {
        cur = { width: args[0], height: args[1], shapes: [] };
        canvases.push(cur);
        continue;
      }
      if (!cur) throw new Error("path before CANVAS_DIMENSIONS");
      if (tok === "PATH_COLOR_ARGB") {
        const [a, r, g, b] = args;
        fill = `rgba(${Math.round(r)},${Math.round(g)},${Math.round(b)},${(a / 255).toFixed(3)})`;
        active = null;
        continue;
      }
      if (tok === "FILL_RULE_NONZERO") { rule = "nonzero"; active = null; continue; }
      if (tok === "FILL_RULE_EVENODD") { rule = "evenodd"; active = null; continue; }
      if (!active || active.fill !== fill || active.rule !== rule) {
        active = { fill, rule, d: "" };
        cur.shapes.push(active);
      }
      applyCommand(active, tok, args);
      continue;
    }
    if (tok.startsWith("R_")) {
      const argc = CMD_ARGC[tok];
      if (argc === undefined) throw new Error(`unknown command ${tok}`);
      const args = tokens.slice(i + 1, i + 1 + argc).map(num);
      i += argc + 1;
      if (!active || active.fill !== fill || active.rule !== rule) {
        active = { fill, rule, d: "" };
        cur.shapes.push(active);
      }
      applyCommand(active, tok, args);
      continue;
    }
    throw new Error(`unexpected token ${tok}`);
  }
  return canvases;
}

const f = (n) => (Math.round(n * 1000) / 1000).toString();

function applyCommand(shape, cmd, a) {
  switch (cmd) {
    case "MOVE_TO": shape.d += `M${f(a[0])} ${f(a[1])}`; break;
    case "R_MOVE_TO": shape.d += `m${f(a[0])} ${f(a[1])}`; break;
    case "LINE_TO": shape.d += `L${f(a[0])} ${f(a[1])}`; break;
    case "R_LINE_TO": shape.d += `l${f(a[0])} ${f(a[1])}`; break;
    case "H_LINE_TO": shape.d += `H${f(a[0])}`; break;
    case "R_H_LINE_TO": shape.d += `h${f(a[0])}`; break;
    case "V_LINE_TO": shape.d += `V${f(a[0])}`; break;
    case "R_V_LINE_TO": shape.d += `v${f(a[0])}`; break;
    case "CUBIC_TO": shape.d += `C${a.map(f).join(" ")}`; break;
    case "R_CUBIC_TO": shape.d += `c${a.map(f).join(" ")}`; break;
    case "QUADRATIC_TO": shape.d += `Q${a.map(f).join(" ")}`; break;
    case "R_QUADRATIC_TO": shape.d += `q${a.map(f).join(" ")}`; break;
    case "QUADRATIC_TO_SHORTHAND": shape.d += `T${a.map(f).join(" ")}`; break;
    case "R_QUADRATIC_TO_SHORTHAND": shape.d += `t${a.map(f).join(" ")}`; break;
    case "CUBIC_TO_SHORTHAND": shape.d += `S${a.map(f).join(" ")}`; break;
    case "R_CUBIC_TO_SHORTHAND": shape.d += `s${a.map(f).join(" ")}`; break;
    case "ARC_TO": shape.d += `A${f(a[0])} ${f(a[1])} ${f(a[2])} ${a[3] ? 1 : 0} ${a[4] ? 1 : 0} ${f(a[5])} ${f(a[6])}`; break;
    case "R_ARC_TO": shape.d += `a${f(a[0])} ${f(a[1])} ${f(a[2])} ${a[3] ? 1 : 0} ${a[4] ? 1 : 0} ${f(a[5])} ${f(a[6])}`; break;
    case "CLOSE": shape.d += "Z"; break;
    case "FLIPS_IN_RTL":
    case "MIRRORS_IN_RTL":
    case "CANNOT_CLIP":
    case "CLIP":
      shape.d += ""; break;
    case "CIRCLE": {
      const [cx, cy, r] = a;
      shape.d += `M${f(cx - r)} ${f(cy)}a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0Z`;
      break;
    }
    case "OVAL": {
      const [x, y, w, h] = a;
      shape.d += `M${f(x)} ${f(y + h / 2)}a${f(w / 2)} ${f(h / 2)} 0 1 0 ${f(w)} 0a${f(w / 2)} ${f(h / 2)} 0 1 0 ${f(-w)} 0Z`;
      break;
    }
    case "ROUND_RECT": {
      const [x, y, w, h, r] = a;
      shape.d +=
        `M${f(x + r)} ${f(y)}H${f(x + w - r)}A${f(r)} ${f(r)} 0 0 1 ${f(x + w)} ${f(y + r)}` +
        `V${f(y + h - r)}A${f(r)} ${f(r)} 0 0 1 ${f(x + w - r)} ${f(y + h)}` +
        `H${f(x + r)}A${f(r)} ${f(r)} 0 0 1 ${f(x)} ${f(y + h - r)}` +
        `V${f(y + r)}A${f(r)} ${f(r)} 0 0 1 ${f(x + r)} ${f(y)}Z`;
      break;
    }
    default:
      throw new Error(`unhandled command ${cmd}`);
  }
}

export function canvasToSvg(canvas, { size = null, translate = null, scale = null } = {}) {
  const sizeAttr = size ? `width="${size}" height="${size}"` : `width="${canvas.width}" height="${canvas.height}"`;
  const vb = `0 0 ${canvas.width} ${canvas.height}`;
  const wrap = translate ? `<g transform="${translate}${scale ? ` scale(${scale})` : ""}">` : "";
  const inner = canvas.shapes
    .map((s) => `<path d="${s.d}" fill="${s.fill}" fill-rule="${s.rule}"/>`)
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" ${sizeAttr} viewBox="${vb}">${wrap}${inner}${translate ? "</g>" : ""}</svg>`;
}

// CLI: node icon2svg.mjs <out.svg> <icon> [icon...]
if (process.argv[1] && process.argv[1].endsWith("icon2svg.mjs")) {
  const [out, ...inputs] = process.argv.slice(2);
  const cell = 80;
  const cols = 6;
  const rows = Math.ceil(inputs.length / cols);
  const parts = [];
  const order = [];
  for (let idx = 0; idx < inputs.length; idx++) {
    const file = inputs[idx];
    const text = await readFile(file, "utf8");
    let canvases;
    try {
      canvases = parseIcon(text);
    } catch (e) {
      console.error(`SKIP ${file}: ${e.message}`);
      continue;
    }
    const c = canvases.reduce((a, b) => (b.width <= a.width && b.width <= 24 ? b : a));
    const x = (idx % cols) * cell;
    const y = Math.floor(idx / cols) * cell;
    const scale = Math.min((cell - 16) / c.width, (cell - 16) / c.height);
    parts.push(
      `<g transform="translate(${x + (cell - c.width * scale) / 2} ${y + (cell - c.height * scale) / 2}) scale(${scale.toFixed(4)})">` +
        c.shapes.map((s) => `<path d="${s.d}" fill="${s.fill}" fill-rule="${s.rule}"/>`).join("") +
        `</g>`
    );
    order.push(`${idx % cols},${Math.floor(idx / cols)} ${basename(file)}`);
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${cols * cell}" height="${rows * cell}" viewBox="0 0 ${cols * cell} ${rows * cell}"><rect width="100%" height="100%" fill="#ffffff"/>${parts.join("")}</svg>`;
  await writeFile(out.replace(/\.png$/, ".svg"), svg, "utf8");
  const png = new Resvg(svg, { fitTo: { mode: "width", value: cols * cell } }).render().asPng();
  await writeFile(out, png);
  console.log(order.join("\n"));
}
