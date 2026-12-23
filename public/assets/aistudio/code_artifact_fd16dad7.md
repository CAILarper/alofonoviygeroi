# Техническое задание: Глобальное обновление баланса, предметов и механик

Данный документ объединяет технический план со скриншотов и исходные требования из текстового файла.

---

## 1. Типы и атрибуты (`src/game/types.ts`)

1. **Новый герой `engineer` (бывший Tinker):**
   ```ts
   export type HeroClassId = 'paladin' | 'mage' | 'ranger' | 'berserker' | 'assassin' | 'engineer';
   ```
2. **Атрибуты в стиле Dota (английские названия) и система 3 типов урона:**
   ```ts
   export type PrimaryAttribute = 'Strength' | 'Agility' | 'Intelligence';
   export type DamageType = 'pure' | 'physical' | 'magical';
   ```
   В `HeroClassConfig` заменить `attribute: 'Сила' | 'Интеллект' | 'Ловкость'` на `attribute: PrimaryAttribute`, добавить базовые статы, прирост и вижн:
   ```ts
   baseStr: number; strPerLevel: number;
   baseAgi: number; agiPerLevel: number;
   baseInt: number; intPerLevel: number;
   dayVision: number;
   nightVision: number;
   ```
3. **Защита строений от скиллов (`AbilityDef`):**
   ```ts
   targetBuildings?: boolean; // по умолчанию false; true только для исключений
   damageType: DamageType;
   piercesSpellImmunity?: boolean; // сквозь Magic Breaker
   ```
4. **Инвентарь, бинды и плюсики в `HudSnapshot`:**
   * Добавить `keybinds: { abilities: Record<'Q'|'W'|'E'|'R', string>; items: [string, string, string, string, string, string] }` с дефолтом `['Z','X','C','V','B','N']`.
   * Добавить `attributeBonusLevel: number` (макс. 10, +2 ко всем атрибутам за уровень) и `maxLevel: 25`.
   * В `ItemDef` добавить поля:
     ```ts
     active?: {
       cooldown: number;
       manaCost: number;
       targetType: 'none' | 'point' | 'unit' | 'ally' | 'enemy' | 'self';
       range?: number;
       breakOnDamage?: boolean;
       damageBreakCooldown?: number; // 3 сек для Solik's Dagger
     };
     components?: string[]; // id переходных предметов
     charges?: number;
     maxCharges?: number;
     ```

---

## 2. Баланс, строения, крипы, руны (`src/game/constants.ts`)

1. **Тайминги и вижн:**
   * `RUNE_SPAWN_INTERVAL = 120;` (каждые 2 минуты)
   * `CREEP_WAVE_INTERVAL = 30;`
   * `DAY_NIGHT_DURATION = 240;` (смена дня/ночи каждые 4 мин)
   * Дефолтный вижн героев: `dayVision = 18`, `nightVision = 8.5`.
   * У `assassin` (Убийца ночи): `dayVision = 18`, `nightVision = 22` (больше, чем днём).
2. **Более сильные башни под матчи ~20 минут:**
   * `TOWER_MAX_HP_T1 = 2200`, `TOWER_MAX_HP_T2 = 2800`
   * `TOWER_DAMAGE_T1 = 88`, `TOWER_DAMAGE_T2 = 120`
   * `ANCIENT_MAX_HP = 4800`
   * `BARRACKS_MAX_HP_MELEE = 2600`, `BARRACKS_MAX_HP_RANGED = 1900`
3. **Ресурсы героев (как в Warcraft / старой Dota — меньше HP и MP):**
   * Вместо `920 HP / 430 MP` базовые значения пересчитываются от атрибутов:
     * `maxHp = 150 + str * 19`
     * `maxMana = 50 + int * 13`
     * `armor = baseArmor + agi * 0.14`
     * `damage = baseDamage + primaryAttr`
   * `MAX_HERO_LEVEL = 25`
4. **Прокачка скиллов как в Dota 1:**
   * Обычные скиллы (`Q`, `W`, `E`): уровень скилла `L` (1–4) требует уровень героя `>= 2 * L - 1` (т.е. 1/3/5/7). Нельзя вкачать один скилл на максимум подряд.
   * Ульта (`R`): доступна на 6 / 11 / 16 уровнях.
   * Плюсики (`+`): `+2` к Strength, Agility и Intelligence, доступны когда есть свободное очко и скиллы нечего качать (или вместо скилла).

---

## 3. Предметы (`ITEMS` в `src/game/constants.ts`)

### Основная сетка предметов

| ID | Название | Цена | Сборка | Характеристики / Активка |
| :--- | :--- | :--- | :--- | :--- |
| `tango_wisp` | Life Wisp (Огонёк жизни) | 120 | — | `+5 DMG`. Актив: хил `50 HP`. |
| `salve` | Salve | 100 | — | Актив: `+35 HP/sec` на `8 сек` (сбивается любым уроном). |
| `klyarik` | Klyarik | 50 | — | Актив: `+30 MP/sec` на `6 сек` (сбивается любым уроном). |
| `tp_scroll` | Teleportation Scroll | 50 | — | Каст `3 сек` на союзную башню/обджектив (`60s CD`, `60 MP`). |
| `stick` | Stick | 200 | — | За каждый вражеский скилл рядом `+1` заряд (макс `17`). 1 заряд = `+13 HP/MP`. |
| `bottle` | Rune Bottle | 700 | — | 3 заряда (`120 HP / 100 MP` за 3 сек, сбивается, не стакаются). Хранит 1 руну до 2 мин (потом авто-юз), подбор руны обновляет заряды. |
| `boots` | Boots of Speed | 450 | — | `+1.4 MS`. |
| `traveler_boots` | Traveler's Boots | 2450 | `boots` + recipe `2000` | `+2.2 MS`. Актив: ТП как свиток, но `30s CD` и можно на союзных крипов. |
| `solik_dagger` | Solik's Dagger | 2200 | — | Блинкинг в точку (`15s CD`). При уроне от врага уходит в `3s CD` (Engineer сбрасывает и этот кд через Rearm). |
| `force_stick` | Force Stick | 2200 | `staff_of_wit` (1000) + `ring_of_regrowth` (350) + recipe (850) | `+10 INT, +3 HP regen`. Актив: толкает цель вперёд (союзника или врага) (`15s CD`, `100 MP`). |
| `magic_breaker` | Magic Breaker | 4100 | `ogre_axe` (1000) + `mithril_blade` (1600) + recipe (1500) | `+10 STR, +24 DMG`. Актив: иммунитет к магии/эффектам (`85s CD`, `50 MP`). |
| `aether_scythe` | Aether Scythe | 6000 | `mystic_staff` (2700) + `ultimate_orb` (2100) + `void_stone` (850) + recipe (350) | `+35 INT, +10 STR, +10 AGI, +5 MP regen`. Актив: превращает врага в свинью (`-50% MS`, сайленс + мьют, `20s CD`, `150 MP`). |
| `magic_armor` | Magic Armor | 5600 | `platemail` (1400) + `mystic_staff` (2700) + recipe (1500) | `+15 Armor, +30 INT`. Актив: морозная волна, вижн вокруг и `200` маг. урона (можно жать во время Rearm). |
| `phantom_wand` | Phantom Wand | 1600 | — | `+10 AGI, +6 STR, +6 INT`. Актив (`20s CD`): запрещает физ. атаки по владельцу, `+35%` получаемого маг. урона. |
| `ethereal_scepter` | Ethereal Scepter | 4600 | `phantom_wand` (1600) + `eagle_horn` (3000) | `+35 AGI, +10 STR, +10 INT`. Актив (`100 MP`): на союзника эффект Phantom Wand; на врага + `150 + 150%` основного атрибута маг. уроном + замедление `35%`. |

### Переходные компоненты (также в `ITEMS`)

| ID | Цена | Бонусы |
| :--- | :--- | :--- |
| `ring_of_regrowth` | 350 | HP regen (компонент для `force_stick`) |
| `staff_of_wit` | 1000 | `+10 INT` |
| `ogre_axe` | 1000 | `+10 STR` |
| `mithril_blade` | 1600 | `+24 DMG` |
| `void_stone` | 850 | `+3 MP regen` |
| `platemail` | 1400 | `+10 Armor` |
| `mystic_staff` | 2700 | `+25 INT` |
| `ultimate_orb` | 2100 | `+10 All` |
| `eagle_horn` | 3000 | `+25 AGI` |

---

## 4. Герой Engineer (Tinker) и замена блинков (`src/game/constants.ts`)

* У `mage` заменяем `E (blink)` на `Arcane Surge` (импульс по области + восстановление маны / сайленс). У всех остальных героев блинк-скиллы также отсутствуют, блинк остаётся только у `assassin` (Убийца ночи).
* **`engineer` (Tinker):**
  * `attribute: 'Intelligence'`, `isRanged: true`, `attackRange: 13`, `moveSpeed: 4.3`
  * **Q — Laser:** чистый урон (`80 / 160 / 240 / 320`), ослепление цели на 3 сек (100% миссов).
  * **W — Heat-Seeking Missile:** 2 самонаводящиеся ракеты в ближайших вражеских героев (`125 / 200 / 275 / 350` маг. урона).
  * **E — March of the Machines:** волна роботов по площади (`16 / 24 / 32 / 40` маг. урона за робота).
  * **R — Rearm:** ченнелинг `3 / 2 / 1` сек (`100 / 200 / 300 MP`), сбрасывает кд всех скиллов и предметов (включая damage-CD у `Solik's Dagger`).

---

## 5. Логика движка (`src/game/engine.ts`)

1. **Строения и урон:**
   * Ввести единую функцию `applyDamage(target, amount, type: DamageType, source, ability?)`.
   * Если `target.isBuilding && ability && !ability.targetBuildings` — урон игнорируется (не работает скилл).
   * Если `target.magicBreakerTimer > 0 && type === 'magical' && !ability?.piercesSpellImmunity` — урон и дебаффы блокируются.
   * Если `target.etherealTimer > 0`: физ. атаки по цели блокируются, маг. урон умножается на `1.35`.
2. **Лейновые крипы:**
   * Базовая пачка: `3` melee + `1` ranged, каждые `3` минуты добавляется `1` siege (катапульта).
   * Каждые `5` минут: `+1` melee в пачке.
   * Каждые `10` минут: `+1` ranged и `+1` siege (только на минутах выезда катапульты).
   * **Бодиблок:** уменьшить `creep.separationForce` и включить мягкую коллизию крип–герой по направлению движения, чтобы герой уверенно задерживал пачку.
3. **Лесные крипы:**
   * Снизить HP/урон нейтралов на ~35%.
   * Спавн раз в `60` секунд, только если лагерь пуст и в радиусе спавна (`7.5`) нет героев/вардов/крипов.
4. **Озвучка:**
   * Проверить импорт и вызов `voices.ts` в `engine.ts` — при спавне, убийстве, касте и паузе вернуть `playVoiceLine(...)` (с учётом флага `muted`).

---

## 6. Интерфейс (`src/components/GameHud.tsx`)

* Перенести **6 слотов инвентаря** (сетка `3×2`) непосредственно рядом с панелью скиллов (`Q W E R`), с кликабельными иконками и отображением текущих биндов (`Z X C V B N`).
* Добавить кнопку/модалку **настроек клавиш** (переназначение `Q W E R` и слотов `1..6`) с сохранением в `localStorage`.
* На кнопках прокачки скиллов добавить проверку уровня героя (Dota 1) и отдельную кнопку `+` (**Attribute Bonus**).

---

## 7. Дополнительные пожелания из исходного ТЗ (не вошедшие в код-план)

* **Ландшафт:** сделать ландшафт проработаннее (без излишнего зацикливания).
* **Уникальность скиллов:** добавить отличий и оригинальности в способности других героев (можно вдохновляться старой Dota, но с креативом).
* **Язык:** все названия (герои, предметы, скиллы) делать на английском.