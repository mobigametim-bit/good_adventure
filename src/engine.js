import { ORIGINS, ITEMS, ENEMIES, ROUTE } from "./data.js";

export const SAVE_KEY = "good-adventure-save-v1";
const clone = (value) => JSON.parse(JSON.stringify(value));
const randomInt = (min, max, rng = Math.random) => Math.floor(rng() * (max - min + 1)) + min;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export function calculateStats(hero, gearOverride = null) {
  const gear = gearOverride || hero.gear;
  const weapon = ITEMS[gear.weapon] || {};
  const armor = ITEMS[gear.armor] || {};
  const charm = ITEMS[gear.charm] || {};
  const attrs = hero.attributes;
  const maxHp = 48 + attrs.endurance * 6 + (armor.maxHp || 0) + (charm.maxHp || 0);
  const maxStamina = 4 + attrs.endurance + (weapon.stamina || 0);
  return {
    maxHp,
    maxStamina,
    attack: 3 + attrs.strength * 1.4 + attrs.agility * 0.55 + attrs.will * 0.35 + (weapon.attack || 0),
    defense: Math.floor(attrs.endurance / 2) + (armor.defense || 0) + (charm.defense || 0),
    accuracy: attrs.agility * 2 + (weapon.accuracy || 0),
    agility: attrs.agility + (armor.agility || 0),
    will: attrs.will + (weapon.will || 0) + (charm.will || 0)
  };
}

export function createNewGame(name = "Странник", originId = "soldier") {
  const origin = ORIGINS[originId] || ORIGINS.soldier;
  const hero = {
    name: String(name || "Странник").trim().slice(0, 22) || "Странник",
    originId,
    level: 1,
    xp: 0,
    silver: 24,
    attributes: clone(origin.attributes),
    gear: clone(origin.gear),
    inventory: clone(origin.inventory),
    hp: 1,
    stamina: 1,
    statuses: [],
    journal: [{
      title: "Последний путь",
      text: "Ты пришёл в Приют Пепельного Колокола на закате. За стеной тянется Серый Тракт. Староста обещает серебро тому, кто выяснит, почему замолчал дорожный колокол.",
      date: "Начало пути"
    }],
    quest: { id: "silent_bell", title: "Колокол умолк", completed: false, progress: 0 }
  };
  const stats = calculateStats(hero);
  hero.hp = stats.maxHp;
  hero.stamina = stats.maxStamina;
  return { version: 1, screen: "hub", hero, run: null, notice: "Добро пожаловать в Приют Пепельного Колокола." };
}

export function addItem(hero, itemId, amount = 1) {
  if (!ITEMS[itemId] || amount <= 0) return;
  hero.inventory[itemId] = (hero.inventory[itemId] || 0) + amount;
}

export function removeItem(hero, itemId, amount = 1) {
  if (!hero.inventory[itemId] || hero.inventory[itemId] < amount) return false;
  hero.inventory[itemId] -= amount;
  if (hero.inventory[itemId] <= 0) delete hero.inventory[itemId];
  return true;
}

export function equipItem(state, itemId) {
  const item = ITEMS[itemId];
  if (!item || !item.slot || !state.hero.inventory[itemId]) return { ok: false, message: "Этот предмет нельзя надеть." };
  const previous = state.hero.gear[item.slot];
  removeItem(state.hero, itemId);
  state.hero.gear[item.slot] = itemId;
  if (previous) addItem(state.hero, previous);
  const stats = calculateStats(state.hero);
  state.hero.hp = Math.min(state.hero.hp, stats.maxHp);
  state.hero.stamina = Math.min(state.hero.stamina, stats.maxStamina);
  state.notice = `Надето: ${item.name}.`;
  return { ok: true, message: state.notice };
}

function addRunMaterial(state, itemId, amount = 1) {
  state.run.loot.materials[itemId] = (state.run.loot.materials[itemId] || 0) + amount;
}

function addJournal(hero, title, text) {
  hero.journal.unshift({ title, text, date: "Найдено в вылазке" });
  hero.journal = hero.journal.slice(0, 30);
}

export function startExpedition(state) {
  if (state.run) return state;
  state.run = {
    seed: Date.now(),
    route: clone(ROUTE),
    nodeIndex: 0,
    currentNodeState: { resolved: false, started: false },
    loot: { silver: 0, materials: {}, items: [] },
    combat: null,
    log: ["Ты покидаешь Приют. Туман скрывает дальний конец Серого Тракта."]
  };
  state.screen = "expedition";
  state.notice = "Вылазка началась.";
  return state;
}

export function currentNode(state) {
  return state.run ? state.run.route[state.run.nodeIndex] : null;
}

export function resolveEvent(state, choice, rng = Math.random) {
  if (!state.run || state.run.currentNodeState.resolved) return state;
  const hero = state.hero;
  const node = currentNode(state);
  if (!node || node.type !== "event") return state;
  let result = "";
  if (choice === "help" && removeItem(hero, "red_tonic")) {
    state.run.loot.silver += 10;
    hero.xp += 8;
    result = "Ты отдаёшь дозорному настой. Он шепчет, что страж склепа носит ключ на цепи, и оставляет тебе немного серебра.";
    addJournal(hero, "Раненый дозорный", "На Сером Тракте ты помог раненому дозорному. Он рассказал о ключе у хранителя склепа.");
  } else if (choice === "search") {
    if (rng() < 0.65) {
      state.run.loot.silver += 9;
      addRunMaterial(state, "iron_ore", 1);
      result = "Под обочиной ты находишь кошель и свёрток с железной рудой. Дозорный уже не подаёт признаков жизни.";
    } else {
      const stats = calculateStats(hero);
      hero.hp = Math.max(1, hero.hp - 7);
      result = "Из-под тела вырывается заражённая тварь. Ты отгоняешь её, но получаешь ранение.";
    }
  } else {
    result = "Ты не вмешиваешься. Тракт не прощает задержек.";
  }
  state.run.currentNodeState.resolved = true;
  state.run.currentNodeState.result = result;
  state.run.log.push(result);
  return state;
}

export function openCache(state, choice = "open", rng = Math.random) {
  if (!state.run || state.run.currentNodeState.resolved) return state;
  if (choice === "leave") {
    state.run.currentNodeState.resolved = true;
    state.run.currentNodeState.result = "Ты оставляешь обоз в покое. Не всякая находка стоит риска.";
    return state;
  }
  const trapped = rng() < 0.28;
  if (trapped) {
    state.hero.hp = Math.max(1, state.hero.hp - 9);
    state.run.currentNodeState.result = "Под крышкой срабатывает ржавая игла. В ящике — только пыль и старый обломок.";
  } else {
    state.run.loot.silver += randomInt(8, 15, rng);
    addRunMaterial(state, "iron_ore", 1);
    if (rng() < 0.38) state.run.loot.items.push("beast_hide");
    state.run.currentNodeState.result = "В обшивке тайника ты находишь серебро и свёрток с полезными материалами.";
  }
  state.run.currentNodeState.resolved = true;
  state.run.log.push(state.run.currentNodeState.result);
  return state;
}

export function restAtNode(state, rest = true) {
  if (!state.run || state.run.currentNodeState.resolved) return state;
  if (rest) {
    const stats = calculateStats(state.hero);
    state.hero.hp = Math.min(stats.maxHp, state.hero.hp + Math.ceil(stats.maxHp * 0.32));
    state.hero.stamina = stats.maxStamina;
    state.run.currentNodeState.result = "Ты пережидаешь холод у старой часовни. Дыхание выравнивается, силы возвращаются.";
  } else {
    state.run.currentNodeState.result = "Ты не задерживаешься у часовни и продолжаешь путь.";
  }
  state.run.currentNodeState.resolved = true;
  state.run.log.push(state.run.currentNodeState.result);
  return state;
}

export function startCombat(state, enemyId = null) {
  if (!state.run) return state;
  const node = currentNode(state);
  const id = enemyId || node?.enemy;
  const definition = ENEMIES[id];
  if (!definition || state.run.currentNodeState.started) return state;
  state.run.currentNodeState.started = true;
  state.run.combat = {
    enemyId: id,
    enemy: { ...clone(definition), currentHp: definition.hp, turn: 0, intent: "heavy" },
    defending: false,
    log: [definition.intro, "Противник готовит тяжёлую атаку. Можно защититься или попытаться прервать замах."]
  };
  state.screen = "combat";
  return state;
}

function awardExperience(hero, amount) {
  hero.xp += amount;
  let required = hero.level * 45;
  let levels = 0;
  while (hero.xp >= required) {
    hero.xp -= required;
    hero.level += 1;
    levels += 1;
    required = hero.level * 45;
  }
  if (levels) {
    const stats = calculateStats(hero);
    hero.hp = Math.min(stats.maxHp, hero.hp + levels * 8);
    hero.stamina = Math.min(stats.maxStamina, hero.stamina + levels);
    addJournal(hero, "Новый опыт", `Ты достиг ${hero.level} уровня. Тело стало крепче, а движения — увереннее.`);
  }
}

function winCombat(state, rng) {
  const combat = state.run.combat;
  const enemy = combat.enemy;
  awardExperience(state.hero, enemy.xp);
  state.run.loot.silver += randomInt(enemy.silver[0], enemy.silver[1], rng);
  if (enemy.material) addRunMaterial(state, enemy.material, 1);
  if (rng() < (enemy.id === "executioner" ? 0.9 : 0.24)) {
    const drop = enemy.id === "executioner" ? "saint_bone" : (enemy.id === "guard" ? "iron_sword" : "beast_hide");
    state.run.loot.items.push(drop);
  }
  state.run.currentNodeState.resolved = true;
  state.run.currentNodeState.combatResult = "victory";
  state.run.currentNodeState.result = `${enemy.name} повержен. Получено ${enemy.xp} опыта; добыча будет доставлена в убежище, если ты завершишь вылазку.`;
  state.run.log.push(state.run.currentNodeState.result);
  state.run.combat = null;
  state.screen = "expedition";
}

function finishRun(state, outcome, text) {
  state.run.outcome = outcome;
  state.run.resultText = text;
  state.screen = "result";
  state.run.combat = null;
}

export function playerAction(state, action, rng = Math.random) {
  if (!state.run?.combat || state.screen !== "combat") return state;
  const combat = state.run.combat;
  const hero = state.hero;
  const enemy = combat.enemy;
  const stats = calculateStats(hero);
  let playerMessage = "";
  let damage = 0;

  if (action === "fast") {
    damage = Math.max(2, Math.round(stats.attack - enemy.defense + randomInt(-1, 2, rng)));
    const criticalChance = Math.min(0.24, 0.06 + stats.accuracy / 100);
    if (rng() < criticalChance) damage = Math.round(damage * 1.5);
    enemy.currentHp -= damage;
    hero.stamina = Math.min(stats.maxStamina, hero.stamina + 1);
    playerMessage = `Ты наносишь быстрый удар: ${damage} урона.`;
  } else if (action === "heavy") {
    if (hero.stamina < 3) {
      combat.log.unshift("Недостаточно выносливости для тяжёлого удара.");
      return state;
    }
    hero.stamina -= 3;
    damage = Math.max(3, Math.round(stats.attack * 1.72 - enemy.defense));
    enemy.currentHp -= damage;
    playerMessage = `Тяжёлый удар пробивает защиту: ${damage} урона.`;
  } else if (action === "guard") {
    combat.defending = true;
    hero.stamina = Math.min(stats.maxStamina, hero.stamina + 2);
    playerMessage = "Ты принимаешь стойку и готовишься отразить удар.";
  } else if (action === "potion") {
    if (!removeItem(hero, "red_tonic")) {
      combat.log.unshift("В сумке не осталось кровавого настоя.");
      return state;
    }
    const before = hero.hp;
    hero.hp = Math.min(stats.maxHp, hero.hp + 30);
    playerMessage = `Ты выпиваешь настой и восстанавливаешь ${hero.hp - before} здоровья.`;
  } else if (action === "antidote") {
    if (!removeItem(hero, "antidote")) {
      combat.log.unshift("Противоядия нет.");
      return state;
    }
    hero.statuses = hero.statuses.filter((status) => status !== "poison");
    playerMessage = "Горькое противоядие обжигает горло. Отравление снято.";
  } else if (action === "escape") {
    if (rng() < 0.68) {
      finishRun(state, "retreat", "Ты отступаешь к Приюту. Часть добычи удалось унести, но путь к склепу остался незавершённым.");
    } else {
      playerMessage = "Отступление сорвалось. Противник не даёт тебе уйти.";
    }
    if (state.screen === "result") return state;
  } else {
    return state;
  }

  combat.log.unshift(playerMessage);
  if (enemy.currentHp <= 0) {
    winCombat(state, rng);
    return state;
  }

  const heavy = enemy.intent === "heavy";
  let incoming = Math.max(2, Math.round(enemy.damage * (heavy ? 1.55 : 1) - stats.defense * 0.45));
  const dodged = rng() < Math.min(0.25, stats.agility * 0.03);
  if (dodged) {
    incoming = 0;
    playerMessage = "Ты уходишь с линии удара. Противник рассекает пустоту.";
    combat.defending = false;
  } else if (combat.defending) {
    incoming = Math.max(0, incoming - (heavy ? stats.defense + 8 : stats.defense + 5));
    playerMessage = heavy && incoming === 0
      ? "Ты точно принимаешь удар на защиту и полностью гасишь замах."
      : `Ты смягчаешь удар и получаешь ${incoming} урона.`;
    combat.defending = false;
  } else {
    playerMessage = heavy
      ? `Тяжёлая атака попадает! Ты теряешь ${incoming} здоровья.`
      : `Противник атакует. Ты теряешь ${incoming} здоровья.`;
  }
  hero.hp = Math.max(0, hero.hp - incoming);
  combat.log.unshift(playerMessage);
  enemy.turn += 1;
  enemy.intent = enemy.turn % 2 === 0 ? "heavy" : "normal";
  if (hero.hp <= 0) {
    finishRun(state, "defeat", "Ты падаешь на холодный камень. Спутники находят тебя у дороги, но добыча остаётся в проклятых землях.");
  } else {
    combat.log.unshift(enemy.intent === "heavy" ? "Противник снова готовит тяжёлый замах." : "Противник ищет брешь в твоей защите.");
  }
  combat.log = combat.log.slice(0, 7);
  return state;
}

export function advanceNode(state) {
  if (!state.run || !state.run.currentNodeState.resolved) return state;
  const node = currentNode(state);
  if (node?.type === "boss") {
    finishRun(state, "victory", "Колокольный палач пал. В глубине склепа обнаружена печать, связанная с молчанием дорожного колокола. Ты возвращаешься в Приют с добычей и новой зацепкой.");
    state.hero.quest.completed = true;
    state.hero.quest.progress = 1;
    addJournal(state.hero, "Колокол умолк", "В Склепе Безымянных ты победил Колокольного палача и нашёл древнюю печать. Она не отпугивала скверну — она удерживала нечто под землёй.");
    return state;
  }
  state.run.nodeIndex += 1;
  if (state.run.nodeIndex >= state.run.route.length) {
    finishRun(state, "victory", "Ты завершил путь по Серому Тракту и возвращаешься в Приют.");
    return state;
  }
  state.run.currentNodeState = { resolved: false, started: false };
  const next = currentNode(state);
  state.notice = `Новая точка маршрута: ${next.title}.`;
  return state;
}

export function returnToHub(state) {
  if (!state.run) {
    state.screen = "hub";
    return state;
  }
  const outcome = state.run.outcome;
  const loot = state.run.loot;
  if (outcome === "victory") {
    state.hero.silver += loot.silver;
    Object.entries(loot.materials).forEach(([id, amount]) => addItem(state.hero, id, amount));
    loot.items.forEach((id) => addItem(state.hero, id));
    state.notice = `Вылазка завершена. Получено ${loot.silver} серебра, материалов: ${Object.values(loot.materials).reduce((a,b)=>a+b,0)}, предметов: ${loot.items.length}.`;
  } else if (outcome === "retreat") {
    const silver = Math.floor(loot.silver * 0.5);
    state.hero.silver += silver;
    Object.entries(loot.materials).forEach(([id, amount]) => addItem(state.hero, id, Math.floor(amount * 0.5)));
    state.notice = `Ты вернулся с половиной серебра (${silver}). Остальная добыча потеряна.`;
  } else {
    state.notice = "Ты выжил, но оставил всю добычу в проклятых землях.";
  }
  const stats = calculateStats(state.hero);
  state.hero.hp = stats.maxHp;
  state.hero.stamina = stats.maxStamina;
  state.run = null;
  state.screen = "hub";
  return state;
}

export function saveGame(state) {
  if (typeof localStorage === "undefined") return false;
  localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  return true;
}

export function loadGame() {
  if (typeof localStorage === "undefined") return null;
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const state = JSON.parse(raw);
    if (state.version !== 1 || !state.hero || !state.hero.gear || !state.hero.inventory) return null;
    return state;
  } catch {
    return null;
  }
}

export function deleteSave() {
  if (typeof localStorage !== "undefined") localStorage.removeItem(SAVE_KEY);
}

export function resetForTests() {
  return createNewGame("Тестовый герой", "soldier");
}
