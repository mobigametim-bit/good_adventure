import { createBattle, WEAPONS, fireWeapon, usePotion, resetBattle } from "./combat.js";

const app = document.querySelector("#app");
let battle = createBattle();
let selectedWeapon = "primary";

const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[char]));

function meter(value, max, type) {
  const percent = Math.max(0, Math.min(100, (value / Math.max(1, max)) * 100));
  return '<div class="meter ' + type + '"><span style="width:' + percent + '%"></span></div>';
}

function actorCard(actor, side) {
  const healthLabel = actor.health + " / " + actor.maxHealth;
  const shieldLabel = actor.shield + " / " + actor.maxShield;
  const isHero = side === "hero";
  return '<section class="combatant ' + side + '">' +
    '<div class="portrait ' + side + '-portrait"><span>' + (isHero ? "⚔" : "♜") + '</span><i></i></div>' +
    '<div class="actor-details">' +
      '<div class="actor-kicker">' + (isHero ? "ПУТНИК · УРОВЕНЬ " + actor.level : actor.title + " · УРОВЕНЬ " + actor.level) + '</div>' +
      '<h2>' + escapeHtml(actor.name) + '</h2>' +
      '<div class="bar-label"><span>ЗДОРОВЬЕ</span><b>' + healthLabel + '</b></div>' +
      meter(actor.health, actor.maxHealth, "health") +
      '<div class="bar-label shield-label"><span>ЩИТ</span><b>' + shieldLabel + '</b></div>' +
      meter(actor.shield, actor.maxShield, "shield") +
    '</div>' +
  '</section>';
}

function weaponCard(weapon) {
  const selected = selectedWeapon === weapon.id;
  const ammo = weapon.ammo ? battle.ammo[weapon.ammo] : "∞";
  const empty = weapon.ammo && battle.ammo[weapon.ammo] <= 0;
  return '<button class="weapon-card ' + (selected ? "selected" : "") + '" data-weapon="' + weapon.id + '" ' + (empty || battle.status !== "active" ? "disabled" : "") + '>' +
    '<div class="weapon-top"><span class="weapon-icon">' + weapon.icon + '</span><span class="weapon-ammo">' + (weapon.ammo ? "ЗАРЯДЫ " + ammo : "БЕЗ БОЕПРИПАСОВ") + '</span></div>' +
    '<div class="weapon-kind">' + weapon.kind + '</div>' +
    '<b>' + weapon.name + '</b>' +
    '<small>' + weapon.description + '</small>' +
    '<div class="weapon-damage">БАЗОВЫЙ УРОН <strong>' + weapon.damage + '</strong></div>' +
  '</button>';
}

function precisionResult() {
  if (!battle.lastShot) return '<div class="shot-result idle">Поймай золотую зону и нажми «Выстрелить».</div>';
  const last = battle.lastShot;
  return '<div class="shot-result ' + last.precisionKey + '">' +
    '<b>' + last.precision + ' · ×' + last.multiplier.toFixed(2) + '</b>' +
    '<span>' + last.weaponName + ' нанёс ' + last.damage + ' урона</span>' +
  '</div>';
}

function combatOutcome() {
  if (battle.status === "active") return "";
  const won = battle.status === "victory";
  return '<div class="outcome-overlay"><div class="outcome-panel">' +
    '<div class="outcome-mark">' + (won ? "✦" : "☠") + '</div>' +
    '<div class="eyebrow">' + (won ? "ПОБЕДА" : "ПОРАЖЕНИЕ") + '</div>' +
    '<h2>' + (won ? "Страж повержен" : "Ты пал в бою") + '</h2>' +
    '<p>' + (won ? "Щит и броня рыцаря не выдержали точных выстрелов." : "Рыцарь пробил твою защиту. Попробуй другую последовательность оружия.") + '</p>' +
    '<button class="button primary-button" data-action="reset">ПОВТОРИТЬ ПОЕДИНОК ↻</button>' +
  '</div></div>';
}

function render() {
  const enemyIntent = battle.turn % 3 === 0 ? "ГОТОВИТ ТЯЖЁЛЫЙ УДАР" : "ГОТОВИТ ОТВЕТНЫЙ УДАР";
  app.innerHTML =
    '<header class="topbar">' +
      '<a class="brand" href="./" aria-label="Good Adventure"><span class="brand-mark">✦</span><span><b>GOOD ADVENTURE</b><small>ХРОНИКИ ПЕПЕЛЬНЫХ ЗЕМЕЛЬ</small></span></a>' +
      '<div class="topbar-meta"><span class="online-dot"></span> БОЕВОЙ ПОЛИГОН <i>·</i> ПРОТОТИП 0.2</div>' +
    '</header>' +
    '<main class="layout">' +
      '<aside class="left-column">' +
        '<div class="location-card"><div class="eyebrow">ЗАБРОШЕННЫЙ МОНАСТЫРЬ</div><h1>Старые ворота</h1><p>Камень почернел от копоти. За дверью кто-то всё ещё несёт караул.</p><div class="location-footer"><span>⌖ ПЕПЕЛЬНЫЕ ЗЕМЛИ</span><span>УГРОЗА VIII</span></div></div>' +
        '<div class="side-panel hero-summary"><div class="panel-heading">СОСТОЯНИЕ ПУТНИКА <span>✦</span></div><div class="summary-row"><span>Уровень</span><b>8</b></div><div class="summary-row"><span>Категорий оружия</span><b>3</b></div><div class="summary-row"><span>Множитель выстрела</span><b>×0,65–×1,60</b></div><div class="summary-row"><span>Настои</span><b>' + battle.potions + '</b></div></div>' +
        '<div class="side-panel legend-panel"><div class="panel-heading">ПОДСКАЗКА <span>?</span></div><p>Щит принимает урон первым. Когда он разрушен, снаряды начинают отнимать здоровье.</p><p>Точный момент выстрела увеличивает итоговый урон.</p></div>' +
      '</aside>' +
      '<section class="battle-column">' +
        '<div class="battle-heading"><div><div class="eyebrow">СТОЛКНОВЕНИЕ · ОДИН НА ОДИН</div><h1>Поединок у старых ворот</h1></div><div class="turn-badge">ХОД <b>' + battle.turn + '</b></div></div>' +
        '<div class="arena">' +
          '<div class="arena-topline"><span>ПРОТИВНИК ОБНАРУЖЕН</span><span class="enemy-intent">' + (battle.status === "active" ? enemyIntent : (battle.status === "victory" ? "УГРОЗА УСТРАНЕНА" : "БОЙ ОКОНЧЕН")) + '</span></div>' +
          '<div class="duel">' + actorCard(battle.hero, "hero") +
            '<div class="versus"><span>VS</span><i></i></div>' +
            actorCard(battle.enemy, "enemy") +
          '</div>' +
          '<div class="enemy-description">' + escapeHtml(battle.enemy.description) + '</div>' +
        '</div>' +
        '<section class="weapon-section">' +
          '<div class="section-title"><div><div class="eyebrow">АРСЕНАЛ</div><h2>Выбери оружие</h2></div><span>ТРИ КАТЕГОРИИ АТАКИ</span></div>' +
          '<div class="weapon-grid">' + Object.values(WEAPONS).map(weaponCard).join("") + '</div>' +
        '</section>' +
        '<section class="aim-panel">' +
          '<div class="section-title"><div><div class="eyebrow">МИНИ-ИГРА ТОЧНОСТИ</div><h2>Поймай момент выстрела</h2></div><span>НАЖМИ В ЗОЛОТОЙ ЗОНЕ</span></div>' +
          '<div class="aim-labels"><span>СЛАБО</span><span>НОРМАЛЬНО</span><span>ТОЧНО</span><b>ИДЕАЛЬНО</b><span>ТОЧНО</span><span>НОРМАЛЬНО</span><span>СЛАБО</span></div>' +
          '<div class="aim-track" id="aim-track"><div class="aim-zones"><i></i><i></i><i></i><i></i><i></i></div><div class="aim-marker" id="aim-marker"></div></div>' +
          '<div class="aim-footer"><span>МАРКЕР ДВИЖЕТСЯ В ОБЕ СТОРОНЫ</span><button class="button fire-button" data-action="fire" ' + (battle.status !== "active" ? "disabled" : "") + '>ВЫСТРЕЛИТЬ <span>↗</span></button><span>ПРОБЕЛ — ВЫСТРЕЛ</span></div>' +
          precisionResult() +
        '</section>' +
        '<section class="lower-row">' +
          '<div class="side-panel consumable-panel"><div class="panel-heading">РАСХОДНИКИ</div><div class="potion-row"><span class="potion-icon">⚗</span><div><b>Кровавый настой</b><small>Восстанавливает до 30 здоровья · без ответной атаки</small></div><button class="button small-button" data-action="potion" ' + (battle.potions <= 0 || battle.hero.health >= battle.hero.maxHealth || battle.status !== "active" ? "disabled" : "") + '>ВЫПИТЬ ×' + battle.potions + '</button></div></div>' +
          '<div class="side-panel log-panel"><div class="panel-heading">ХРОНИКА БОЯ <span>ПОСЛЕДНИЕ СОБЫТИЯ</span></div><div class="combat-log">' + battle.log.map((line) => '<p>' + escapeHtml(line) + '</p>').join("") + '</div></div>' +
        '</section>' +
      '</section>' +
      '<aside class="right-column"><div class="side-panel ammo-panel"><div class="panel-heading">ЗАПАС БОЕПРИПАСОВ</div><div class="ammo-row"><span class="ammo-gem rune"></span><div><b>Рунические заряды</b><small>Для особого оружия</small></div><strong>' + battle.ammo.rune + '</strong></div><div class="ammo-row"><span class="ammo-gem blast"></span><div><b>Громовые заряды</b><small>Для разрушительного оружия</small></div><strong>' + battle.ammo.blast + '</strong></div></div><div class="side-panel rules-panel"><div class="panel-heading">ПРАВИЛА ПОЕДИНКА</div><ol><li>Выбери один из трёх типов оружия.</li><li>Останови маркер в точной зоне.</li><li>Урон сначала снимает щит цели, затем здоровье.</li><li>После выстрела противник отвечает атакой.</li></ol></div><button class="button reset-button" data-action="reset">СБРОСИТЬ ПОЕДИНОК ↻</button></aside>' +
    '</main>' + combatOutcome();

  document.title = "Good Adventure — боевой полигон";
}

function fire() {
  if (battle.status !== "active") return;
  const track = document.querySelector("#aim-track");
  const marker = document.querySelector("#aim-marker");
  if (!track || !marker) return;
  const trackRect = track.getBoundingClientRect();
  const markerRect = marker.getBoundingClientRect();
  const markerCenter = markerRect.left + markerRect.width / 2;
  const position = Math.max(0, Math.min(1, (markerCenter - trackRect.left) / trackRect.width));
  fireWeapon(battle, selectedWeapon, position);
  render();
}

app.addEventListener("click", (event) => {
  const weapon = event.target.closest("[data-weapon]");
  if (weapon && battle.status === "active" && !weapon.disabled) {
    selectedWeapon = weapon.dataset.weapon;
    render();
    return;
  }
  const action = event.target.closest("[data-action]");
  if (!action || action.disabled) return;
  if (action.dataset.action === "fire") fire();
  if (action.dataset.action === "potion") {
    usePotion(battle);
    render();
  }
  if (action.dataset.action === "reset") {
    battle = resetBattle();
    selectedWeapon = "primary";
    render();
  }
});

window.addEventListener("keydown", (event) => {
  if (event.code === "Space" && !event.repeat && battle.status === "active") {
    const tag = document.activeElement?.tagName;
    if (tag !== "INPUT" && tag !== "TEXTAREA") {
      event.preventDefault();
      fire();
    }
  }
});

render();
