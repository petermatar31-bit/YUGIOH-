import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";

const html = readFileSync(new URL("./index.html", import.meta.url), "utf8");
const script = html.match(/<script type="module">([\\s\\S]*?)<\\/script>/)?.[1];

test("phone playtest module script exists and parses as JavaScript", () => {
  assert.ok(script, "Expected a module script in Playtest/index.html");
  const check = spawnSync(process.execPath, ["--check", "--input-type=module"], {
    input: script,
    encoding: "utf8"
  });
  assert.equal(check.status, 0, check.stderr || check.stdout);
});

test("phone playtest exposes Circle and Rod trigger controls", () => {
  assert.match(html, /id="circleEffect"/);
  assert.match(html, /id="rodSummon"/);
  assert.match(html, /id="rodEffect"/);
  assert.match(script, /scheduleDarkMagicianTriggers/);
  assert.match(script, /activateScheduledDarkMagicianTrigger/);
});

test("phone playtest markup contains no accidental literal newline escapes", () => {
  assert.equal(html.includes("\\n#summonSigil"), false);
  assert.equal(html.includes("</div>\\n<div id=\"log\""), false);
});
