import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, FastForward, Sparkles, Star } from 'lucide-react';
import { HERO_CLASSES } from '../game/constants';
import { GAME_MODES, GameModeId, HeroClassId } from '../game/types';

export type LoadingMode = 'boot' | 'match';

interface LoadingScreenProps {
  mode: LoadingMode;
  selectedClass: HeroClassId;
  gameMode?: GameModeId;
  onComplete: () => void;
}

interface SlideItem {
  id: string;
  image: string;
  title: string;
  subtitle: string;
  tag: string;
  accent: string;
  fallbackGradient: string;
  kenBurnsClass: string;
  objectPosition: string;
  stars: number;
  starLabel: string;
}

const SLIDES: SlideItem[] = [
  {
    id: 'paladin',
    image: '/src/assets/images/wc3_paladin_crusade_1797919641680.jpg',
    title: 'ПАЛАДИН ЗАРИ',
    subtitle: 'Щит отражает стрелы, ульт и претензии команды',
    tag: 'СВЕТ · ЦИТАДЕЛЬ Т3',
    accent: '#e5b85c',
    fallbackGradient:
      'radial-gradient(circle at 72% 38%, #b45309 0%, #3f2408 45%, #090d12 100%)',
    kenBurnsClass: 'gta-ken-burns-a',
    objectPosition: 'center center',
    stars: 4,
    starLabel: 'КРЕСТОВЫЙ ПОХОД',
  },
  {
    id: 'assassin',
    image: '/src/assets/images/wc3_assassin_moonlit_1797919641469.jpg',
    title: 'ТЕНЕВОЙ КЛИНОК',
    subtitle: 'Прыгает в драку первым. Исчезает тоже первым',
    tag: 'ТЬМА · ЛУННАЯ РОЩА',
    accent: '#a78bfa',
    fallbackGradient:
      'radial-gradient(circle at 68% 35%, #5b21b6 0%, #171333 48%, #07090f 100%)',
    kenBurnsClass: 'gta-ken-burns-b',
    objectPosition: 'center center',
    stars: 5,
    starLabel: 'ОХОТА В ТЕНИ',
  },
  {
    id: 'engineer',
    image: '/src/assets/images/wc3_engineer_workshop_1797919640075.jpg',
    title: 'ЧАСОВОЙ ИНЖЕНЕР',
    subtitle: '«Это не лаг, это тактическая перезагрузка реальности»',
    tag: 'МАСТЕРСКАЯ · МИД',
    accent: '#56b9f5',
    fallbackGradient:
      'radial-gradient(circle at 75% 42%, #0369a1 0%, #1e242c 46%, #0b0e11 100%)',
    kenBurnsClass: 'gta-ken-burns-a',
    objectPosition: 'center center',
    stars: 5,
    starLabel: 'ШЕСТЕРНИ ВОЙНЫ',
  },
  {
    id: 'titan',
    image: '/src/assets/images/wc3_titan_archmage_1797919643134.jpg',
    title: 'ТИТАН VS АРХИМАГ',
    subtitle: 'Вечные переговоры о том, чей сегодня мид',
    tag: 'РЕКА · ПЕРЕПРАВА',
    accent: '#f09446',
    fallbackGradient:
      'radial-gradient(circle at 50% 45%, #c2410c 0%, #1c2430 52%, #090c10 100%)',
    kenBurnsClass: 'gta-ken-burns-b',
    objectPosition: 'center center',
    stars: 5,
    starLabel: 'ПОЕДИНОК СТИХИЙ',
  },
  {
    id: 'viper_naga',
    image: '/src/assets/images/wc3_naga_venom_1797919642720.jpg',
    title: 'НАГА И ГАДЮКА',
    subtitle: 'Токсичный выпад против волны и стальных клинков',
    tag: 'ЗАЛИВ · ТУМАН',
    accent: '#34d399',
    fallbackGradient:
      'radial-gradient(circle at 50% 45%, #047857 0%, #0d1822 54%, #090c10 100%)',
    kenBurnsClass: 'gta-ken-burns-a',
    objectPosition: 'center center',
    stars: 5,
    starLabel: 'ЯД И ПРИЛИВ',
  },
  {
    id: 'berserker_chaos',
    image: '/src/assets/images/wc3_berserk_chaos_1797919642578.jpg',
    title: 'БЕРСЕРК VS ХАОС',
    subtitle: 'Стальной топор против целого отряда всадников',
    tag: 'СТУПЕНИ · БАСТИОН',
    accent: '#e85d4a',
    fallbackGradient:
      'radial-gradient(circle at 50% 45%, #b91c1c 0%, #1f1722 54%, #090c10 100%)',
    kenBurnsClass: 'gta-ken-burns-b',
    objectPosition: 'center center',
    stars: 5,
    starLabel: 'СЕЧА НА БАСТИОНЕ',
  },
];

const HERO_SLIDE_MAP: Record<HeroClassId, number> = {
  paladin: 0,
  berserker: 5,
  titan: 3,
  chaos_knight: 5,
  tiny: 3,
  assassin: 1,
  ranger: 1,
  viper: 4,
  naga_siren: 4,
  broodmother: 1,
  mage: 3,
  engineer: 2,
  chronomancer: 3,
  furion: 0,
  storm_spirit: 3,
  ember_spirit: 5,
  shadow_fiend: 1,
  ogre_magi: 5,
  arc_warden: 3,
  necrophos: 4,
  shadow_demon: 4,
  spectre: 2,
  earth_spirit: 3,
};

const HERO_PERSONAL_JOKES: Record<HeroClassId, string> = {
  paladin:
    'Паладин принёс щит, меч и лекцию о морали. Вражеский керри уже жалеет, что открыл чат.',
  berserker:
    'Берсерк не смотрит на полоску HP. Полоска HP сама боится смотреть на Берсерка.',
  titan:
    'Когда Титан топает на линии, на миникарте временно отключается гравитация.',
  chaos_knight:
    'Всадник Хаоса приехал на линию на коне, а через секунду приехали ещё четыре таких же. Вражеский саппорт уже вышел из чата.',
  tiny:
    'Tiny обещает, что бросать врагов в башню — это просто дружеский способ помочь им дойти быстрее.',
  assassin:
    'План Теневого Клинка: 1) Уйти в тень. 2) Вырезать мага. 3) Убежать с 12 HP и написать «иззи».',
  ranger:
    'Лучница утверждает, что промахнулась специально — чтобы припугнуть сосну за башней.',
  viper:
    'После встречи с Гадюкой враги проверяют не инвентарь, а медицинскую страховку.',
  naga_siren:
    'Нага Сирена и её четыре клона спорят, кто из них настоящий — а потом хором топят весь лес волной.',
  broodmother:
    'Бруда просто хотела спокойно пожить в лесу и завести 400 паучков. Но вражеский мидер зачем-то принёс сентри.',
  mage:
    'Архимаг потратил 400 маны, чтобы красиво добить одного крипа-мага. Это называется искусство.',
  engineer:
    'Инженер клянётся, что его шестерёнки в рюкзаке — лицензионные, просто дымят для атмосферы.',
  furion:
    'Фурион уже телепортировался в ваш лес, закрыл в кольце деревьев и отправил пять энтов ломать Т3.',
  storm_spirit:
    'Шторм Спирит залетел на полкарты через весь экран, сказал «Кто здесь главный?» и потратил 95% маны.',
  ember_spirit:
    'Эмбер Спирит считает, что четыре слова — это слишком много, поэтому отвечает только огнём и клинками.',
  shadow_fiend:
    'Shadow Fiend даёт три койла по таймингу и спрашивает у мидера, зачем он вообще пришёл со своими душами.',
  chronomancer:
    'Хрономант уже видел конец этого матча. Но спойлерить не будет — ему смешнее смотреть.',
  ogre_magi:
    'Огр Маг уверяет, что прожать Fireblast четыре раза подряд — это чистый скилл, а не удача.',
  arc_warden:
    'Арк Варден никогда не бывает одинок — у него всегда есть второй он, чтобы делить фарм и славу.',
  necrophos:
    'Некрофос обещает: рядом с ним у тебя само пройдёт желание выходить с базы на 10% здоровья.',
  shadow_demon:
    'Shadow Demon спрятал вражеского керри в астрал на две секунды — и вернул уже троих. Команда довольна.',
  spectre:
    'Спектра просто нажала Haunt — и внезапно вся вражеская команда одновременно узнала, что они были «не в позиции».',
  earth_spirit:
    'Earth Spirit поставил шесть камней, вкатился через полкарты, дал стан, сало и ульт. Осталось только понять, кто нажал паузу.',
};

const ARENA_JOKES: string[] = [
  'Совет #404: Если проигрываешь мид — срочно обвини лесника. Проверено поколениями.',
  'Факт: Твой синий вард видит невидимок, ловушки и будущее. Но союзники всё равно туда не смотрят.',
  'Рошан спит в реке не от усталости, а потому что вы опять пришли втроём на 2-м уровне.',
  'Если крипы забрали фраг — поздравляем, теперь они официальный керри вашей команды.',
  'Базы Света и Тьмы теперь идеально симметричны. Оправданий «у них горка выше» больше нет.',
  'На лестницах перед вышками Т3 поскользнуться нельзя. Зато можно красиво поймать стан.',
  'Секретная тактика: нажать все кнопки сразу и сделать вид, что именно так и задумывалось.',
  'Торговец в лавке не даёт в долг. Даже если у тебя «почти собрался артефакт, брат».',
  'Ничто так не сближает команду, как совместное молчание после пропущенного ульта в пустоту.',
  'Помни: вражеская башня всегда стреляет больнее, чем твоя. Это научный факт без доказательств.',
  'Если пинг скакнул в замесе — смело называй это «кинематографичной паузой».',
  'Самый страшный босс в игре — союзник со словами «я сейчас быстро один пушну».',
  'Хочешь выиграть? Сперва добей крипа. Хочешь славы? Промахнись по нему с разбега.',
  'Лесная тропинка выглядит мирной ровно до того момента, пока оттуда не вылетит топор.',
  'Внимание: чтение этих советов повышает мораль на 14%, но не заменяет покупку вардов.',
  'Мало кто знает, но статуя Древнего тоже нервно дёргается, когда вы все ушли фармить.',
];

const BOOT_STAGES: { at: number; label: string }[] = [
  { at: 0, label: 'Раскладываем гравий на симметричных базах...' },
  { at: 14, label: 'Выравниваем ступени перед вышками Т3...' },
  { at: 28, label: 'Договариваемся с крипами, чтобы шли ровно...' },
  { at: 44, label: 'Прячем синие варды от жадных саппортов...' },
  { at: 60, label: 'Будим Рошана (он ворчит и не хочет)...' },
  { at: 76, label: 'Смазываем шестерёнки Часового Инженера...' },
  { at: 90, label: 'Отключаем оправдания про пинг и погоду...' },
  { at: 100, label: 'Готово! Можно красиво отдавать первую кровь.' },
];

const MATCH_STAGES: { at: number; label: string }[] = [
  { at: 0, label: 'Полируем доспехи и чистим сапоги...' },
  { at: 26, label: 'Сверяемся со схемой линий...' },
  { at: 54, label: 'Предупреждаем крипов, что ты уже идёшь...' },
  { at: 82, label: 'Зажигаем факелы на бастионах...' },
  { at: 100, label: 'Арена открыта — в бой!' },
];

export const LoadingScreen: React.FC<LoadingScreenProps> = ({
  mode,
  selectedClass,
  gameMode = 'classic',
  onComplete,
}) => {
  const activeMode = GAME_MODES.find((m) => m.id === gameMode) ?? GAME_MODES[0];
  const initialSlide = mode === 'match' ? (HERO_SLIDE_MAP[selectedClass] ?? 0) : 0;
  const [slideIdx, setSlideIdx] = useState(initialSlide);
  const [jokeIdx, setJokeIdx] = useState(0);
  const [progress, setProgress] = useState(0);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [exiting, setExiting] = useState(false);

  const completedRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const durationMs = mode === 'boot' ? 7200 : 3900;

  const jokes = useMemo(() => {
    const heroName = HERO_CLASSES[selectedClass].name;
    const personal = `Личное дело (${heroName}): ${HERO_PERSONAL_JOKES[selectedClass]}`;
    if (mode === 'match') {
      return [personal, ...ARENA_JOKES];
    }
    // Slight deterministic rotation on boot while keeping funniest first
    return ARENA_JOKES;
  }, [mode, selectedClass]);

  const finish = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    setProgress(100);
    setExiting(true);
    window.setTimeout(() => {
      onCompleteRef.current();
    }, 320);
  }, []);

  // Preload all Warcraft 3 artwork slides once on mount so crossfades are instant
  useEffect(() => {
    SLIDES.forEach((s) => {
      const img = new Image();
      img.referrerPolicy = 'no-referrer';
      img.src = s.image;
    });
  }, []);

  // Smooth non-linear loading progress bar (feels like an authentic game loader)
  useEffect(() => {
    completedRef.current = false;
    setExiting(false);
    setProgress(0);
    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      if (completedRef.current) return;
      const t = Math.min(1, (now - startTime) / durationMs);
      // Slight stepped easing with subtle realistic pauses
      const wobble = Math.sin(t * Math.PI * 5) * 0.018 * (1 - t);
      const eased = Math.min(1, Math.max(0, 1 - Math.pow(1 - t, 1.55) + wobble));
      setProgress(Math.round(eased * 100));

      if (t >= 1) {
        window.setTimeout(finish, 260);
        return;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [durationMs, finish]);

  // Auto-advance slides every 3.2s
  useEffect(() => {
    const id = window.setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % SLIDES.length);
    }, 3200);
    return () => window.clearInterval(id);
  }, []);

  // Auto-rotate jokes every 3.4s
  useEffect(() => {
    const id = window.setInterval(() => {
      setJokeIdx((prev) => (prev + 1) % jokes.length);
    }, 3400);
    return () => window.clearInterval(id);
  }, [jokes.length]);

  // Keyboard shortcuts: Enter / Space / Escape to skip instantly; Arrow keys browse slides
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        finish();
      } else if (e.key === 'ArrowRight') {
        e.stopPropagation();
        setSlideIdx((prev) => (prev + 1) % SLIDES.length);
      } else if (e.key === 'ArrowLeft') {
        e.stopPropagation();
        setSlideIdx((prev) => (prev - 1 + SLIDES.length) % SLIDES.length);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [finish]);

  const activeSlide = SLIDES[slideIdx];
  const stages = mode === 'boot' ? BOOT_STAGES : MATCH_STAGES;
  const stageLabel = useMemo(() => {
    let current = stages[0].label;
    for (const s of stages) {
      if (progress >= s.at) current = s.label;
    }
    return current;
  }, [progress, stages]);

  const nextSlide = useCallback((e?: React.MouseEvent) => {
    e?.stopPropagation();
    setSlideIdx((prev) => (prev + 1) % SLIDES.length);
  }, []);

  const prevSlide = useCallback((e?: React.MouseEvent) => {
    e?.stopPropagation();
    setSlideIdx((prev) => (prev - 1 + SLIDES.length) % SLIDES.length);
  }, []);

  const nextJoke = useCallback(() => {
    setJokeIdx((prev) => (prev + 1) % jokes.length);
  }, [jokes.length]);

  return (
    <div
      className={`fixed inset-0 z-40 overflow-hidden bg-[#080b10] transition-opacity duration-300 ${
        exiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      role="dialog"
      aria-label="Экран загрузки Древние 3D"
    >
      {/* Full-bleed crossfading comic-poster slides with Ken Burns motion */}
      {SLIDES.map((slide, idx) => {
        const isActive = idx === slideIdx;
        const imgFailed = failedImages[slide.id];
        return (
          <div
            key={slide.id}
            aria-hidden={!isActive}
            className="absolute inset-0 transition-opacity duration-700 ease-out"
            style={{
              opacity: isActive ? 1 : 0,
              background: slide.fallbackGradient,
            }}
          >
            {!imgFailed && (
              <img
                src={slide.image}
                alt={slide.title}
                referrerPolicy="no-referrer"
                onError={() =>
                  setFailedImages((prev) => ({
                    ...prev,
                    [slide.id]: true,
                  }))
                }
                className={`w-full h-full object-cover will-change-transform ${
                  isActive ? slide.kenBurnsClass : ''
                }`}
                style={{ objectPosition: slide.objectPosition }}
              />
            )}
          </div>
        );
      })}

      {/* Comic graphic scrims for high-contrast WCAG AA text legibility (zero backdrop-filter) */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(180deg, rgba(8,11,16,0.72) 0%, rgba(8,11,16,0.12) 26%, rgba(8,11,16,0.18) 54%, rgba(8,11,16,0.94) 100%)',
        }}
      />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(90deg, rgba(8,11,16,0.82) 0%, rgba(8,11,16,0.28) 42%, rgba(8,11,16,0.08) 72%, rgba(8,11,16,0.58) 100%)',
        }}
      />

      {/* Classic Warcraft 3 forged-bronze double border frame */}
      <div className="absolute inset-2.5 sm:inset-4 border border-amber-400/35 pointer-events-none shadow-[inset_0_0_0_1px_rgba(0,0,0,0.75)]" />
      <div className="absolute inset-3.5 sm:inset-5 border border-amber-200/12 pointer-events-none" />

      {/* Main Content Layout */}
      <div className="relative z-10 h-full w-full flex flex-col justify-between p-5 sm:p-8 lg:p-10">
        {/* Top Row: Stylized Brand Emblem + Heat Stars & Skip Action */}
        <div className="flex items-start justify-between gap-4">
          {/* Iconic Title Lockup */}
          <div className="min-w-0">
            <div className="flex items-center gap-2.5">
              <span
                className="block w-1.5 h-10 sm:h-12 shrink-0 rounded-[1px] shadow-[0_0_10px_rgba(229,184,92,0.45)]"
                style={{ backgroundColor: activeSlide.accent }}
              />
              <div>
                <h1 className="font-display text-3xl sm:text-5xl tracking-[0.05em] text-amber-50 wc3-title leading-none">
                  ДРЕВНИЕ <span style={{ color: activeSlide.accent }}>3D</span>
                </h1>
                <div className="mt-1.5 text-[11px] sm:text-xs font-semibold tracking-[0.22em] text-amber-100/90 uppercase dota-text-shadow">
                  {mode === 'match'
                    ? `${activeMode.name} · ${HERO_CLASSES[selectedClass].name}`
                    : 'АРЕНА СВЕТА И ТЬМЫ · 5×5'}
                </div>
              </div>
            </div>
          </div>

          {/* Right: 5-Star Arena Chaos Meter + Skip Button */}
          <div className="flex flex-col items-end gap-3 shrink-0">
            <button
              type="button"
              onClick={finish}
              className="group flex items-center gap-2 px-4 py-2 wc3-btn font-display text-xs sm:text-sm tracking-[0.12em] uppercase transition-all cursor-pointer"
            >
              <span>{progress >= 99 ? 'В БОЙ!' : 'ПРОПУСТИТЬ'}</span>
              <FastForward className="w-4 h-4 shrink-0" />
            </button>

            <div className="hidden sm:flex flex-col items-end gap-1">
              <div className="flex items-center gap-1" aria-label={`Уровень жары ${activeSlide.stars} из 5`}>
                {[0, 1, 2, 3, 4].map((i) => {
                  const filled = i < activeSlide.stars;
                  return (
                    <Star
                      key={i}
                      className="w-5 h-5"
                      fill={filled ? '#f5b942' : 'rgba(15,20,28,0.65)'}
                      stroke={filled ? '#1a1204' : 'rgba(245,185,66,0.45)'}
                      strokeWidth={1.8}
                    />
                  );
                })}
              </div>
              <span className="text-[10px] font-mono-tabular tracking-[0.18em] text-amber-200/90 dota-text-shadow uppercase">
                {activeSlide.starLabel}
              </span>
            </div>
          </div>
        </div>

        {/* Bottom Row: Comic Hero Slide Title + Rotating Joke Card (Left) & Loading Bar + Controls (Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_390px] gap-6 lg:gap-10 items-end">
          {/* Bottom-Left: Slide Caption + Witty Rotating Joke */}
          <div className="flex flex-col gap-3.5 max-w-2xl">
            <div className="flex flex-col gap-1">
              <div
                className="text-[11px] font-mono-tabular font-bold tracking-[0.2em] uppercase dota-text-shadow"
                style={{ color: activeSlide.accent }}
              >
                {activeSlide.tag}
              </div>
              <h2 className="font-display text-2xl sm:text-4xl tracking-[0.05em] text-amber-50 wc3-title leading-tight">
                {activeSlide.title}
              </h2>
              <p className="text-sm sm:text-base text-stone-200 font-medium dota-text-shadow">
                {activeSlide.subtitle}
              </p>
            </div>

            {/* Interactive Joke / Arena Gag Card */}
            <button
              type="button"
              onClick={nextJoke}
              title="Нажми, чтобы сменить прикол"
              className="group text-left wc3-frame border-l-[3px] px-4 py-3.5 transition-transform active:translate-y-0.5 cursor-pointer max-w-xl"
              style={{ borderLeftColor: activeSlide.accent }}
            >
              <div className="flex items-center justify-between gap-3 mb-1.5">
                <span
                  className="inline-flex items-center gap-1.5 text-[10px] font-mono-tabular font-bold tracking-[0.18em] uppercase"
                  style={{ color: activeSlide.accent }}
                >
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  ПРИКОЛ АРЕНЫ · {jokeIdx + 1}/{jokes.length}
                </span>
                <span className="text-[10px] text-stone-400 group-hover:text-amber-200 transition-colors tracking-wider uppercase">
                  Ещё →
                </span>
              </div>
              <p
                key={jokeIdx}
                className="text-sm sm:text-[15px] leading-snug text-stone-100 font-medium gta-joke-fade"
              >
                {jokes[jokeIdx]}
              </p>
            </button>
          </div>

          {/* Bottom-Right: Slide Switcher + Staged Progress Bar */}
          <div className="flex flex-col gap-3.5 w-full">
            {/* Slide Switcher Row */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-1.5">
                {SLIDES.map((slide, idx) => {
                  const active = idx === slideIdx;
                  return (
                    <button
                      key={slide.id}
                      type="button"
                      onClick={() => setSlideIdx(idx)}
                      aria-label={`Показать арт: ${slide.title}`}
                      className="h-2 transition-all cursor-pointer border border-black/80"
                      style={{
                        width: active ? '36px' : '16px',
                        backgroundColor: active ? activeSlide.accent : 'rgba(255,255,255,0.28)',
                      }}
                    />
                  );
                })}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={prevSlide}
                  aria-label="Предыдущий арт"
                  className="w-8 h-8 flex items-center justify-center bg-[#0e131b]/95 hover:bg-stone-800 border border-stone-500/70 text-stone-100 transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={nextSlide}
                  aria-label="Следующий арт"
                  className="w-8 h-8 flex items-center justify-center bg-[#0e131b]/95 hover:bg-stone-800 border border-stone-500/70 text-stone-100 transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Iconic Bottom Progress Bar Box */}
            <div className="wc3-frame p-3.5">
              <div className="flex items-baseline justify-between gap-3 mb-2">
                <span className="text-xs sm:text-[13px] text-amber-50/95 font-medium truncate">
                  {stageLabel}
                </span>
                <span
                  className="font-mono-tabular text-sm sm:text-base font-bold tabular-nums shrink-0"
                  style={{ color: activeSlide.accent }}
                >
                  {progress}%
                </span>
              </div>

              <div className="h-3 w-full bg-[#07090c] border border-amber-500/45 shadow-[inset_0_2px_6px_rgba(0,0,0,0.9)] overflow-hidden p-[1px]">
                <div
                  className="h-full transition-[width] duration-150 ease-linear shadow-[inset_0_1px_0_rgba(255,248,210,0.55)]"
                  style={{
                    width: `${progress}%`,
                    background: `linear-gradient(90deg, ${activeSlide.accent} 0%, #fde68a 100%)`,
                  }}
                />
              </div>

              <div className="mt-2 flex items-center justify-between text-[10px] font-mono-tabular tracking-[0.14em] text-stone-400 uppercase">
                <span>ENTER / ПРОБЕЛ — В БОЙ</span>
                <span>← → — АРТЫ</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
