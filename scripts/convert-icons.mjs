import sharp from "sharp";
import { readdir, readFile } from "fs/promises";
import { join, basename } from "path";

const base = "com.sienci.gsender.sdPlugin/imgs";

// Action icons: shown in drag list - 20x20 and 40x40
// State images: shown ON the button - 72x72 and 144x144
// Plugin icon: category icon - 256x256 and 512x512

const dirs = [
  { path: `${base}/actions`, sizes: [20, 40] },
  { path: `${base}/states`, sizes: [72, 144] },
  { path: `${base}/plugin`, sizes: [256, 512] },
];

for (const dir of dirs) {
  let files;
  try {
    files = await readdir(dir.path);
  } catch {
    console.log(`Skipping ${dir.path} (not found)`);
    continue;
  }

  const svgs = files.filter((f) => f.endsWith(".svg"));

  for (const svg of svgs) {
    const name = basename(svg, ".svg");
    const svgData = await readFile(join(dir.path, svg));

    for (const size of dir.sizes) {
      const suffix = size === dir.sizes[0] ? "" : "@2x";
      const outFile = join(dir.path, `${name}${suffix}.png`);

      await sharp(svgData)
        .resize(size, size, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
        .png()
        .toFile(outFile);

      console.log(`Created ${outFile} (${size}x${size})`);
    }
  }
}

// Also create 72x72 and 144x144 versions of action icons for use as button images
const actionFiles = await readdir(`${base}/actions`);
const actionSvgs = actionFiles.filter((f) => f.endsWith(".svg"));
for (const svg of actionSvgs) {
  const name = basename(svg, ".svg");
  const svgData = await readFile(join(`${base}/actions`, svg));

  for (const size of [72, 144]) {
    const suffix = size === 72 ? "" : "@2x";
    const outFile = join(`${base}/actions`, `${name}-key${suffix}.png`);

    await sharp(svgData)
      .resize(size, size, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .png()
      .toFile(outFile);

    console.log(`Created ${outFile} (${size}x${size})`);
  }
}

console.log("Done!");
