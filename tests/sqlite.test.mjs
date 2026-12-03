import assert from "node:assert/strict";
import { execFile, execFileSync } from "node:child_process";
import { promisify } from "node:util";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { writeFileSync, unlinkSync, existsSync } from "node:fs";

const cwd = fileURLToPath(new URL("../", import.meta.url));
const env = { ...process.env, APP_ENV: "testing", DB_CONNECTION: "sqlite",
  DB_DATABASE: `storage/testing/lottery_tj_test_sqlite_${process.pid}.sqlite` };
const options = { cwd, env, windowsHide: true };
const php = (...args) => execFileSync("php", args, options).toString();
const snapshotFile = fileURLToPath(new URL(`../${env.DB_DATABASE}.json`, import.meta.url));

before(() => php("bin/console", "migrate"));
after(() => {
  php("tests/lottery-fixture.php", "cleanup");
  if (existsSync(snapshotFile)) unlinkSync(snapshotFile);
});

test("SQLite enforces foreign keys, rolls back failures, and stores boolean values", () => {
  const checks = JSON.parse(php("tests/sqlite-fixture.php"));
  for (const [name, passed] of Object.entries(checks)) assert.equal(passed, true, name);
});

test("simultaneous writer transactions preserve every login counter increment", async () => {
  await Promise.all(Array.from({ length: 6 }, () => promisify(execFile)("php", ["tests/sqlite-fixture.php", "increment"], options)));
  assert.equal(Number(php("tests/sqlite-fixture.php", "count")), 30);
});

test("SQLite migrations can roll back, reapply, and run fresh repeatedly", () => {
  php("bin/console", "migrate:rollback");
  assert.deepEqual(JSON.parse(php("tests/sqlite-fixture.php", "tables")), []);
  assert.match(php("bin/console", "migrate"), /Applied 3 migration/);
  assert.match(php("bin/console", "migrate"), /up to date/);
  assert.match(php("bin/console", "migrate:fresh"), /Applied 3 migration/);
});

test("snapshot import preserves digits and sequences, rolls back corrupt data, and refuses overwrites", () => {
  const snapshot = JSON.parse(php("tests/sqlite-fixture.php", "snapshot"));
  php("bin/console", "migrate:fresh");
  const broken = structuredClone(snapshot);
  broken.tables.lottery_results[0].schedule_id = "99999";
  writeFileSync(snapshotFile, JSON.stringify(broken));
  assert.throws(() => php("bin/console", "db:import", snapshotFile));
  writeFileSync(snapshotFile, JSON.stringify(snapshot));
  const imported = JSON.parse(php("bin/console", "db:import", snapshotFile));
  assert.equal(imported.verified, true);
  assert.deepEqual(JSON.parse(php("tests/sqlite-fixture.php", "imported")), {
    number: "07", scheduleSequence: 90, resultSequence: 100,
  });
  assert.throws(() => php("bin/console", "db:import", snapshotFile));
});

test("admin provisioning uses the configured username and password resets preserve it", () => {
  php("bin/console", "migrate:fresh");
  const command = (username, action = "admin:create") => execFileSync("php", ["bin/console", action], {
    ...options, stdio: "pipe", env: { ...env, ADMIN_INITIAL_USERNAME: username, ADMIN_INITIAL_PASSWORD: "test-only-password" },
  });
  for (const invalid of ["", " ", "a".repeat(81), "bad\nname"]) assert.throws(() => command(invalid));
  command("  ocean.owner  ");
  assert.deepEqual(JSON.parse(php("tests/sqlite-fixture.php", "account")), { username: "ocean.owner", auth_version: 1 });
  command("different.name");
  command("different.name", "admin:reset-password");
  assert.deepEqual(JSON.parse(php("tests/sqlite-fixture.php", "account")), { username: "ocean.owner", auth_version: 2 });
});
