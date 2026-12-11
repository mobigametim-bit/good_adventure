import { ORIGINS, ITEMS, ENEMIES, SLOT_NAMES, ROUTE } from "./data.js";
import {
  createNewGame, calculateStats, startExpedition, currentNode,
  resolveEvent, openCache, restAtNode, startCombat, playerAction,
  advanceNode, returnToHub, equipItem, loadGame, saveGame, deleteSave
} from "./engine.js";

const app = document.querySelector("#app");
let state = loadGame();
let activeTab = "home";
let selectedOrigin = "soldier";
let toastTimer = null;

const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[char]));
const number = (value) => Math.max(0, Math.round(value));
const bar = (value, max, tone = "") => {
  const pct = Math.max(0, Math.min(100, (value / Math.max(1, max)) * 100));
  return `<div class="meter ${tone}"><span style="width:${pct}%"></span></div>`;
};
const itemCount = (id) => state?.hero?.inventory?.[id] || 0;
const itemName = (id) => ITEMS[id]?.name || id;
const stats = () => calculateStats(state.hero);
const fmtMaterials = (materials) => Object.entries(materials || {}).map(([id, qty]) => `<span>${escapeHtml(itemName(id))} ×${qty}</span>`).join("");

function persist() {
  if (state) saveGame(state);
}

function showToast(message) {
  const old = document.querySelector(".toast");
  if (old) old.remove();
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = message;
  document.body.append(el);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.remove(), 2600);
}

function header() {
  return `
    <header class="topbar">
      <div class="brand">
        <div class="brand-mark">✦</div>
        <div><div class="brand-title">GOOD ADVENTURE</div><div class="brand-sub">ПЕПЕЛЬНЫЙ ПРОЛОГ <i>·</i> v0.1</div></div>
      </div>
      <div class="topbar-right">
        <span class="save-state"><b></b> Локальное сохранение</span>
        <a class="source-link" href="https://github.com/mobigametim-bit/good_adventure" target="_blank" rel="noreferrer">ПРОЕКТ НА GITHUB ↗</a>
      </div>
    </header>`;
}

function renderStart() {
  const origin = ORIGINS[selectedOrigin];
  return `
    <main class="start-screen">
      <div class="start-art"><div class="moon"></div><div class="ruin ruin-one"></div><div class="ruin ruin-two"></div><div class="start-figure">♜</div><div class="start-caption">СЕРЫЙ ТРАКТ · ЗЕМЛИ ЗА КОЛОКОЛЬНОЙ СТЕНОЙ</div></div>
      <div class="start-copy">
        <div class="eyebrow">ОДИНОЧНАЯ RPG · ТЁМНОЕ ФЭНТЕЗИ</div>
        <h1>Мир не спасают.<br><em>В нём выживают.</em></h1>
        <p class="lead">Королевства пали. Старые дороги принадлежат мёртвым. В Приюте Пепельного Колокола ещё горит огонь — и кто-то должен выяснить, почему замолчал колокол.</p>
        <div class="start-form">
          <label for="hero-name">ИМЯ ПУТНИКА</label>
          <input id="hero-name" maxlength="22" value="Странник" autocomplete="off" />
          <div class="origin-label">ВЫБЕРИ ПРОШЛОЕ</div>
          <div class="origin-grid">
            ${Object.entries(ORIGINS).map(([id, o]) => `
              <button class="origin-card ${selectedOrigin === id ? "selected" : ""}" data-action="select-origin" data-origin="${id}">
                <span class="origin-icon">${o.icon}</span><b>${escapeHtml(o.name)}</b><small>${escapeHtml(o.bonus)}</small>
              </button>`).join("")}
          </div>
          <div class="origin-detail"><b>${escapeHtml(origin.tagline)}</b><span>${escapeHtml(origin.description)}</span></div>
          <button class="button button-primary button-wide" data-action="new-game">НАЧАТЬ ПУТЬ <span>→</span></button>
          <div class="tiny-note">Прогресс сохраняется в этом браузере. Это ранний прототип: баланс и механики будут меняться.</div>
        </div>
      </div>
    </main>`;
}

function leftNav() {
  const tabs = [
    ["home", "⌂", "Убежище"],
    ["gear", "⚒", "Снаряжение"],
    ["journal", "▤", "Хроника"]
  ];
  return `
    <aside class="left-rail">
      <div class="rail-section-label">ПУТЬ СТРАННИКА</div>
      ${tabs.map(([id, icon, name]) => `
        <button class="nav-button ${activeTab === id && state.screen === "hub" ? "active" : ""}" data-action="tab" data-tab="${id}" ${state.screen !== "hub" ? "disabled" : ""}>
          <span>${icon}</span>${name}
        </button>`).join("")}
      <div class="rail-divider"></div>
      <div class="rail-section-label">ТЕКУЩАЯ ЦЕЛЬ</div>
      <div class="quest-mini">
        <div class="quest-kicker">КОНТРАКТ I</div>
        <b>Колокол умолк</b>
        <p>Узнать, почему замолчал дорожный колокол.</p>
        <span class="quest-status ${state.hero.quest.completed ? "done" : ""}">${state.hero.quest.completed ? "ВЫПОЛНЕНО" : "ОЖИДАЕТ ВЫЛАЗКИ"}</span>
      </div>
      <div class="rail-bottom">
        <button class="text-button" data-action="reset-save">Начать заново</button>
        <span>Сборка 0.1.0 · Пролог</span>
      </div>
    </aside>`;
}

function rightPanel() {
  const hero = state.hero;
  const s = stats();
  const xpRequired = hero.level * 45;
  const gear = ["weapon", "armor", "charm"].map((slot) => {
    const id = hero.gear[slot];
    return `<div class="equipped-row"><span class="slot-icon">${slot === "weapon" ? "⚔" : slot === "armor" ? "⬟" : "✧"}</span><div><small>${SLOT_NAMES[slot]}</small><b>${id ? escapeHtml(itemName(id)) : "Пусто"}</b></div></div>`;
  }).join("");
  return `
    <aside class="right-rail">
      <div class="hero-card">
        <div class="hero-card-top"><span>ПУТНИК</span><span class="level-pill">УР. ${hero.level}</span></div>
        <div class="hero-avatar">${ORIGINS[hero.originId].icon}</div>
        <h3>${escapeHtml(hero.name)}</h3>
        <p>${escapeHtml(ORIGINS[hero.originId].name)}</p>
        <div class="health-label"><span>ЗДОРОВЬЕ</span><b>${hero.hp} / ${s.maxHp}</b></div>
        ${bar(hero.hp, s.maxHp, "health")}
        <div class="health-label stamina-label"><span>ВЫНОСЛИВОСТЬ</span><b>${hero.stamina} / ${s.maxStamina}</b></div>
        ${bar(hero.stamina, s.maxStamina, "stamina")}
        <div class="xp-label"><span>ОПЫТ</span><span>${hero.xp} / ${xpRequired}</span></div>
        ${bar(hero.xp, xpRequired, "xp")}
      </div>
      <div class="rail-panel">
        <div class="panel-heading">ХАРАКТЕРИСТИКИ <span>✦</span></div>
        <div class="stat-grid">
          <div><small>Сила</small><b>${hero.attributes.strength}</b></div>
          <div><small>Ловкость</small><b>${hero.attributes.agility}</b></div>
          <div><small>Стойкость</small><b>${hero.attributes.endurance}</b></div>
          <div><small>Воля</small><b>${hero.attributes.will}</b></div>
        </div>
        <div class="derived-stats"><span>Урон <b>${s.attack.toFixed(0)}</b></span><span>Защита <b>${s.defense}</b></span></div>
      </div>
      <div class="rail-panel">
        <div class="panel-heading">СНАРЯЖЕНИЕ</div>
        ${gear}
        <button class="small-link" data-action="tab" data-tab="gear" ${state.screen !== "hub" ? "disabled" : ""}>Открыть сумку →</button>
      </div>
      <div class="currency-line"><span>◈ Серебро</span><b>${hero.silver}</b></div>
    </aside>`;
}

function renderHub() {
  return `
    <section class="view hub-view">
      <div class="scene-hero hub-art">
        <div class="scene-topline"><span>ПОСЛЕДНЕЕ УБЕЖИЩЕ</span><span>СЕВЕРНЫЕ ЗЕМЛИ · ПОЗДНИЙ ВЕЧЕР</span></div>
        <div class="scene-copy"><div class="eyebrow">ГЛАВА I · ПЕПЕЛЬНЫЙ КОЛОКОЛ</div><h1>Приют Пепельного<br>Колокола</h1><p>За стенами поселения туман глотает дорогу. В часовне горит последняя свеча. Староста ждёт ответа.</p></div>
        <div class="bell-silhouette">♜</div>
      </div>
      <div class="notice-strip"><span>✦</span><div><b>${escapeHtml(state.notice || "Огонь в очаге ещё не погас.")}</b><small>Староста: «Колокол молчит уже три ночи. Дозорный не вернулся».</small></div></div>
      <div class="section-heading"><div><div class="eyebrow">ПЕРЕД ДОРОГОЙ</div><h2>Подготовка к вылазке</h2></div><span class="muted-label">УБЕЖИЩЕ</span></div>
      <div class="hub-services">
        <div class="service-card"><span class="service-icon">✚</span><div><b>Лекарь</b><p>Залечить раны и пополнить настои.</p><small>Здоровье восстановлено при возвращении</small></div></div>
        <div class="service-card"><span class="service-icon">⚒</span><div><b>Кузнец</b><p>Проверить оружие и разобрать трофеи.</p><small>Простое снаряжение уже доступно</small></div></div>
        <div class="service-card"><span class="service-icon">▤</span><div><b>Доска контрактов</b><p>«Колокол умолк» — выяснить судьбу дозорного.</p><small>${state.hero.quest.completed ? "КОНТРАКТ ЗАКРЫТ" : "НАГРАДА: СЕРЕБРО · ОПЫТ · РЕЛИКВИЯ"}</small></div></div>
      </div>
      <div class="region-card">
        <div class="region-art"><div class="fog-layer"></div><div class="road-mark">✦</div><span>ЗЕМЛИ ЗА КОЛОКОЛЬНОЙ СТЕНОЙ</span></div>
        <div class="region-info"><div class="eyebrow">ДОСТУПНАЯ ОБЛАСТЬ · УГРОЗА I</div><h2>Серый Тракт</h2><p>Старая дорога к монастырю. Заброшенные телеги, пустые деревни и следы того, что не должно ходить после заката.</p><div class="region-meta"><span>⌖ 6 этапов пути</span><span>♜ 4 вида угроз</span><span>▣ 1 подземелье</span></div><button class="button button-primary" data-action="begin-run">ОТПРАВИТЬСЯ В ВЫЛАЗКУ <span>→</span></button></div>
      </div>
      <div class="below-note">Вылазка состоит из шести точек. Опыт сохраняется сразу, добычу из сумки вылазки нужно доставить в Приют.</div>
    </section>`;
}

function renderInventory() {
  const hero = state.hero;
  const slots = ["weapon", "armor", "charm"];
  const equipped = slots.map((slot) => {
    const id = hero.gear[slot];
    const item = ITEMS[id];
    return `<div class="gear-slot"><div class="gear-symbol">${slot === "weapon" ? "⚔" : slot === "armor" ? "⬟" : "✧"}</div><div class="gear-data"><small>${SLOT_NAMES[slot]}</small><b>${item ? escapeHtml(item.name) : "Пусто"}</b><span>${item ? itemStatText(item) : "Нет предмета"}</span></div><span class="rarity-dot ${item?.rarity || ""}"></span></div>`;
  }).join("");
  const bag = Object.entries(hero.inventory).filter(([,qty]) => qty > 0).map(([id,qty]) => {
    const item = ITEMS[id];
    return `<article class="item-card">
      <div class="item-symbol ${item.rarity || "common"}">${item.type === "weapon" ? "⚔" : item.type === "armor" ? "⬟" : item.type === "charm" ? "✧" : item.type === "consumable" ? "⚗" : "◈"}</div>
      <div class="item-copy"><div class="item-title"><b>${escapeHtml(item.name)}</b><span>×${qty}</span></div><small>${escapeHtml(item.rarityName || typeLabel(item.type))} · ${escapeHtml(item.description)}</small><div class="item-stats">${itemStatText(item)}</div></div>
      ${item.slot ? `<button class="button button-secondary button-small" data-action="equip" data-item="${id}">НАДЕТЬ</button>` : `<span class="item-type">${typeLabel(item.type)}</span>`}
    </article>`;
  }).join("");
  return `
    <section class="view inventory-view">
      <div class="page-title"><div class="eyebrow">СНАРЯЖЕНИЕ ПУТНИКА</div><h1>Сумка и экипировка</h1><p>Сравнивай свойства перед тем, как менять снаряжение. Надетый предмет возвращается в сумку.</p></div>
      <div class="inventory-layout">
        <div class="inventory-column"><div class="section-heading compact"><h2>Надето сейчас</h2><span class="muted-label">3 СЛОТА</span></div><div class="gear-list">${equipped}</div>
          <div class="derived-box"><div><small>АТАКА</small><b>${stats().attack.toFixed(0)}</b></div><div><small>ЗАЩИТА</small><b>${stats().defense}</b></div><div><small>МАКС. ЗДОРОВЬЕ</small><b>${stats().maxHp}</b></div></div>
        </div>
        <div class="inventory-column"><div class="section-heading compact"><h2>Содержимое сумки</h2><span class="muted-label">${Object.values(hero.inventory).reduce((a,b)=>a+b,0)} ПРЕДМ.</span></div>
          <div class="item-list">${bag || '<div class="empty-state">Сумка пуста. Новые трофеи можно найти в вылазке.</div>'}</div>
        </div>
      </div>
    </section>`;
}

function itemStatText(item) {
  const parts = [];
  if (item.attack) parts.push(`Урон +${item.attack}`);
  if (item.defense) parts.push(`Защита +${item.defense}`);
  if (item.maxHp) parts.push(`Здоровье +${item.maxHp}`);
  if (item.strength) parts.push(`Сила +${item.strength}`);
  if (item.agility) parts.push(`Ловкость +${item.agility}`);
  if (item.endurance) parts.push(`Стойкость +${item.endurance}`);
  if (item.will) parts.push(`Воля +${item.will}`);
  if (item.heal) parts.push(`Лечение ${item.heal}`);
  return parts.join(" · ") || typeLabel(item.type);
}
function typeLabel(type) {
  return ({ weapon:"Оружие", armor:"Броня", charm:"Оберег", consumable:"Расходник", material:"Материал" })[type] || type;
}

function renderJournal() {
  return `
    <section class="view journal-view">
      <div class="page-title"><div class="eyebrow">ПАМЯТЬ И СВИДЕТЕЛЬСТВА</div><h1>Хроника странника</h1><p>История мира собирается из обрывков, которые пережили своих владельцев.</p></div>
      <div class="quest-card"><div class="quest-kicker">ГЛАВА I · КОНТРАКТ</div><h2>Колокол умолк</h2><p>Выяснить, почему замолчал дорожный колокол, и проверить судьбу пропавшего дозорного.</p><div class="quest-progress ${state.hero.quest.completed ? "complete" : ""}">${state.hero.quest.completed ? "✓ Контракт выполнен" : "○ Ожидает завершения вылазки"}</div></div>
      <div class="section-heading compact"><h2>Найденные записи</h2><span class="muted-label">${state.hero.journal.length} ЗАП.</span></div>
      <div class="journal-list">${state.hero.journal.map((entry) => `<article class="journal-entry"><span class="journal-mark">✧</span><div><small>${escapeHtml(entry.date)}</small><b>${escapeHtml(entry.title)}</b><p>${escapeHtml(entry.text)}</p></div></article>`).join("")}</div>
    </section>`;
}

function progressRoute() {
  return `
    <div class="route-progress">
      ${state.run.route.map((node, index) => `<div class="route-step ${index < state.run.nodeIndex ? "passed" : index === state.run.nodeIndex ? "current" : ""}"><span>${index < state.run.nodeIndex ? "✓" : node.icon}</span><small>${index + 1}</small></div>`).join("")}
    </div>`;
}

function renderExpedition() {
  const node = currentNode(state);
  const nstate = state.run.currentNodeState;
  const total = state.run.route.length;
  let body = "";
  if (nstate.combatResult === "victory") {
    body = `
      <div class="node-illustration battle-won"><span>✦</span></div>
      <div class="eyebrow">СТОЛКНОВЕНИЕ ЗАВЕРШЕНО</div><h2>Противник повержен</h2>
      <p>${escapeHtml(nstate.result)}</p>
      <div class="loot-preview"><b>Добыча вылазки</b><span>◈ ${state.run.loot.silver} серебра</span><span>${fmtMaterials(state.run.loot.materials)}</span><span>Предметов: ${state.run.loot.items.length}</span></div>
      <button class="button button-primary" data-action="continue-route">ПРОДОЛЖИТЬ ПУТЬ →</button>`;
  } else if (node.type === "event") {
    body = `
      <div class="event-scene"><div class="event-sigil">✚</div><div><div class="eyebrow">СЛУЧАЙНАЯ ВСТРЕЧА</div><h2>Раненый дозорный</h2><p>У придорожного камня лежит человек в сером плаще. Его нога перетянута ремнём, а рядом валяется погасший фонарь. Он просит воды и шепчет о склепе.</p></div></div>
      ${nstate.resolved ? `<div class="result-note">${escapeHtml(nstate.result)}</div><button class="button button-primary" data-action="continue-route">ПРОДОЛЖИТЬ ПУТЬ →</button>` : `
        <div class="choice-list">
          <button class="choice-button" data-action="event-choice" data-choice="help" ${itemCount("red_tonic") < 1 ? "disabled" : ""}><span>✚</span><div><b>Помочь настоем</b><small>Потратить 1 кровавый настой · получить опыт и серебро</small></div><em>→</em></button>
          <button class="choice-button" data-action="event-choice" data-choice="search"><span>⌕</span><div><b>Осмотреть обочину</b><small>Риск получить ранение, шанс найти материалы и серебро</small></div><em>→</em></button>
          <button class="choice-button muted-choice" data-action="event-choice" data-choice="pass"><span>↗</span><div><b>Идти дальше</b><small>Не вмешиваться в чужую судьбу</small></div><em>→</em></button>
        </div>`}`;
  } else if (node.type === "cache") {
    body = `
      <div class="cache-scene"><span>▣</span><small>ОСТАТКИ КАРАВАНА</small></div><div class="eyebrow">НАХОДКА</div><h2>Забытый обоз</h2><p>Под перевёрнутой телегой скрыт железный ящик. Замок заржавел, но крышка чуть поддаётся. Внутри может быть добыча — или старая ловушка.</p>
      ${nstate.resolved ? `<div class="result-note">${escapeHtml(nstate.result)}</div><button class="button button-primary" data-action="continue-route">ПРОДОЛЖИТЬ ПУТЬ →</button>` : `<div class="button-row"><button class="button button-primary" data-action="open-cache">ВСКРЫТЬ ЯЩИК →</button><button class="button button-secondary" data-action="leave-cache">ОСТАВИТЬ</button></div>`}`;
  } else if (node.type === "rest") {
    body = `
      <div class="rest-scene"><span>♧</span></div><div class="eyebrow">ТИХОЕ МЕСТО</div><h2>Придорожная часовня</h2><p>В разбитом окне мерцает свеча. Здесь нет ветра и не слышно шорохов леса. На каменном полу ещё сохранились следы недавнего костра.</p>
      ${nstate.resolved ? `<div class="result-note">${escapeHtml(nstate.result)}</div><button class="button button-primary" data-action="continue-route">ПРОДОЛЖИТЬ ПУТЬ →</button>` : `<div class="button-row"><button class="button button-primary" data-action="rest">ПЕРЕВЕСТИ ДУХ →</button><button class="button button-secondary" data-action="skip-rest">НЕ ЗАДЕРЖИВАТЬСЯ</button></div>`}`;
  } else {
    const enemy = ENEMIES[node.enemy];
    body = `
      <div class="enemy-intro"><div class="enemy-emblem">${enemy.icon}</div><div><div class="eyebrow">${node.type === "boss" ? "ОПАСНОСТЬ · БОСС" : "СТОЛКНОВЕНИЕ"}</div><h2>${escapeHtml(enemy.name)}</h2><p>${escapeHtml(enemy.intro)}</p></div></div>
      <div class="enemy-facts"><span>Угроза: ${enemy.role}</span><span>Здоровье: ${enemy.hp}</span><span>Награда: ${enemy.xp} опыта</span></div>
      ${nstate.combatResult ? `<button class="button button-primary" data-action="continue-route">ПРОДОЛЖИТЬ ПУТЬ →</button>` : `<button class="button button-primary" data-action="start-combat">ВСТУПИТЬ В БОЙ →</button>`}`;
  }
  return `
    <section class="view expedition-view">
      <div class="expedition-top"><div><div class="eyebrow">ВЫЛАЗКА · СЕРЫЙ ТРАКТ</div><h1>Путь в неизвестность</h1></div><div class="run-loot"><small>ДОБЫЧА В СУМКЕ</small><b>◈ ${state.run.loot.silver}</b></div></div>
      ${progressRoute()}
      <div class="node-heading"><span>ЭТАП ${state.run.nodeIndex + 1} / ${total}</span><span>${escapeHtml(node.title)}</span></div>
      <div class="node-card">${body}</div>
      <div class="expedition-footer"><span>Здоровье: <b>${state.hero.hp}/${stats().maxHp}</b></span><span>Настои: <b>${itemCount("red_tonic")}</b></span><span>Опыт сохраняется сразу; добыча — после возвращения.</span></div>
    </section>`;
}

function renderCombat() {
  const combat = state.run.combat;
  const enemy = combat.enemy;
  const hero = state.hero;
  const s = stats();
  const enemyTone = enemy.id === "executioner" ? "boss" : enemy.id;
  const enemyHealth = Math.max(0, enemy.currentHp);
  return `
    <section class="view combat-view">
      <div class="combat-top"><div><div class="eyebrow">СТОЛКНОВЕНИЕ · СЕРЫЙ ТРАКТ</div><h1>Бой</h1></div><div class="combat-warning">НЕ ОТВОДИ ВЗГЛЯД</div></div>
      <div class="battlefield">
        <div class="combatant hero-combatant">
          <div class="combatant-art hero-art"><span>${ORIGINS[hero.originId].icon}</span></div>
          <div class="combatant-info"><small>ПУТНИК · УР. ${hero.level}</small><b>${escapeHtml(hero.name)}</b><div class="health-label"><span>ЗДОРОВЬЕ</span><b>${hero.hp}/${s.maxHp}</b></div>${bar(hero.hp,s.maxHp,"health")}<div class="health-label stamina-label"><span>ВЫНОСЛИВОСТЬ</span><b>${hero.stamina}/${s.maxStamina}</b></div>${bar(hero.stamina,s.maxStamina,"stamina")}</div>
        </div>
        <div class="versus-mark">VS</div>
        <div class="combatant enemy-combatant">
          <div class="combatant-art enemy-art ${enemyTone}"><span>${enemy.icon}</span></div>
          <div class="combatant-info"><small>${escapeHtml(enemy.kind.toUpperCase())}</small><b>${escapeHtml(enemy.name)}</b><div class="health-label"><span>ЗДОРОВЬЕ</span><b>${enemyHealth}/${enemy.hp}</b></div>${bar(enemyHealth,enemy.hp,"enemy-health")}<div class="enemy-intent">${enemy.intent === "heavy" ? "⚠ Готовит тяжёлую атаку" : "◈ Ищет момент для удара"}</div></div>
        </div>
      </div>
      <div class="combat-intent"><span class="intent-icon">${enemy.intent === "heavy" ? "⚠" : "◈"}</span><div><b>${enemy.intent === "heavy" ? "Противник замахивается" : "Противник выжидает"}</b><small>${enemy.intent === "heavy" ? "Тяжёлая атака нанесёт повышенный урон. Защита может полностью её погасить." : "Можно атаковать или восстановить выносливость."}</small></div></div>
      <div class="combat-actions">
        <button class="action-card" data-action="combat" data-move="fast"><span>⚔</span><b>Быстрый удар</b><small>Надёжная атака · +1 выносливость</small></button>
        <button class="action-card" data-action="combat" data-move="heavy" ${hero.stamina < 3 ? "disabled" : ""}><span>✦</span><b>Тяжёлый удар</b><small>Высокий урон · 3 выносливости</small></button>
        <button class="action-card" data-action="combat" data-move="guard"><span>⬟</span><b>Защита</b><small>Смягчить удар · +2 выносливости</small></button>
        <button class="action-card" data-action="combat" data-move="potion" ${itemCount("red_tonic") < 1 ? "disabled" : ""}><span>⚗</span><b>Кровавый настой <i>×${itemCount("red_tonic")}</i></b><small>Восстановить до 30 здоровья</small></button>
        <button class="action-card secondary-action" data-action="combat" data-move="antidote" ${itemCount("antidote") < 1 ? "disabled" : ""}><span>◈</span><b>Противоядие <i>×${itemCount("antidote")}</i></b><small>Снять отравление</small></button>
        <button class="action-card flee-action" data-action="combat" data-move="escape"><span>↩</span><b>Отступить</b><small>Шанс уйти · часть добычи будет потеряна</small></button>
      </div>
      <div class="battle-log"><div class="panel-heading">ХОД СРАЖЕНИЯ <span>Последние события</span></div>${combat.log.map((line) => `<p>${escapeHtml(line)}</p>`).join("")}</div>
    </section>`;
}

function renderResult() {
  const run = state.run;
  const success = run.outcome === "victory";
  const retreat = run.outcome === "retreat";
  return `
    <section class="view result-view">
      <div class="result-emblem ${success ? "success" : retreat ? "retreat" : "defeat"}">${success ? "✦" : retreat ? "↩" : "☠"}</div>
      <div class="eyebrow">${success ? "ГЛАВА I · ПЕРВЫЙ ШАГ" : retreat ? "ВЫЛАЗКА ПРЕРВАНА" : "ПОРАЖЕНИЕ"}</div>
      <h1>${success ? "Склеп замолчал" : retreat ? "Ты отступил" : "Туман забрал своё"}</h1>
      <p class="result-story">${escapeHtml(run.resultText)}</p>
      <div class="result-summary"><div><small>ОПЫТ ПОЛУЧЕН</small><b>${state.hero.level} ур. · ${state.hero.xp} опыта</b></div><div><small>СЕРЕБРО В СУМКЕ</small><b>◈ ${run.loot.silver}</b></div><div><small>НАЙДЕНО МАТЕРИАЛОВ</small><b>${Object.values(run.loot.materials).reduce((a,b)=>a+b,0)}</b></div><div><small>ПРЕДМЕТЫ</small><b>${run.loot.items.length}</b></div></div>
      <div class="result-carry"><b>Что будет дальше</b><p>${success ? "Вся добыча будет доставлена в Приют. Здоровье и выносливость восстановятся." : retreat ? "Ты сохранишь половину серебра и материалов. Предметы из этой вылазки останутся на тракте." : "Опыт останется с тобой, но вся добыча вылазки будет потеряна."}</p></div>
      <button class="button button-primary button-wide" data-action="return-hub">ВЕРНУТЬСЯ В ПРИЮТ →</button>
    </section>`;
}

function shell() {
  let main = "";
  if (state.screen === "hub") {
    main = activeTab === "gear" ? renderInventory() : activeTab === "journal" ? renderJournal() : renderHub();
  } else if (state.screen === "expedition") main = renderExpedition();
  else if (state.screen === "combat") main = renderCombat();
  else if (state.screen === "result") main = renderResult();
  return `${header()}<div class="game-shell">${leftNav()}<main class="main-stage">${main}</main>${rightPanel()}</div>`;
}

function render() {
  if (!state) app.innerHTML = header() + renderStart();
  else app.innerHTML = shell();
  document.title = state ? `Good Adventure — ${state.hero.name}` : "Good Adventure — Пепельный пролог";
}

app.addEventListener("click", (event) => {
  const button = event.target.closest("[data-action]");
  if (!button || button.disabled) return;
  const action = button.dataset.action;
  if (action === "select-origin") {
    selectedOrigin = button.dataset.origin;
    render();
  } else if (action === "new-game") {
    const name = document.querySelector("#hero-name")?.value || "Странник";
    state = createNewGame(name, selectedOrigin);
    activeTab = "home";
    persist();
    render();
  } else if (action === "tab") {
    if (state.screen !== "hub") return;
    activeTab = button.dataset.tab;
    render();
  } else if (action === "begin-run") {
    startExpedition(state);
    activeTab = "home";
    persist(); render();
  } else if (action === "event-choice") {
    resolveEvent(state, button.dataset.choice);
    persist(); render();
  } else if (action === "open-cache") {
    openCache(state, "open");
    persist(); render();
  } else if (action === "leave-cache") {
    openCache(state, "leave");
    persist(); render();
  } else if (action === "rest") {
    restAtNode(state, true);
    persist(); render();
  } else if (action === "skip-rest") {
    restAtNode(state, false);
    persist(); render();
  } else if (action === "start-combat") {
    startCombat(state);
    persist(); render();
  } else if (action === "combat") {
    playerAction(state, button.dataset.move);
    persist(); render();
  } else if (action === "continue-route") {
    advanceNode(state);
    persist(); render();
  } else if (action === "return-hub") {
    returnToHub(state);
    activeTab = "home";
    persist(); render();
  } else if (action === "equip") {
    const result = equipItem(state, button.dataset.item);
    persist(); render();
    showToast(result.message);
  } else if (action === "reset-save") {
    if (confirm("Удалить сохранение и начать новую игру?")) {
      deleteSave();
      state = null;
      selectedOrigin = "soldier";
      activeTab = "home";
      render();
    }
  }
});

window.addEventListener("beforeunload", persist);
render();
