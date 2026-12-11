export const ORIGINS = {
  soldier: {
    name: "Разорившийся солдат",
    tagline: "Ты знаешь цену строю, стали и приказам.",
    description: "Крепкий боец с надёжным клинком и щитом. Прощает ошибки в первых схватках.",
    attributes: { strength: 3, agility: 1, endurance: 3, will: 1 },
    gear: { weapon: "rusted_sword", armor: "patched_coat", charm: null },
    inventory: { red_tonic: 2, antidote: 1 },
    icon: "⚔",
    bonus: "Сила +3 · Стойкость +3"
  },
  scout: {
    name: "Лесной следопыт",
    tagline: "Ты читаешь следы там, где другие видят грязь.",
    description: "Подвижный охотник. Чаще уклоняется и наносит точные удары, но хуже переносит тяжёлые попадания.",
    attributes: { strength: 1, agility: 3, endurance: 1, will: 2 },
    gear: { weapon: "hunting_spear", armor: "trail_leathers", charm: null },
    inventory: { red_tonic: 2, antidote: 1 },
    icon: "⌖",
    bonus: "Ловкость +3 · Воля +2"
  },
  healer: {
    name: "Ученик лекаря",
    tagline: "Ты умеешь спасать жизнь. Иногда — отнимать её.",
    description: "Выносливый странник с крепкой волей и знанием трав. Начинает с дополнительным лечебным припасом.",
    attributes: { strength: 1, agility: 1, endurance: 2, will: 3 },
    gear: { weapon: "ash_staff", armor: "patched_coat", charm: "bone_charm" },
    inventory: { red_tonic: 3, antidote: 1 },
    icon: "✚",
    bonus: "Воля +3 · Настойки +1"
  }
};

export const ITEMS = {
  rusted_sword: { id: "rusted_sword", name: "Ржавый меч", type: "weapon", slot: "weapon", rarity: "common", rarityName: "Обычный", attack: 6, description: "Клинок с зазубренным краем. Всё ещё опасен в умелых руках." },
  hunting_spear: { id: "hunting_spear", name: "Охотничье копьё", type: "weapon", slot: "weapon", rarity: "common", rarityName: "Обычный", attack: 5, accuracy: 5, description: "Длинное древко помогает держать зверя на расстоянии." },
  ash_staff: { id: "ash_staff", name: "Посох из ясеня", type: "weapon", slot: "weapon", rarity: "uncommon", attack: 4, will: 1, description: "Сухое дерево хранит запах старых костров." },
  patched_coat: { id: "patched_coat", name: "Латаный кафтан", type: "armor", slot: "armor", rarity: "common", rarityName: "Обычный", defense: 2, description: "Кожа и грубая ткань. Лучше, чем ничего." },
  trail_leathers: { id: "trail_leathers", name: "Дорожная кожа", type: "armor", slot: "armor", rarity: "uncommon", rarityName: "Добротный", defense: 1, agility: 1, description: "Не мешает двигаться и почти не шумит." },
  bone_charm: { id: "bone_charm", name: "Костяной оберег", type: "charm", slot: "charm", rarity: "uncommon", rarityName: "Добротный", maxHp: 7, will: 1, description: "На кости вырезан знак, который ты не умеешь читать." },
  iron_sword: { id: "iron_sword", name: "Кузнечный палаш", type: "weapon", slot: "weapon", rarity: "rare", rarityName: "Редкий", attack: 10, description: "Тяжёлый клинок хорошей выделки. Не задаёт вопросов о своём владельце." },
  beast_hide: { id: "beast_hide", name: "Плащ из звериной шкуры", type: "armor", slot: "armor", rarity: "uncommon", rarityName: "Добротный", defense: 4, endurance: 1, description: "Пахнет болотом, дымом и кровью." },
  saint_bone: { id: "saint_bone", name: "Кость безымянного святого", type: "charm", slot: "charm", rarity: "rare", rarityName: "Редкий", maxHp: 12, will: 2, description: "Тёплая на ощупь кость. Иногда внутри слышен тихий звон." },
  red_tonic: { id: "red_tonic", name: "Кровавый настой", type: "consumable", rarity: "common", heal: 30, description: "Густой настой горьких трав. Восстанавливает 30 здоровья." },
  antidote: { id: "antidote", name: "Горькое противоядие", type: "consumable", rarity: "common", cure: "poison", description: "Снимает отравление." },
  iron_ore: { id: "iron_ore", name: "Железная руда", type: "material", rarity: "common", description: "Подойдёт для простой кузнечной работы." },
  beast_fang: { id: "beast_fang", name: "Клык гончей", type: "material", rarity: "uncommon", description: "Трофей болотного зверя." },
  ash_dust: { id: "ash_dust", name: "Пепельная пыль", type: "material", rarity: "uncommon", description: "Остаток после соприкосновения со скверной." }
};

export const ENEMIES = {
  scavenger: {
    id: "scavenger", name: "Падальщик", kind: "Человек", icon: "☠", role: "Быстрый мародёр",
    hp: 29, damage: 7, defense: 1, xp: 14, silver: [5, 9], material: "iron_ore",
    intro: "Из-под сгнившего плаща на тебя смотрят мутные глаза. В руке — короткий тесак.",
    attacks: ["Рваный выпад", "Удар тесаком"]
  },
  hound: {
    id: "hound", name: "Болотная гончая", kind: "Искажённый зверь", icon: "♞", role: "Стремительный хищник",
    hp: 39, damage: 8, defense: 1, xp: 20, silver: [6, 12], material: "beast_fang",
    intro: "Зверь выходит из тумана боком. Его рёбра двигаются под кожей, будто там кто-то дышит.",
    attacks: ["Прыжок из тумана", "Укус"]
  },
  guard: {
    id: "guard", name: "Осквернённый страж", kind: "Нежить", icon: "♜", role: "Тяжёлый защитник",
    hp: 58, damage: 11, defense: 4, xp: 27, silver: [8, 14], material: "iron_ore",
    intro: "В старой броне что-то шевелится. Страж поднимает ржавый топор, не издав ни звука.",
    attacks: ["Тяжёлый замах", "Глухой удар"]
  },
  acolyte: {
    id: "acolyte", name: "Пепельный послушник", kind: "Культист", icon: "✦", role: "Ритуалист",
    hp: 42, damage: 8, defense: 1, xp: 24, silver: [8, 13], material: "ash_dust",
    intro: "Послушник чертит знак в воздухе. Пепел поднимается с земли и кружится вокруг его пальцев.",
    attacks: ["Пепельное проклятие", "Удар ритуальным ножом"]
  },
  executioner: {
    id: "executioner", name: "Колокольный палач", kind: "Босс · Искажённый человек", icon: "♛", role: "Хранитель склепа",
    hp: 118, damage: 13, defense: 4, xp: 85, silver: [25, 38], material: "ash_dust",
    intro: "Под сводом склепа стоит высокая фигура. На её спине закреплён расколотый колокол. Каждый шаг отдаётся в костях.",
    attacks: ["Раскалывающий замах", "Звон пустоты", "Удар цепью"]
  }
};

export const ROUTE = [
  { id: "wounded_sentinel", type: "event", title: "След на обочине", subtitle: "Кто-то ещё жив", icon: "✚" },
  { id: "scavenger_encounter", type: "encounter", title: "Засада мародёров", enemy: "scavenger", icon: "⚔" },
  { id: "roadside_cache", type: "cache", title: "Забытый обоз", subtitle: "Среди грязи блеснул металл", icon: "▣" },
  { id: "old_shrine", type: "rest", title: "Придорожная часовня", subtitle: "Здесь ещё горит свеча", icon: "♧" },
  { id: "marsh_hound", type: "encounter", title: "Шорох в низине", enemy: "hound", icon: "⚔" },
  { id: "crypt_guard", type: "encounter", title: "Страж у входа", enemy: "guard", icon: "⚔" },
  { id: "ash_acolyte", type: "encounter", title: "Пепельная молитва", enemy: "acolyte", icon: "✦" },
  { id: "crypt_boss", type: "boss", title: "Склеп Безымянных", enemy: "executioner", icon: "♛" }
];

export const SLOT_NAMES = { weapon: "Оружие", armor: "Броня", charm: "Оберег" };
