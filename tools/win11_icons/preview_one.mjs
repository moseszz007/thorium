import { readFile, writeFile } from "node:fs/promises";
import { parseIcon } from "./icon2svg.mjs";
import { Resvg } from "@resvg/resvg-js";

const [file, out, sizeArg] = process.argv.slice(2);
const size = Number(sizeArg || 240);
const c = parseIcon(await readFile(file, "utf8"))[0];
const s = size / c.width;
const svg =
  `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${c.width} ${c.height}">` +
  `<rect width="100%" height="100%" fill="#f3f3f3"/>` +
  c.shapes.map((sh) => `<path d="${sh.d}" fill="${sh.fill}" fill-rule="${sh.rule}"/>`).join("") +
  `</svg>`;
await writeFile(out, new Resvg(svg, { fitTo: { mode: "width", value: size } }).render().asPng());
console.log(`${out} (${size}px)`);
