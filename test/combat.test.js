import test from "node:test";
import assert from "node:assert/strict";
import {
  createBattle, getPrecision, absorbDamage, fireWeapon, usePotion, resetBattle
} from "../src/combat.js";

test("precision zones return progressively stronger damage multipliers", () => {
  assert.equal(getPrecision(0.02).key, "weak");
  assert.equal(getPrecision(0.24).key, "normal");
  assert.equal(getPrecision(0.41).key, "good");
  assert.equal(getPrecision(0.5).key, "perfect");
});

test("shield absorbs damage before health", () => {
  const target = { shield: 12, health: 40 };
  const result = absorbDamage(target, 20);
  assert.deepEqual(result, { total: 20, shieldDamage: 12, healthDamage: 8 });
  assert.equal(target.shield, 0);
  assert.equal(target.health, 32);
});

test("primary weapon does not consume ammunition", () => {
  const battle = createBattle();
  const ammoBefore = { ...battle.ammo };
  fireWeapon(battle, "primary", 0.5);
  assert.deepEqual(battle.ammo, ammoBefore);
  assert.equal(battle.lastShot.precision, "ИДЕАЛЬНО");
});

test("special and destructive weapons consume their own ammunition", () => {
  const battle = createBattle();
  fireWeapon(battle, "special", 0.5);
  assert.equal(battle.ammo.rune, 3);
  assert.equal(battle.ammo.blast, 2);
  fireWeapon(battle, "destructive", 0.5);
  assert.equal(battle.ammo.blast, 1);
});

test("an inaccurate shot deals less damage than a perfect shot", () => {
  const weak = createBattle();
  const perfect = createBattle();
  fireWeapon(weak, "primary", 0.01);
  fireWeapon(perfect, "primary", 0.5);
  assert.ok(perfect.lastShot.damage > weak.lastShot.damage);
});

test("enemy retaliates after a shot and damages the player's shield first", () => {
  const battle = createBattle();
  const healthBefore = battle.hero.health;
  const shieldBefore = battle.hero.shield;
  fireWeapon(battle, "primary", 0.5);
  assert.equal(battle.hero.health, healthBefore);
  assert.ok(battle.hero.shield < shieldBefore);
});

test("healing item restores health without triggering an enemy attack", () => {
  const battle = createBattle();
  battle.hero.health = 60;
  const shieldBefore = battle.hero.shield;
  const result = usePotion(battle);
  assert.equal(result.ok, true);
  assert.equal(battle.hero.health, 90);
  assert.equal(battle.hero.shield, shieldBefore);
  assert.equal(battle.potions, 0);
});

test("victory ends the fight before the enemy can retaliate", () => {
  const battle = createBattle();
  battle.enemy.health = 1;
  const shieldBefore = battle.hero.shield;
  fireWeapon(battle, "destructive", 0.5);
  assert.equal(battle.status, "victory");
  assert.equal(battle.hero.shield, shieldBefore);
});

test("empty special ammunition prevents an attack", () => {
  const battle = createBattle();
  battle.ammo.rune = 0;
  const healthBefore = battle.enemy.health;
  const result = fireWeapon(battle, "special", 0.5);
  assert.equal(result.ok, false);
  assert.equal(battle.enemy.health, healthBefore);
});

test("reset starts a fresh battle with original ammunition and shields", () => {
  const battle = createBattle();
  fireWeapon(battle, "special", 0.5);
  const fresh = resetBattle();
  assert.equal(fresh.ammo.rune, 4);
  assert.equal(fresh.enemy.shield, 42);
  assert.equal(fresh.hero.health, 100);
});
