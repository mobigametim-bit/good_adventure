export const WEAPONS = {
  primary: {
    id: "primary",
    name: "Костяной арбалет",
    kind: "ОСНОВНОЕ ОРУЖИЕ",
    description: "Надёжный выстрел без расхода боеприпасов.",
    damage: 18,
    ammo: null,
    ammoName: "Без ограничений",
    icon: "➶"
  },
  special: {
    id: "special",
    name: "Рунный болтомёт",
    kind: "ОСОБОЕ ОРУЖИЕ",
    description: "Рунический заряд пробивает защиту.",
    damage: 29,
    ammo: "rune",
    ammoName: "Рунические заряды",
    icon: "✧"
  },
  destructive: {
    id: "destructive",
    name: "Громовой болтомёт",
    kind: "РАЗРУШИТЕЛЬНОЕ ОРУЖИЕ",
    description: "Тяжёлый снаряд с огромной пробивной силой.",
    damage: 48,
    ammo: "blast",
    ammoName: "Громовые заряды",
    icon: "✹"
  }
};

export const ENEMY = {
  id: "ash_knight",
  name: "Рыцарь Пепельной Стражи",
  level: 8,
  title: "ЗАКОВАННЫЙ В ПЕПЕЛЕ",
  description: "Старый страж не помнит, кого должен охранять. Но его щит всё ещё поднят.",
  health: 112,
  shield: 42,
  damage: 14,
  heavyDamage: 21,
  icon: "♜"
};

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export function createBattle() {
  return {
    status: "active",
    turn: 1,
    hero: {
      name: "Серый охотник",
      level: 8,
      health: 100,
      maxHealth: 100,
      shield: 32,
      maxShield: 32
    },
    enemy: {
      ...ENEMY,
      health: ENEMY.health,
      maxHealth: ENEMY.health,
      shield: ENEMY.shield,
      maxShield: ENEMY.shield
    },
    ammo: { rune: 4, blast: 2 },
    potions: 1,
    lastShot: null,
    log: [
      "Ты встречаешь рыцаря у ворот заброшенного монастыря.",
      "Щит противника поднят. Выбери оружие и поймай точный момент для выстрела."
    ]
  };
}

export function getPrecision(position) {
  const p = clamp(Number(position) || 0, 0, 1);
  const distance = Math.abs(p - 0.5);

  if (distance <= 0.035) {
    return { key: "perfect", label: "ИДЕАЛЬНО", multiplier: 1.6 };
  }
  if (distance <= 0.11) {
    return { key: "good", label: "ТОЧНО", multiplier: 1.25 };
  }
  if (distance <= 0.22) {
    return { key: "normal", label: "УВЕРЕННО", multiplier: 1 };
  }
  return { key: "weak", label: "СЛАБО", multiplier: 0.65 };
}

export function absorbDamage(target, amount) {
  const damage = Math.max(0, Math.round(amount));
  const shieldDamage = Math.min(target.shield, damage);
  target.shield -= shieldDamage;
  const healthDamage = Math.min(target.health, damage - shieldDamage);
  target.health -= healthDamage;
  return { total: shieldDamage + healthDamage, shieldDamage, healthDamage };
}

function addLog(state, message) {
  state.log.unshift(message);
  state.log = state.log.slice(0, 8);
}

function enemyTurn(state) {
  const heavy = state.turn % 3 === 0;
  const damage = heavy ? state.enemy.heavyDamage : state.enemy.damage;
  const result = absorbDamage(state.hero, damage);
  if (result.healthDamage > 0) {
    addLog(state, (heavy ? "Тяжёлый удар" : "Ответный удар") + ": -" + result.healthDamage + " здоровья; щит поглотил " + result.shieldDamage + ".");
  } else {
    addLog(state, (heavy ? "Тяжёлый удар" : "Ответный удар") + ": щит поглотил " + result.shieldDamage + " урона.");
  }
  if (state.hero.health <= 0) {
    state.status = "defeat";
    addLog(state, "Ты пал. Поединок окончен.");
  }
  state.turn += 1;
}

export function fireWeapon(state, weaponId, position) {
  if (!state || state.status !== "active") return { ok: false, reason: "Бой уже завершён." };
  const weapon = WEAPONS[weaponId];
  if (!weapon) return { ok: false, reason: "Неизвестный тип оружия." };
  if (weapon.ammo && state.ammo[weapon.ammo] <= 0) {
    addLog(state, "Боеприпасы для оружия «" + weapon.name + "» закончились.");
    return { ok: false, reason: "Нет боеприпасов." };
  }

  if (weapon.ammo) state.ammo[weapon.ammo] -= 1;
  const precision = getPrecision(position);
  const damage = Math.max(1, Math.round(weapon.damage * precision.multiplier));
  const result = absorbDamage(state.enemy, damage);
  state.lastShot = {
    weaponId,
    weaponName: weapon.name,
    precision: precision.label,
    precisionKey: precision.key,
    multiplier: precision.multiplier,
    damage: result.total,
    shieldDamage: result.shieldDamage,
    healthDamage: result.healthDamage
  };

  addLog(
    state,
    weapon.name + ": " + precision.label.toLowerCase() + " попадание, " +
    result.total + " урона (щит -" + result.shieldDamage + ", здоровье -" + result.healthDamage + ")."
  );

  if (state.enemy.health <= 0) {
    state.status = "victory";
    addLog(state, "Рыцарь Пепельной Стражи повержен.");
    return { ok: true, result: state.lastShot };
  }

  enemyTurn(state);
  return { ok: true, result: state.lastShot };
}

export function usePotion(state) {
  if (!state || state.status !== "active") return { ok: false, reason: "Бой уже завершён." };
  if (state.potions <= 0) return { ok: false, reason: "Фляга пуста." };
  if (state.hero.health >= state.hero.maxHealth) return { ok: false, reason: "Здоровье уже полное." };
  const before = state.hero.health;
  state.hero.health = Math.min(state.hero.maxHealth, state.hero.health + 30);
  state.potions -= 1;
  addLog(state, "Ты выпиваешь настой и восстанавливаешь " + (state.hero.health - before) + " здоровья. Противник не успевает ответить.");
  return { ok: true, restored: state.hero.health - before };
}

export function resetBattle() {
  return createBattle();
}
