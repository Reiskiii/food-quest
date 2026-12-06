import {readFileSync} from "node:fs";
import {pathToFileURL} from "node:url";

export function labMotion(source) {
  const rates = [
    ["dt*(player.running?5.1:3.35)", "dt*(player.running?10.2:6.7)"],
    ["dt*5.4/Math.max", "dt*10.8/Math.max"],
  ];
  for (const [original, doubled] of rates) {
    const pieces = source.split(original);
    if (pieces.length !== 2) throw new Error("Kitchen movement expression changed: "+original);
    source = pieces.join(doubled);
  }
  return source;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.stdout.write(labMotion(readFileSync(new URL("../public/kitchen.mjs",import.meta.url),"utf8")));
}
