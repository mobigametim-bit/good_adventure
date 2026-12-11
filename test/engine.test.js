import test from "node:test";
import assert from "node:assert/strict";
import {
  createNewGame, calculateStats, addItem, equipItem, startExpedition,
  resolveEvent, openCache, restAtNode, startCombat, playerAction,
  returnToHub
} from "../src/engine.js";

test("new character starts with a valid build and full resources", () => {
  const state = createNewGame("Альрик", "soldier");
  const stats = calculateStats(state.hero);
  assert.equal(state.hero.name, "Альрик");
  assert.equal(state.hero.level, 1);
  assert.equal(state.hero.hp, stats.maxHp);
  assert.equal(state.hero.stamina, stats.maxStamina);
  assert.ok(state.hero.inventory.red_tonic >= 2);
});

test("equipment changes calculated stats and returns previous item to inventory", () => {
  const state = createNewGame("Тест", "soldier");
  const before = calculateStats(state.hero);
  addItem(state.hero, "iron_sword");
  const result = equipItem(state, "iron_sword");
  const after = calculateStats(state.hero);
  assert.equal(result.ok, true);
  assert.equal(state.hero.gear.weapon, "iron_sword");
  assert.ok(after.attack > before.attack);
  assert.equal(state.hero.inventory.rusted_sword, 1);
});

test("helping the wounded sentinel consumes a tonic and grants a clue reward", () => {
  const state = createNewGame();
  startExpedition(state);
  resolveEvent(state, "help", () => 0.5);
  assert.equal(state.hero.inventory.red_tonic, 1);
  assert.equal(state.hero.xp, 8);
  assert.equal(state.run.loot.silver, 10);
  assert.equal(state.run.currentNodeState.resolved, true);
  assert.match(state.run.currentNodeState.result, /дозорному/i);
});

test("opening an untrapped cache adds expedition loot", () => {
  const state = createNewGame();
  startExpedition(state);
  state.run.nodeIndex = 2;
  state.run.currentNodeState = { resolved: false, started: false };
  openCache(state, "open", () => 0.99);
  assert.equal(state.run.currentNodeState.resolved, true);
  assert.ok(state.run.loot.silver >= 8);
  assert.equal(state.run.loot.materials.iron_ore, 1);
});

test("rest restores health and stamina without exceeding maxima", () => {
  const state = createNewGame("Следопыт", "scout");
  startExpedition(state);
  state.hero.hp = 10;
  state.hero.stamina = 0;
  state.run.nodeIndex = 3;
  state.run.currentNodeState = { resolved: false, started: false };
  restAtNode(state, true);
  const stats = calculateStats(state.hero);
  assert.ok(state.hero.hp > 10);
  assert.ok(state.hero.hp <= stats.maxHp);
  assert.equal(state.hero.stamina, stats.maxStamina);
});

test("guarding against a telegraphed heavy attack blocks more damage than an open stance", () => {
  const guarded = createNewGame();
  startExpedition(guarded);
  guarded.run.nodeIndex = 1;
  guarded.run.currentNodeState = { resolved: false, started: false };
  startCombat(guarded);
  const hpBefore = guarded.hero.hp;
  playerAction(guarded, "guard", () => 0.5);
  assert.equal(guarded.run.combat.enemy.intent, "normal");
  assert.equal(guarded.hero.hp, hpBefore);

  const exposed = createNewGame();
  startExpedition(exposed);
  exposed.run.nodeIndex = 1;
  exposed.run.currentNodeState = { resolved: false, started: false };
  startCombat(exposed);
  const exposedHp = exposed.hero.hp;
  playerAction(exposed, "fast", () => 0.5);
  assert.ok(exposed.hero.hp < exposedHp);
});

test("defeating an enemy awards permanent experience and stores loot in the expedition", () => {
  const state = createNewGame();
  startExpedition(state);
  state.run.nodeIndex = 1;
  state.run.currentNodeState = { resolved: false, started: false };
  startCombat(state);
  state.run.combat.enemy.currentHp = 1;
  playerAction(state, "fast", () => 0.5);
  assert.equal(state.screen, "expedition");
  assert.equal(state.run.currentNodeState.combatResult, "victory");
  assert.equal(state.hero.xp, 14);
  assert.ok(state.run.loot.silver > 0);
});

test("defeat keeps experience but discards the expedition loot", () => {
  const state = createNewGame();
  startExpedition(state);
  state.run.loot.silver = 30;
  state.run.nodeIndex = 1;
  state.run.currentNodeState = { resolved: false, started: false };
  startCombat(state);
  state.hero.hp = 1;
  playerAction(state, "fast", () => 0.5);
  assert.equal(state.screen, "result");
  assert.equal(state.run.outcome, "defeat");
  const startingSilver = state.hero.silver;
  returnToHub(state);
  assert.equal(state.run, null);
  assert.equal(state.hero.silver, startingSilver);
  assert.equal(state.screen, "hub");
  assert.equal(state.hero.hp, calculateStats(state.hero).maxHp);
});

test("successful return transfers run loot into permanent inventory", () => {
  const state = createNewGame();
  startExpedition(state);
  state.run.outcome = "victory";
  state.run.loot.silver = 17;
  state.run.loot.materials.iron_ore = 2;
  state.run.loot.items.push("beast_hide");
  returnToHub(state);
  assert.equal(state.hero.silver, 41);
  assert.equal(state.hero.inventory.iron_ore, 2);
  assert.equal(state.hero.inventory.beast_hide, 1);
  assert.equal(state.run, null);
});


test("the complete Gray Road route can be finished and rewards are delivered", async () => {
  const { advanceNode } = await import("../src/engine.js");
  const state = createNewGame("Путник", "soldier");
  startExpedition(state);

  resolveEvent(state, "pass");
  advanceNode(state);
  assert.equal(state.run.route[state.run.nodeIndex].type, "encounter");
  startCombat(state);
  state.run.combat.enemy.currentHp = 1;
  playerAction(state, "fast", () => 0.5);
  advanceNode(state);

  assert.equal(state.run.route[state.run.nodeIndex].type, "cache");
  openCache(state, "leave");
  advanceNode(state);

  assert.equal(state.run.route[state.run.nodeIndex].type, "rest");
  restAtNode(state, false);
  advanceNode(state);

  assert.equal(state.run.route[state.run.nodeIndex].enemy, "hound");
  startCombat(state);
  state.run.combat.enemy.currentHp = 1;
  playerAction(state, "fast", () => 0.5);
  advanceNode(state);

  assert.equal(state.run.route[state.run.nodeIndex].enemy, "guard");
  startCombat(state);
  state.run.combat.enemy.currentHp = 1;
  playerAction(state, "fast", () => 0.5);
  advanceNode(state);

  assert.equal(state.run.route[state.run.nodeIndex].enemy, "acolyte");
  startCombat(state);
  state.run.combat.enemy.currentHp = 1;
  playerAction(state, "fast", () => 0.5);
  advanceNode(state);

  assert.equal(state.run.route[state.run.nodeIndex].type, "boss");
  startCombat(state);
  state.run.combat.enemy.currentHp = 1;
  playerAction(state, "fast", () => 0.5);
  advanceNode(state);

  assert.equal(state.screen, "result");
  assert.equal(state.run.outcome, "victory");
  returnToHub(state);
  assert.equal(state.screen, "hub");
  assert.equal(state.run, null);
  assert.equal(state.hero.quest.completed, true);
  assert.ok(state.hero.silver > 24);
});
