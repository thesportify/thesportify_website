const { execSync } = require("child_process");
const path = require("path");
const fs = require("fs");

const rootDir = path.resolve(__dirname, "..");
const recapDir = path.join(rootDir, "sportify-2026-recap-main");
const outDir = path.join(rootDir, "public", "recap-2026");
const outIndex = path.join(outDir, "index.html");
const viteBin = path.join(
  recapDir,
  "node_modules",
  ".bin",
  process.platform === "win32" ? "vite.cmd" : "vite"
);

const args = new Set(process.argv.slice(2));
const ifMissing = args.has("--if-missing");

if (!fs.existsSync(recapDir)) {
  console.error("Missing sportify-2026-recap-main directory.");
  process.exit(1);
}

if (ifMissing && fs.existsSync(outIndex)) {
  console.log("Recap 2026 bundle already exists at public/recap-2026/index.html — skipping rebuild.");
  process.exit(0);
}

if (!fs.existsSync(viteBin)) {
  console.log("Installing dependencies for sportify-2026-recap-main...");
  const lockExists = fs.existsSync(path.join(recapDir, "package-lock.json"));
  const installCmd = lockExists ? "npm ci" : "npm install";
  execSync(installCmd, { cwd: recapDir, stdio: "inherit" });
}

console.log("Building Sportify 2026 Recap into public/recap-2026...");
execSync(
  `"${viteBin}" build --base=/recap-2026/ --outDir="${outDir}" --emptyOutDir`,
  { cwd: recapDir, stdio: "inherit" }
);

console.log("Done! Recap 2026 is ready at /recap-2026 (bundle: /recap-2026/index.html)");
