import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createMonsterPresentationRegistry, createMonsterActor } from "./monster-presentation.js";

test("first monster profile registers and produces the expected summon presentation command", async () => {
  const raw = await readFile(new URL("../Data/monster-presentation/dark-magician-placeholder.json", import.meta.url), "utf8");
  const profile = JSON.parse(raw);
  const registry = createMonsterPresentationRegistry();

  assert.equal(profile.monster_id, "dark-magician-placeholder");
  assert.equal(profile.profile_status, "placeholder");
  assert.equal(profile.asset_rights, "original");
  assert.match(profile.scale_profile, /4m/);

  registry.register(profile);
  const actor = createMonsterActor(profile.monster_id, registry);
  const command = actor.command("summon", { zone: "monster_1", playerId: "p1" });

  assert.equal(command.monsterId, profile.monster_id);
  assert.equal(command.animation, "Summon");
  assert.equal(command.payload.zone, "monster_1");
  assert.equal(actor.state, "summon");
});

test("presentation profile registry rejects duplicate monster identities", async () => {
  const raw = await readFile(new URL("../Data/monster-presentation/dark-magician-placeholder.json", import.meta.url), "utf8");
  const profile = JSON.parse(raw);
  const registry = createMonsterPresentationRegistry();

  registry.register(profile);
  assert.throws(() => registry.register(profile), /already registered/);
});
