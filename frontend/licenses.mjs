// The license of each package that is in the built files. Its text must go with them.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";

// Dependencies of Lit that are only for a server or for the types: they are not in the built files.
const NOT_BUILT = ["node_modules/@lit-labs/ssr-dom-shim", "node_modules/@types/trusted-types"];

export function writeLicenses(file) {
  const { packages } = JSON.parse(readFileSync("package-lock.json", "utf8"));
  const texts = Object.entries(packages)
    .filter(([path, info]) => path && !info.dev && !NOT_BUILT.includes(path))
    .map(([path, info]) => {
      const license = readdirSync(path).find((name) => /^licen[cs]e/i.test(name));
      if (!license) throw new Error(`${path} has no license file`);
      return `${path.replace("node_modules/", "")} ${info.version} (${info.license})\n\n${readFileSync(`${path}/${license}`, "utf8").trim()}\n`;
    });
  writeFileSync(file, texts.join(`\n${"-".repeat(80)}\n\n`));
}
