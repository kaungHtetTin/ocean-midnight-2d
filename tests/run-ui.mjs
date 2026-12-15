import { execFileSync, spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { fileURLToPath } from "node:url";

const cwd = fileURLToPath(new URL("../", import.meta.url));
const env = {
  ...process.env,
  APP_URL: "",
  APP_ENV: "testing",
  APP_DEBUG: "false",
  APP_TIMEZONE: "Asia/Yangon",
  DB_CONNECTION: "sqlite",
  DB_DATABASE: `storage/testing/lottery_tj_test_ui_${process.pid}.sqlite`,
  SESSION_NAME: `lottery_ui_${process.pid}`,
  LOTTERY_TEST_NOW: "2026-10-22 18:30:00",
  ADMIN_INITIAL_PASSWORD: `UI-${randomBytes(12).toString("hex")}`,
  ADMIN_INITIAL_USERNAME: "admin",
};
const php = (...args) =>
  execFileSync("php", args, { cwd, env, windowsHide: true, stdio: "pipe" });
let code = 1;
try {
  php("bin/console", "migrate");
  php("bin/console", "admin:create");
  php("tests/lottery-fixture.php", "ui");
  const child = spawn(
    process.execPath,
    ["node_modules/@playwright/test/cli.js", "test", ...process.argv.slice(2)],
    { cwd, env, stdio: "inherit", windowsHide: true },
  );
  code = await new Promise((resolve, reject) => {
    child.on("error", reject);
    child.on("exit", (exitCode) => resolve(exitCode ?? 1));
  });
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
} finally {
  try {
    php("tests/lottery-fixture.php", "cleanup");
  } catch {
    console.error("Could not remove the isolated UI test database.");
  }
}
process.exitCode = code;
