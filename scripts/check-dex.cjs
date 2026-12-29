const { createHash } = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const JSZip = require("jszip");

const root = path.resolve(__dirname, "../android/app/build/intermediates");
const task = "release/minifyReleaseWithR8";
const minimum = 25;

async function inspect(bundle) {
  const zip = bundle && (await JSZip.loadAsync(fs.readFileSync(bundle)));
  const folder = path.join(root, "dex", task);
  const names = zip
    ? Object.keys(zip.files).filter((name) =>
        /^base\/dex\/classes\d*\.dex$/.test(name),
      )
    : fs.readdirSync(folder).filter((name) => /^classes\d*\.dex$/.test(name));
  if (!names.length) throw Error("No release DEX files found.");
  const entry = zip && zip.file(/\/r8-metadata\.dat$/)[0];
  // A bundle may omit metadata. Only accept local evidence for matching DEX.
  const metadata = JSON.parse(
    entry
      ? await entry.async("string")
      : fs.readFileSync(
          path.join(root, "r8_metadata", task, "r8-metadata.dat"),
          "utf8",
        ),
  );
  const hashes = metadata.dexFiles.map((file) => file.checksum);
  let bytes = 0;
  for (const name of names) {
    const dex = zip
      ? await zip.file(name).async("nodebuffer")
      : fs.readFileSync(path.join(folder, name));
    const index = hashes.indexOf(
      createHash("sha256").update(dex).digest("hex"),
    );
    if (index < 0) throw Error("R8 report does not match " + name);
    hashes.splice(index, 1);
    bytes += dex.length;
  }
  if (hashes.length) throw Error("Missing DEX files listed in R8 report.");
  const { options, stats } = metadata;
  if (
    options.isDebugModeEnabled ||
    options.isProGuardCompatibilityModeEnabled ||
    !options.isOptimizationsEnabled ||
    !options.isObfuscationEnabled ||
    !options.isShrinkingEnabled
  )
    throw Error(
      "Expected a full-mode R8 release with all three optimizations enabled.",
    );
  console.log(
    "Verified",
    bundle || folder,
    "· R8",
    metadata.version,
    "·",
    bytes,
    "DEX bytes",
  );
  for (const metric of ["Optimization", "Shrinking", "Obfuscation"]) {
    const excluded = stats["no" + metric + "Percentage"];
    if (!Number.isFinite(excluded) || excluded < 0 || excluded > 100)
      throw Error("Invalid R8 statistics for " + metric);
    const coverage = 100 - excluded;
    console.log(metric, coverage.toFixed(2) + "%");
    if (coverage < minimum) process.exitCode = 1;
  }
  if (process.exitCode) throw Error("R8 coverage below " + minimum + "%.");
}

inspect(process.argv[2]).catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
