const { spawnSync } = require("node:child_process");
const path = require("node:path");

const windows = process.platform === "win32";
const args = [":app:assembleRelease", "--max-workers=2"];
if (process.argv.includes("--arm64"))
  args.push("-PreactNativeArchitectures=arm64-v8a");
if (process.argv.includes("--dry-run")) args.push("--dry-run", "--offline");

if (windows) args.unshift("/d", "/c", "gradlew.bat");
const result = spawnSync(windows ? "cmd.exe" : "./gradlew", args, {
  cwd: path.resolve(__dirname, "../android"),
  stdio: "inherit",
  env: {
    ...process.env,
    NODE_ENV: "production",
    EXPO_OFFLINE: "1",
    EXPO_NO_TELEMETRY: "1",
  },
});
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
