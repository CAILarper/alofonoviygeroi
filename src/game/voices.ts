import { HeroClassId, Team, VoicePhrasesMode, VoiceSubtitle } from './types';
import { HERO_CLASSES } from './constants';

export type HeroVoiceEvent =
  | 'select'
  | 'start'
  | 'move'
  | 'attack'
  | 'ability'
  | 'ult'
  | 'kill'
  | 'death'
  | 'levelUp'
  | 'buy';

type VoiceProfileId = HeroClassId | 'announcer';

const VOICE_VOLUMES: Record<VoiceProfileId, number> = {
  paladin: 0.92,
  berserker: 0.96,
  chaos_knight: 0.98,
  tiny: 0.96,
  assassin: 0.88,
  ranger: 0.9,
  naga_siren: 0.92,
  broodmother: 0.92,
  mage: 0.9,
  engineer: 0.94,
  titan: 0.96,
  viper: 0.9,
  chronomancer: 0.9,
  furion: 0.94,
  storm_spirit: 0.95,
  ember_spirit: 0.94,
  shadow_fiend: 0.96,
  ogre_magi: 0.96,
  arc_warden: 0.92,
  necrophos: 0.94,
  shadow_demon: 0.94,
  spectre: 0.92,
  earth_spirit: 0.95,
  announcer: 1.0,
};

const HERO_LINES: Record<HeroClassId, Record<HeroVoiceEvent, string[]>> = {
  paladin: {
    select: ['Свет укажет путь к победе!', 'Мой щит защитит невинных.', 'Клянусь честью, Тьма падёт.'],
    start: ['За Свет! В атаку!', 'Пусть враги трепещут перед силой веры.'],
    move: ['Иду на помощь.', 'Свет ведёт меня.', 'Шаг за шагом к победе.', 'Вперёд, к славе!'],
    attack: ['Правосудие свершится!', 'Получай удар света!', 'Я не отступлю!', 'Защищу союзников!'],
    ability: ['Сила Света!', 'Да падёт благословение!'],
    ult: ['Гнев Небес!', 'Очищение пламенем Света!'],
    kill: ['Тьма рассеялась.', 'Покойся с миром, враг.', 'Правосудие восторжествовало!'],
    death: ['Свет… не погаснет…', 'Я вернусь… сильнее…'],
    levelUp: ['Моя вера крепнет!', 'Свет даёт мне новую силу!'],
    buy: ['Достойная реликвия.', 'Пригодится в бою за Свет.'],
  },
  berserker: {
    select: ['Кровь и сталь! Вот моя стихия!', 'Кто первый попадётся под топор?', 'Р-р-ра! Я готов крушить!'],
    start: ['Пора пролить первую кровь!', 'Ломать! Крушить! Побеждать!'],
    move: ['Скорее в драку!', 'Я чую страх врагов!', 'Топор жаждет боя!', 'Не стоим на месте!'],
    attack: ['Разорву на куски!', 'Лови удар!', 'На колени!', 'Крушу всё подряд!'],
    ability: ['Вихрь стали!', 'Ярость кипит в жилах!'],
    ult: ['Земля содрогнётся!', 'Кровавая жатва началась!'],
    kill: ['Слабак!', 'Ха! Следующий!', 'Размазал по камню!'],
    death: ['Угх… хороший был бой…', 'Я ещё… отомщу…'],
    levelUp: ['Я становлюсь чудовищем!', 'Больше ярости! Больше силы!'],
    buy: ['Острая штука!', 'Теперь врагам точно конец.'],
  },
  assassin: {
    select: ['Тень уже за твоей спиной.', 'Тишина — лучшее оружие.', 'Выбери цель. Я закончу быстро.'],
    start: ['Ночь на моей стороне.', 'Никто не успеет моргнуть.'],
    move: ['Тихо, как ветер.', 'Растворяюсь в тенях.', 'Путь открыт.', 'Без лишнего шума.'],
    attack: ['Прямо в сердце!', 'Клинок найдёт цель.', 'Слишком медленно.', 'Одного удара хватит.'],
    ability: ['Шаг сквозь тень.', 'Ты не убежишь.'],
    ult: ['Танец клинков!', 'Никто не выйдет живым!'],
    kill: ['Бесшумно и чисто.', 'Ты даже не понял, что случилось.', 'Контракт выполнен.'],
    death: ['Тень… предала меня…', 'В следующий раз… не заметишь…'],
    levelUp: ['Клинки стали острее.', 'Мастерство растёт.'],
    buy: ['Прекрасное лезвие.', 'С этим охота станет быстрее.'],
  },
  ranger: {
    select: ['Ни одна стрела не пролетит мимо.', 'Лес и ветер — мои союзники.', 'Я вижу каждую слабость врага.'],
    start: ['Натянуть тетиву! В путь!', 'Охота начинается.'],
    move: ['Быстрее ветра.', 'Слежу за горизонтом.', 'На позицию.', 'Тихой поступью.'],
    attack: ['В яблочко!', 'Держи стрелу!', 'Дистанция на моей стороне!', 'Не подпущу близко!'],
    ability: ['Град стрел!', 'Попал в капкан!'],
    ult: ['Шторм клинков и ветра!', 'Небо потемнеет от стрел!'],
    kill: ['Меткий выстрел.', 'Добыча взята.', 'Одной целью меньше.'],
    death: ['Не хватило… шага…', 'Ветер… утих…'],
    levelUp: ['Мой глаз ещё зорче!', 'Скорость и точность растут.'],
    buy: ['Отличное снаряжение.', 'Лук и сталь — идеальный союз.'],
  },
  mage: {
    select: ['Стихии повинуются моей воле.', 'Знание — абсолютная мощь.', 'Буря уже собирается.'],
    start: ['Пусть магия решит исход!', 'Чувствую дрожь эфира.'],
    move: ['Мысль быстрее шага.', 'Поток маны силён.', 'Меняю позицию.', 'Уравновешенный шаг.'],
    attack: ['Ощути холод магии!', 'Искру молнии тебе!', 'Жалкая защита.', 'Стихия карает!'],
    ability: ['Замри на месте!', 'Гром и молния!'],
    ult: ['Метеоритный дождь!', 'Сгинь в буре стихий!'],
    kill: ['Блестящий расчёт.', 'Магия безупречна.', 'Превзойдён разумом.'],
    death: ['Мана… истощилась…', 'Невозможная… ошибка…'],
    levelUp: ['Тайны открываются мне!', 'Поток энергии удвоен!'],
    buy: ['Какая тонкая работа.', 'Артефакт усилит заклинания.'],
  },
  engineer: {
    select: ['Шестерёнки на месте! Пора считать траектории.', 'Лазер заряжен, ракеты наготове!', 'Гений механики выходит на арену!'],
    start: ['Включаем протокол победы!', 'Время испытать новые механизмы!'],
    move: ['Расчёт маршрута завершён.', 'Оптимальная траектория.', 'Вперёд, механика не ждёт.', 'Сверяюсь с приборами.'],
    attack: ['Получай лазерный импульс!', 'Калибровка на цель!', 'Прямое попадание!', 'Посмотрим, как ты увернёшься!'],
    ability: ['Пуск ракет!', 'Марш машин активирован!'],
    ult: ['Перезарядка систем!', 'Полный сброс контуров!'],
    kill: ['Точность сто процентов!', 'Механизм сработал идеально.', 'Неудачный расчёт, противник.'],
    death: ['Критический… перегрев…', 'Системы… перезагружаются…'],
    levelUp: ['Новый чертёж открыт!', 'Мощность реактора выросла!'],
    buy: ['Отличная деталь для сборки!', 'Теперь КПД ещё выше.'],
  },
  titan: {
    select: ['Гора пробуждается.', 'Камень не знает страха.', 'Земля содрогнётся под моей поступью.'],
    start: ['Сокрушим всё на пути!', 'Моя броня — сама скала.'],
    move: ['Тяжёлый шаг.', 'Неумолимо вперёд.', 'Путь откроется.', 'Камень движется.'],
    attack: ['Ощути вес горы!', 'Дробись!', 'В пыль!', 'Удар колосса!'],
    ability: ['Разлом земли!', 'Каменный бастион!'],
    ult: ['Катаклизм!', 'Пусть недра поглотят их!'],
    kill: ['Раздавлен.', 'Слишком хрупкий.', 'Покойся под щебнем.'],
    death: ['Скала… трескается…', 'Я ещё… поднимусь…'],
    levelUp: ['Я стал ещё тяжелее и прочнее.', 'Сила недр прибывает!'],
    buy: ['Достойный артефакт для титана.', 'Прочная вещь.'],
  },
  viper: {
    select: ['Яд уже в моих клыках.', 'Один плевок — и враг замедлится навеки.', 'Почувствуй жжение токсина.'],
    start: ['Охота за добычей началась!', 'Пусть они задохнутся в яде.'],
    move: ['Скольжу к цели.', 'Тихо и смертельно.', 'Чувствую их пульс.', 'Вперёд.'],
    attack: ['Глотай яд!', 'Жги сильнее!', 'Не уйдёшь далеко!', 'Ядовитый укол!'],
    ability: ['Облако кислоты!', 'Впрыск адреналина!'],
    ult: ['Токсичная сверхновая!', 'Смертельная доза!'],
    kill: ['Яд сделал своё дело.', 'Быстрая агония.', 'Ещё одна жертва.'],
    death: ['Противоядие… слишком сильно…', 'Моя очередь…'],
    levelUp: ['Токсин стал вдвое едче!', 'Смертоносность растёт.'],
    buy: ['Отличное усиление.', 'Теперь укус станет смертельнее.'],
  },
  chronomancer: {
    select: ['Время подчиняется только мне.', 'Я вижу исход этой битвы.', 'Секунды — моё оружие.'],
    start: ['Отсчёт до их поражения пошёл!', 'Реальность прогнётся.'],
    move: ['Между мгновениями.', 'Сквозь разлом.', 'Время не ждёт.', 'Точно в срок.'],
    attack: ['Искажение!', 'Лови осколок времени!', 'Твой миг истёк!', 'Стираю тебя!'],
    ability: ['Застынь в эфире!', 'Ускоряю поток!'],
    ult: ['Коллапс стазиса!', 'Время остановилось!'],
    kill: ['Предсказуемо.', 'Твоё время вышло.', 'Слишком медленно.'],
    death: ['Петля… разорвана…', 'Я перемотаю… этот миг…'],
    levelUp: ['Временной континуум крепнет.', 'Я вижу дальше.'],
    buy: ['Реликвия сквозь века.', 'Разумное вложение.'],
  },
  chaos_knight: {
    select: ['Хаос несётся вскачь!', 'Где мой конь? Пора нести смятение!', 'Реальность дрожит под копытами!'],
    start: ['Всадники Хаоса идут в атаку!', 'Свет и порядок падут!'],
    move: ['Вперёд, мой верный скакун!', 'Копыта гремят.', 'Хаос ускоряется.', 'Мы мчимся на войну.'],
    attack: ['Разрублю реальность!', 'Удар хаоса!', 'Под копыта!', 'Преклонись перед хаосом!'],
    ability: ['Снаряд хаоса!', 'Разлом реальности!'],
    ult: ['Фантазм! Восстаньте, мои тени!', 'Теперь нас целая кавалерия!'],
    kill: ['Сметён в прах.', 'Не выдержал натиска.', 'Хаос поглотил тебя.'],
    death: ['Конь… мой конь…', 'Я вернусь… из разлома…'],
    levelUp: ['Сила хаоса множится!', 'Мой натиск неостановим!'],
    buy: ['Достойный дар для хаоса.', 'Кони и клинки готовы.'],
  },
  tiny: {
    select: ['Есть работа для камня?', 'Я маленький… но я скоро вырасту!', 'Тини готов крушить!'],
    start: ['Пора погулять и покидать камни!', 'Камень катится в бой!'],
    move: ['Тяжёлая поступь.', 'Топаю вперёд.', 'Скоро буду большим.', 'Камень идёт.'],
    attack: ['Лови валун!', 'Держи булыжником!', 'Бух!', 'Раздавлю!'],
    ability: ['Камнепад!', 'Полетел!'],
    ult: ['Я становлюсь БОЛЬШЕ!', 'Тряситесь, букашки!'],
    kill: ['Ой, сломался.', 'Камень победил.', 'Расплющен.'],
    death: ['Я рассыпался… на гальку…', 'Соберусь… обратно…'],
    levelUp: ['Ого, я вырос!', 'Ещё тяжелее и крепче!'],
    buy: ['Блестящий камушек.', 'В руке лежит отлично!'],
  },
  naga_siren: {
    select: ['Волна уже близко.', 'Мои образы окружат врага.', 'Слушай песнь глубин.'],
    start: ['Прилив начинается!', 'За честь морской стражи!'],
    move: ['Скольжу по воде.', 'Быстрее прибоя.', 'Вперёд, сёстры.', 'Течение ведёт нас.'],
    attack: ['Острый клинок прилива!', 'Поймана в сеть!', 'Отрежу путь!', 'Сталь и вода!'],
    ability: ['Зеркальные образы!', 'Обратная волна!'],
    ult: ['Слушай песнь сирены!', 'Пусть все уснут под шёпот моря!'],
    kill: ['Поглощён пучиной.', 'Унесён течением.', 'Чистая охота.'],
    death: ['Отлив… уносит меня…', 'Море… ещё вернётся…'],
    levelUp: ['Прилив крепнет!', 'Песнь звучит громче.'],
    buy: ['Дар океана.', 'С этим клинки поют.'],
  },
  broodmother: {
    select: ['Мои детки голодны…', 'Плету сеть для неосторожных.', 'Заходи в мою паутину!'],
    start: ['Пора накрыть линии паутиной!', 'Мои паучки сожрут их башни!'],
    move: ['Тихо ползу в тени.', 'Сеть ведёт меня.', 'Восемь лап быстрее двух.', 'Заманиваю добычу.'],
    attack: ['Кусай, детка!', 'Мой яд парализует!', 'Свежее мясо!', 'Не вырвешься из сети!'],
    ability: ['Вперёд, выводок!', 'Сплету тебе саван!'],
    ult: ['Ненасытный голод!', 'Время пира!'],
    kill: ['Отличный корм для паучков.', 'Запутался в паутине.', 'Ещё одна жертва в коконе.'],
    death: ['Защищайте… гнездо…', 'Мои детки… отомстят…'],
    levelUp: ['Выводок стал сильнее!', 'Мой яд всё гуще.'],
    buy: ['Славная добыча.', 'Поможет в охоте.'],
  },
  furion: {
    select: ['Лес слышит мой зов!', 'Я несу волю древних рощ.', 'Время вырастить победу.'],
    start: ['Пусть корни окутают всю карту!', 'Мои треанты снесут их башни!'],
    move: ['Ступаю по зелёной тропе.', 'Лес ведёт меня.', 'В любую точку мира.', 'Природа не спит.'],
    attack: ['Гнев леса!', 'Получай удар ветвей!', 'Не тронь мои рощи!', 'Треанты, в атаку!'],
    ability: ['Роща зовёт!', 'Восстаньте, стражи леса!'],
    ult: ['Гнев Природы!', 'Молния рощи обрушится!'],
    kill: ['Почва примет тебя.', 'Ещё один саженец в лесу.', 'Природа победила.'],
    death: ['Мои корни… прорастут вновь…', 'Лес… не забудет…'],
    levelUp: ['Сила рощи возросла!', 'Листва сияет ярче.'],
    buy: ['Щедрый дар.', 'Пригодится в пуше.'],
  },
  storm_spirit: {
    select: ['Кто вызывал грозу?', 'Ураган уже здесь!', 'Пш-ш-ш! Пора повеселиться!'],
    start: ['Успеете ли за молнией?', 'Буря начинается, друзья!'],
    move: ['Мчусь как ветер!', 'Вжух и готово!', 'Небо подождёт.', 'Стремительно и ярко!'],
    attack: ['Получай разряд!', 'Искра в глаз!', 'Поймал на воронку!', 'Слишком медленно!'],
    ability: ['Держи статический сюрприз!', 'Сюда, красавчик!'],
    ult: ['Пудинг и молнии!', 'Шаровая молния!'],
    kill: ['Ой, током ударило!', 'Даже не вспотел!', 'Вот это разряд!'],
    death: ['Батарейка… села…', 'Гроза… скоро вернётся…'],
    levelUp: ['Энергия переполняет!', 'Мощность выросла!'],
    buy: ['Ого, заряжает!', 'Идеально под мою искру.'],
  },
  ember_spirit: {
    select: ['Пламя хранит равновесие.', 'Четыре слова: победа в огне.', 'Ступай тихо, бей горячо.'],
    start: ['Баланс ведёт клинки.', 'Пусть искры осветят путь.'],
    move: ['Как дым над углями.', 'Тихий шаг, жаркий удар.', 'Огонь не медлит.', 'По тропе пепла.'],
    attack: ['Жар клинка!', 'Связан огнём!', 'Не уйдёшь от пламени!', 'Ловкость и пепел!'],
    ability: ['Огонь свяжет тебя!', 'Удар сквозь дым!'],
    ult: ['Пламя зовёт меня!', 'Огненный остаток!'],
    kill: ['Обратился в пепел.', 'Равновесие восстановлено.', 'Чистый удар.'],
    death: ['Угли… ещё тлеют…', 'Пламя… не гаснет…'],
    levelUp: ['Дух крепнет в огне.', 'Гармония глубже.'],
    buy: ['Мудрый выбор.', 'Закалено в пламени.'],
  },
  shadow_fiend: {
    select: ['Я заберу все души.', 'Твоя душа будет моей!', 'Из Бездны за жатвой.'],
    start: ['Жатва начинается.', 'Сегодня мой плащ станет тяжелее от душ.'],
    move: ['Ступаю по пеплу.', 'Тень приближается.', 'Слышу шёпот душ.', 'Путь открыт для мрака.'],
    attack: ['Отдай душу!', 'Койл настигнет тебя!', 'Гори в тени!', 'Беги — не успеешь!'],
    ability: ['Тень сжигает!', 'Вот моя ярость!'],
    ult: ['Реквием душ!', 'Сгиньте в Бездне!'],
    kill: ['Ещё одна душа в коллекцию.', 'Слабая тень.', 'Хороший улов.'],
    death: ['Души… ускользают…', 'Я вернусь… из пепла…'],
    levelUp: ['Тьма внутри крепнет.', 'Я голоден до новых душ.'],
    buy: ['Достойно Повелителя Тьмы.', 'Тьма одобряет эту сделку.'],
  },
  ogre_magi: {
    select: ['Одна голова хорошо, а две — мультикаст!', 'Готовы к огню! Нет, к дубине!'],
    start: ['Идём громить! Ура, огнь!', 'Держись поближе, будем бафать!'],
    move: ['Топ-топ, куда идём?', 'Две пары глаз всё видят!', 'Сейчас кому-то прилетит!', 'Вперёд, за удачей!'],
    attack: ['На по голове!', 'Бум!', 'Вот тебе дубина!', 'Жарко стало?'],
    ability: ['Огненный привет!', 'Быстрее, сильнее!'],
    ult: ['МУЛЬТИКАСТ!', 'Ещё разок! И ещё!'],
    kill: ['Ой, случайно… четыре раза!', 'А мы думали он крепче!'],
    death: ['Обе головы… кружатся…', 'Кто выключил… костёр…'],
    levelUp: ['Мы стали умнее! Вроде бы!', 'Теперь точно прокнет!'],
    buy: ['Блестит! Берём!', 'Это нам на удачу!'],
  },
  arc_warden: {
    select: ['Равновесие должно быть восстановлено.', 'Две искры. Одна воля.'],
    start: ['Энергия течёт сквозь меня.', 'Поле развернётся, когда я прикажу.'],
    move: ['Гармония в движении.', 'Эхо зовёт меня.', 'Реальность покорна.', 'Сквозь разлом.'],
    attack: ['Получай импульс!', 'Энергия поглощает.', 'Бежать некуда.', 'Статический удар.'],
    ability: ['Магнитное поле готово!', 'Ловушка заряжена!'],
    ult: ['Двойник Бури!', 'Два лучше одного.'],
    kill: ['Единство восстановлено.', 'Слабая аномалия.'],
    death: ['Искры… рассеиваются…', 'Равновесие… нарушено…'],
    levelUp: ['Потенциал растёт.', 'Мощь разлома усиливается.'],
    buy: ['Полезный артефакт.', 'Удвоим его силу.'],
  },
  necrophos: {
    select: ['Смерть уже дышит тебе в спину.', 'Я — лекарство от самой жизни.'],
    start: ['Чума распространяется.', 'Скоро все падут под моей косой.'],
    move: ['Шаг за шагом к забвению.', 'Слышу хрип обречённых.', 'Моё дыхание приносит увядание.'],
    attack: ['Вдыхай отраву!', 'Твоё здоровье тает!', 'Прими дар чумы!', 'Коса ждёт тебя!'],
    ability: ['Волна смерти!', 'Призрачный покров!'],
    ult: ['Коса Жнеца!', 'Пора подвести черту!'],
    kill: ['Не спеши возвращаться.', 'Чудесное исцеление.', 'Ещё одна жертва чумы.'],
    death: ['Чума… не умирает…', 'Я ещё… вернусь за тобой…'],
    levelUp: ['Моё увядание стало глубже.', 'Сила смерти растёт.'],
    buy: ['Отличное подспорье для жатвы.', 'Это ускорит их конец.'],
  },
  shadow_demon: {
    select: ['Тени уже знают твоё имя.', 'Я — шепот бездны, и я пришёл за тобой.'],
    start: ['Тьма поглотит этот мир.', 'Время затмить свет.'],
    move: ['Ступаю по краю бездны.', 'Тени ведут меня.', 'Никто не скроется во мраке.'],
    attack: ['Прими печать тьмы!', 'Твоя душа принадлежит мне!', 'Сгори в теневом пламени!'],
    ability: ['Раскол реальности!', 'Души в капкан!', 'Яд теней!'],
    ult: ['Демоническое очищение!', 'Избавлю тебя от жизни!'],
    kill: ['Ещё одна тень на моей службе.', 'Даже твои копии сильнее тебя.'],
    death: ['Тени… ещё вернутся…', 'Бездна… не отпускает…'],
    levelUp: ['Мощь бездны растёт.', 'Владычество теней крепнет.'],
    buy: ['Достойный сосуд тьмы.', 'Это ускорит их падение.'],
  },
  spectre: {
    select: ['Тени зовут меня…', 'Ты не убежишь от себя.'],
    start: ['Охота в сумраке началась.', 'Я слышу страх одиноких душ.'],
    move: ['Плыву сквозь мглу.', 'Никто не скроется.', 'Тень уже рядом.'],
    attack: ['Страх разрывает тебя!', 'Некуда бежать!', 'Почувствуй отражение боли!'],
    ability: ['Призрачный кинжал!', 'Боль вернётся к вам!'],
    ult: ['Я повсюду!', 'Пора явиться каждому!'],
    kill: ['Тишина… навсегда.', 'Одиночество погубило тебя.'],
    death: ['Тень… рассеивается…', 'Я вернусь… из зеркала…'],
    levelUp: ['Моя тень становится глубже.', 'Сила пустоты растёт.'],
    buy: ['Отражение моей мощи.', 'Это ускорит их гибель.'],
  },
  earth_spirit: {
    select: ['Земля слушает меня.', 'Камень помнит всё.'],
    start: ['Пора встряхнуть эту арену.', 'Дух камня выходит в бой.'],
    move: ['Ступаю твёрдо.', 'Через недра к цели.', 'Покой в движении.'],
    attack: ['Тяжесть горы!', 'Вдребезги!', 'Удар нефрита!'],
    ability: ['Каменный удар!', 'Магнитный рывок!', 'Валун в путь!'],
    ult: ['Магнетизм! Рассыпайтесь!', 'Земля разрывает вас!'],
    kill: ['Обратно в прах.', 'Нефрит крепче плоти.'],
    death: ['Камень… раскололся…', 'Я вернусь… из недр…'],
    levelUp: ['Моя воля стала твёрже гранита.', 'Сила земли пробуждается.'],
    buy: ['Достойная огранка.', 'Камень одобряет этот выбор.'],
  },
};

const MAX_CLIENT_CACHE = 80;
const TTS_COOLDOWN_KEY = 'dota3d_tts_cooldown_until_v1';

const BROWSER_VOICE_TUNING: Record<VoiceProfileId, { pitch: number; rate: number }> = {
  paladin: { pitch: 0.92, rate: 0.96 },
  berserker: { pitch: 0.72, rate: 1.08 },
  chaos_knight: { pitch: 0.68, rate: 0.98 },
  tiny: { pitch: 0.62, rate: 0.86 },
  assassin: { pitch: 1.06, rate: 1.04 },
  ranger: { pitch: 1.16, rate: 1.02 },
  naga_siren: { pitch: 1.18, rate: 0.96 },
  broodmother: { pitch: 0.95, rate: 0.93 },
  mage: { pitch: 1.02, rate: 0.95 },
  engineer: { pitch: 1.08, rate: 1.12 },
  titan: { pitch: 0.65, rate: 0.88 },
  viper: { pitch: 0.86, rate: 1.05 },
  chronomancer: { pitch: 0.98, rate: 0.92 },
  furion: { pitch: 0.82, rate: 0.94 },
  storm_spirit: { pitch: 1.08, rate: 1.12 },
  ember_spirit: { pitch: 0.9, rate: 0.98 },
  shadow_fiend: { pitch: 0.6, rate: 0.88 },
  ogre_magi: { pitch: 0.72, rate: 0.94 },
  arc_warden: { pitch: 0.96, rate: 0.95 },
  necrophos: { pitch: 0.68, rate: 0.86 },
  shadow_demon: { pitch: 0.72, rate: 0.9 },
  spectre: { pitch: 1.08, rate: 0.88 },
  earth_spirit: { pitch: 0.78, rate: 0.92 },
  announcer: { pitch: 0.76, rate: 0.94 },
};

function loadTtsCooldownUntil(): number {
  try {
    const raw = sessionStorage.getItem(TTS_COOLDOWN_KEY);
    const val = raw ? Number(raw) : 0;
    return Number.isFinite(val) && val > Date.now() ? val : 0;
  } catch {
    return 0;
  }
}

function saveTtsCooldownUntil(untilMs: number) {
  try {
    sessionStorage.setItem(TTS_COOLDOWN_KEY, String(untilMs));
  } catch {
    // ignore storage errors
  }
}

class VoiceEngine {
  private ctx: AudioContext | null = null;
  private activeSource: AudioBufferSourceNode | null = null;
  private activeGain: GainNode | null = null;
  private bufferCache = new Map<string, AudioBuffer>();
  private rawCache = new Map<string, ArrayBuffer>();
  private inflight = new Map<string, Promise<ArrayBuffer | null>>();

  private muted = false;
  private volume = 0.9;
  private heroVoicesEnabled = true;
  private phrasesMode: VoicePhrasesMode = 'all';
  private isPlaying = false;
  private playbackSeq = 0;
  private subtitleSeq = 1;
  private lastSpokeAt = 0;
  private lastMoveAt = 0;
  private lastAttackAt = 0;
  private activeSubtitle: VoiceSubtitle | null = null;
  private lastError: string | null = null;
  private ttsCooldownUntil = loadTtsCooldownUntil();
  private ttsUnavailableUntil = 0;
  private warnedCooldown = false;
  private cachedVoices: SpeechSynthesisVoice[] = [];
  private voicesListenerBound = false;
  private activeUtterance: SpeechSynthesisUtterance | null = null;
  private browserSpeakTimer: number | null = null;
  private localManifest = new Map<string, string>();
  private manifestPromise: Promise<void> | null = null;
  private activeHtmlAudio: HTMLAudioElement | null = null;

  constructor() {
    if (typeof window !== 'undefined') {
      void this.loadLocalManifest();
    }
  }

  private loadLocalManifest(): Promise<void> {
    if (this.manifestPromise) return this.manifestPromise;
    if (typeof window === 'undefined' || typeof fetch === 'undefined') {
      this.manifestPromise = Promise.resolve();
      return this.manifestPromise;
    }
    this.manifestPromise = (async () => {
      try {
        const res = await fetch('/voices/manifest.json', { cache: 'no-cache' });
        if (!res.ok) {
          console.warn(`[VoiceEngine] manifest.json HTTP ${res.status}`);
          return;
        }
        const data = (await res.json()) as Record<string, unknown>;
        if (!data || typeof data !== 'object') return;
        for (const [k, v] of Object.entries(data)) {
          if (typeof v === 'string' && v.trim()) {
            this.localManifest.set(k, v.replace(/^\/+/, ''));
          }
        }
      } catch (err) {
        console.warn('[VoiceEngine] Failed to load /voices/manifest.json:', err);
      }
    })();
    return this.manifestPromise;
  }

  private ensureVoicesLoaded() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      const synth = window.speechSynthesis;
      const list = synth.getVoices();
      if (list.length > 0) this.cachedVoices = list;
      if (!this.voicesListenerBound) {
        this.voicesListenerBound = true;
        synth.addEventListener?.('voiceschanged', () => {
          try {
            const updated = synth.getVoices();
            if (updated.length > 0) this.cachedVoices = updated;
          } catch {
            // ignore
          }
        });
      }
    } catch {
      // ignore
    }
  }

  public unlock() {
    if (typeof window === 'undefined') return;
    this.ensureVoicesLoaded();
    void this.loadLocalManifest();
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {
        // Ignore resume rejection if invoked without gesture
      });
    }
  }

  public setMuted(m: boolean) {
    this.muted = m;
    if (m) {
      this.stopCurrentAudio();
    }
  }

  public setVolume(v: number) {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.activeGain) {
      this.activeGain.gain.value = this.muted ? 0 : this.volume;
    }
    if (this.activeHtmlAudio) {
      this.activeHtmlAudio.volume = this.muted ? 0 : this.volume;
    }
  }

  public setHeroVoicesEnabled(enabled: boolean) {
    this.heroVoicesEnabled = enabled;
    if (!enabled && this.activeSubtitle && !this.activeSubtitle.isAnnouncer) {
      this.activeSubtitle = null;
      this.playbackSeq++;
      this.stopCurrentAudio();
    }
  }

  public setPhrasesMode(mode: VoicePhrasesMode) {
    this.phrasesMode = mode;
  }

  public playPreviewLine(classId: HeroClassId = 'paladin') {
    this.unlock();
    const pool = HERO_LINES[classId]?.select ?? HERO_LINES.paladin.select;
    const text = pool[Math.floor(Math.random() * pool.length)];
    this.activeSubtitle = {
      id: this.subtitleSeq++,
      speaker: HERO_CLASSES[classId].name,
      text,
      classId,
      team: 'radiant',
      isAnnouncer: false,
      ttl: 3.8,
    };
    this.speakViaStudio(text, classId, true);
  }

  public tick(dt: number) {
    if (this.activeSubtitle) {
      this.activeSubtitle.ttl -= dt;
      if (this.activeSubtitle.ttl <= 0) {
        this.activeSubtitle = null;
      }
    }
  }

  public getActiveSubtitle(): VoiceSubtitle | null {
    return this.activeSubtitle ? { ...this.activeSubtitle } : null;
  }

  public getLastError(): string | null {
    return this.lastError;
  }

  public clear() {
    this.activeSubtitle = null;
    this.playbackSeq++;
    this.stopCurrentAudio();
  }

  private stopCurrentAudio() {
    if (this.activeSource) {
      try {
        this.activeSource.onended = null;
        this.activeSource.stop();
        this.activeSource.disconnect();
      } catch {
        // Already stopped
      }
      this.activeSource = null;
    }
    if (this.activeGain) {
      try {
        this.activeGain.disconnect();
      } catch {
        // Ignore
      }
      this.activeGain = null;
    }
    if (this.activeHtmlAudio) {
      try {
        this.activeHtmlAudio.onended = null;
        this.activeHtmlAudio.onerror = null;
        this.activeHtmlAudio.pause();
        this.activeHtmlAudio.currentTime = 0;
      } catch {
        // Ignore
      }
      this.activeHtmlAudio = null;
    }
    this.isPlaying = false;
    this.cancelBrowserSpeech();
  }

  private cancelBrowserSpeech() {
    if (this.browserSpeakTimer !== null) {
      window.clearTimeout(this.browserSpeakTimer);
      this.browserSpeakTimer = null;
    }
    this.activeUtterance = null;
    try {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        const synth = window.speechSynthesis;
        if (synth.speaking || synth.pending) {
          synth.cancel();
        }
      }
    } catch {
      // Ignore synthesis cancel errors inside sandboxed iframes
    }
  }

  private setRateLimitCooldown(retryAfterSec: number) {
    const clampedSec = Math.min(24 * 3600, Math.max(60, Math.ceil(retryAfterSec || 1800)));
    this.ttsCooldownUntil = Date.now() + clampedSec * 1000;
    saveTtsCooldownUntil(this.ttsCooldownUntil);
    if (!this.warnedCooldown) {
      this.warnedCooldown = true;
      console.info(
        `[VoiceEngine] Достигнут лимит Gemini TTS — переключаюсь на встроенную озвучку браузера (${clampedSec}с).`,
      );
    }
  }

  private canUseRemoteTts(): boolean {
    const now = Date.now();
    return !this.muted && now >= this.ttsCooldownUntil && now >= this.ttsUnavailableUntil;
  }

  private speakViaBrowser(text: string, profile: VoiceProfileId, mySeq: number) {
    if (this.muted || mySeq !== this.playbackSeq) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      this.ensureVoicesLoaded();
      const synth = window.speechSynthesis;
      const voices = this.cachedVoices.length > 0 ? this.cachedVoices : synth.getVoices();
      const ruVoice =
        voices.find((v) => v.lang.toLowerCase().startsWith('ru')) ??
        voices.find((v) => /russian|русск/i.test(v.name)) ??
        null;

      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = ruVoice?.lang || 'ru-RU';
      if (ruVoice) utter.voice = ruVoice;
      const tune = BROWSER_VOICE_TUNING[profile];
      utter.pitch = tune.pitch;
      utter.rate = tune.rate;
      utter.volume = Math.max(0, Math.min(1, VOICE_VOLUMES[profile] * this.volume));

      const startSpeak = () => {
        if (this.muted || mySeq !== this.playbackSeq) return;
        this.activeUtterance = utter;
        this.isPlaying = true;
        utter.onend = () => {
          if (mySeq === this.playbackSeq) {
            this.isPlaying = false;
            this.activeUtterance = null;
          }
        };
        utter.onerror = () => {
          if (mySeq === this.playbackSeq) {
            this.isPlaying = false;
            this.activeUtterance = null;
          }
        };
        try {
          if (synth.paused) synth.resume();
          synth.speak(utter);
        } catch {
          this.isPlaying = false;
          this.activeUtterance = null;
        }
      };

      if (this.browserSpeakTimer !== null) {
        window.clearTimeout(this.browserSpeakTimer);
        this.browserSpeakTimer = null;
      }

      // Avoid Chrome bug where cancel() + synchronous speak() drops the new utterance
      if (synth.speaking || synth.pending) {
        synth.cancel();
        this.browserSpeakTimer = window.setTimeout(() => {
          this.browserSpeakTimer = null;
          startSpeak();
        }, 35);
      } else {
        startSpeak();
      }
    } catch {
      this.isPlaying = false;
      this.activeUtterance = null;
    }
  }

  private cacheRaw(key: string, data: ArrayBuffer) {
    if (this.rawCache.has(key)) {
      this.rawCache.delete(key);
    } else if (this.rawCache.size >= MAX_CLIENT_CACHE) {
      const oldest = this.rawCache.keys().next().value;
      if (oldest !== undefined) {
        this.rawCache.delete(oldest);
        this.bufferCache.delete(oldest);
      }
    }
    this.rawCache.set(key, data);
  }

  private async fetchLocalAudioBytes(key: string): Promise<ArrayBuffer | null> {
    await this.loadLocalManifest();
    const relPath = this.localManifest.get(key);
    if (!relPath) return null;
    try {
      const res = await fetch(`/voices/${relPath}`);
      if (!res.ok) return null;
      const bytes = await res.arrayBuffer();
      if (bytes.byteLength === 0) return null;
      this.cacheRaw(key, bytes);
      return bytes;
    } catch {
      return null;
    }
  }

  private async fetchAudioBytes(text: string, profile: VoiceProfileId): Promise<ArrayBuffer | null> {
    const key = `${profile}:${text}`;
    const cached = this.rawCache.get(key);
    if (cached) {
      this.rawCache.delete(key);
      this.rawCache.set(key, cached);
      return cached;
    }

    const pending = this.inflight.get(key);
    if (pending) return pending;

    const task = (async () => {
      // 1. Prefer bundled local voiceover files from public/voices/ (zero API key, zero ping overhead)
      const localBytes = await this.fetchLocalAudioBytes(key);
      if (localBytes) {
        this.lastError = null;
        return localBytes;
      }

      if (Date.now() < this.ttsCooldownUntil || Date.now() < this.ttsUnavailableUntil) {
        return null;
      }

      // 2. Optional server-side studio TTS fallback when GEMINI_API_KEY is configured
      try {
        const res = await fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text, profile }),
        });

        const contentType = res.headers.get('content-type') ?? '';
        if (contentType.includes('application/json')) {
          let payload: { fallback?: string; retryAfterSec?: number; error?: string } | null = null;
          try {
            payload = await res.json();
          } catch {
            payload = null;
          }
          if (payload?.fallback === 'rate_limit' || res.status === 429) {
            this.setRateLimitCooldown(payload?.retryAfterSec ?? 1800);
            this.lastError = null;
            return null;
          }
          if (!res.ok) {
            const errMsg = payload?.error || `Ошибка озвучки (${res.status})`;
            this.lastError = errMsg;
            if (res.status === 503) {
              // Pause failing server TTS calls for 5 min so fallback speaks synchronously in user gesture
              this.ttsUnavailableUntil = Date.now() + 5 * 60_000;
            } else {
              console.warn('[VoiceEngine] TTS unavailable:', errMsg);
            }
            return null;
          }
        }

        if (!res.ok) {
          if (res.status === 429) {
            this.setRateLimitCooldown(1800);
            return null;
          }
          const errMsg = `Ошибка озвучки (${res.status})`;
          this.lastError = errMsg;
          console.warn('[VoiceEngine] TTS request failed:', errMsg);
          return null;
        }

        this.lastError = null;
        const bytes = await res.arrayBuffer();
        if (bytes.byteLength === 0) {
          return null;
        }
        this.cacheRaw(key, bytes);
        return bytes;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Сетевая ошибка при запросе озвучки.';
        this.lastError = msg;
        console.warn('[VoiceEngine] TTS fetch warning:', msg);
        return null;
      }
    })();

    this.inflight.set(key, task);
    try {
      return await task;
    } finally {
      this.inflight.delete(key);
    }
  }

  private async decodeWav(key: string, raw: ArrayBuffer): Promise<AudioBuffer | null> {
    const cachedBuf = this.bufferCache.get(key);
    if (cachedBuf) return cachedBuf;

    this.unlock();
    if (!this.ctx) return null;

    try {
      // Pass a sliced copy because decodeAudioData detaches the input ArrayBuffer
      const decoded = await this.ctx.decodeAudioData(raw.slice(0));
      if (this.bufferCache.size >= MAX_CLIENT_CACHE) {
        const oldest = this.bufferCache.keys().next().value;
        if (oldest !== undefined) this.bufferCache.delete(oldest);
      }
      this.bufferCache.set(key, decoded);
      return decoded;
    } catch (err) {
      console.error('[VoiceEngine] Failed to decode WAV audio:', err);
      return null;
    }
  }

  private playHtmlAudioFallback(url: string, text: string, profile: VoiceProfileId, mySeq: number): Promise<boolean> {
    return new Promise((resolve) => {
      if (this.muted || mySeq !== this.playbackSeq || typeof Audio === 'undefined') {
        resolve(false);
        return;
      }
      try {
        this.stopCurrentAudio();
        const audio = new Audio(url);
        audio.volume = Math.max(0, Math.min(1, VOICE_VOLUMES[profile] * this.volume));
        this.activeHtmlAudio = audio;
        this.isPlaying = true;
        audio.onloadedmetadata = () => {
          if (this.activeSubtitle && this.activeSubtitle.text === text && Number.isFinite(audio.duration)) {
            this.activeSubtitle.ttl = Math.max(this.activeSubtitle.ttl, audio.duration + 0.55);
          }
        };
        audio.onended = () => {
          if (this.activeHtmlAudio === audio) this.stopCurrentAudio();
        };
        audio.onerror = () => {
          if (this.activeHtmlAudio === audio) this.stopCurrentAudio();
          resolve(false);
        };
        audio
          .play()
          .then(() => resolve(true))
          .catch(() => {
            if (this.activeHtmlAudio === audio) this.stopCurrentAudio();
            resolve(false);
          });
      } catch {
        resolve(false);
      }
    });
  }

  private speakViaStudio(text: string, profile: VoiceProfileId, priority: boolean) {
    if (this.muted) return;
    const now = performance.now();
    if (!priority && (this.isPlaying || now - this.lastSpokeAt < 1800)) return;

    this.unlock();
    const mySeq = ++this.playbackSeq;
    if (priority) {
      this.stopCurrentAudio();
    }

    this.lastSpokeAt = now;
    const key = `${profile}:${text}`;

    void (async () => {
      // Always wait for manifest first so pre-bundled MP3s play even if remote TTS is rate-limited / missing key
      await this.loadLocalManifest();
      if (this.muted || mySeq !== this.playbackSeq) return;

      const relPath = this.localManifest.get(key);
      const localUrl = relPath ? `/voices/${relPath}` : null;

      if (!this.rawCache.has(key) && !localUrl && !this.canUseRemoteTts()) {
        this.speakViaBrowser(text, profile, mySeq);
        return;
      }

      const raw = await this.fetchAudioBytes(text, profile);
      if (this.muted || mySeq !== this.playbackSeq) return;
      if (!raw) {
        if (localUrl) {
          const ok = await this.playHtmlAudioFallback(localUrl, text, profile, mySeq);
          if (ok || mySeq !== this.playbackSeq) return;
        }
        this.speakViaBrowser(text, profile, mySeq);
        return;
      }

      const audioBuffer = await this.decodeWav(key, raw);
      if (this.muted || mySeq !== this.playbackSeq) return;

      if (!audioBuffer || !this.ctx) {
        if (localUrl) {
          const ok = await this.playHtmlAudioFallback(localUrl, text, profile, mySeq);
          if (ok || mySeq !== this.playbackSeq) return;
        }
        this.speakViaBrowser(text, profile, mySeq);
        return;
      }

      if (this.ctx.state === 'suspended') {
        try {
          await Promise.race([
            this.ctx.resume(),
            new Promise((r) => window.setTimeout(r, 400)),
          ]);
        } catch {
          // fall through to HTMLAudio fallback below
        }
      }
      if (this.muted || mySeq !== this.playbackSeq) return;

      if (this.ctx.state !== 'running') {
        if (localUrl) {
          const ok = await this.playHtmlAudioFallback(localUrl, text, profile, mySeq);
          if (ok || mySeq !== this.playbackSeq) return;
        }
        this.speakViaBrowser(text, profile, mySeq);
        return;
      }

      this.stopCurrentAudio();

      const source = this.ctx.createBufferSource();
      source.buffer = audioBuffer;
      const gain = this.ctx.createGain();
      gain.gain.value = VOICE_VOLUMES[profile] * this.volume;

      source.connect(gain);
      gain.connect(this.ctx.destination);

      this.activeSource = source;
      this.activeGain = gain;
      this.isPlaying = true;

      // Sync subtitle lifetime to actual spoken audio length so it stays readable while speaking
      if (this.activeSubtitle && this.activeSubtitle.text === text) {
        this.activeSubtitle.ttl = Math.max(this.activeSubtitle.ttl, audioBuffer.duration + 0.55);
      }

      source.onended = () => {
        if (this.activeSource === source) {
          this.stopCurrentAudio();
        }
      };
      source.start(0);
    })();
  }

  public prefetchHeroStartLine(classId: HeroClassId): string {
    const pool = HERO_LINES[classId].start;
    const text = pool[Math.floor(Math.random() * pool.length)];
    const key = `${classId}:${text}`;
    if (this.localManifest.has(key) || this.canUseRemoteTts()) {
      void this.fetchAudioBytes(text, classId);
    }
    return text;
  }

  public playHeroText(classId: HeroClassId, text: string, team: Team = 'radiant', priority = true) {
    this.activeSubtitle = {
      id: this.subtitleSeq++,
      speaker: HERO_CLASSES[classId].name,
      text,
      classId,
      team,
      isAnnouncer: false,
      ttl: 3.6,
    };
    this.speakViaStudio(text, classId, priority);
  }

  public playHeroLine(
    classId: HeroClassId,
    event: HeroVoiceEvent,
    team: Team = 'radiant',
    force = false,
  ) {
    if (!this.heroVoicesEnabled && !force) return;
    if (!force) {
      if (this.phrasesMode === 'events' && (event === 'move' || event === 'attack' || event === 'ability' || event === 'buy')) {
        return;
      }
      if (this.phrasesMode === 'combat' && (event === 'move' || event === 'attack')) {
        return;
      }
    }
    const now = performance.now();
    // Smart throttling so clicking right-mouse doesn't spam TTS calls
    if (event === 'move') {
      if (now - this.lastMoveAt < 6000) return;
      this.lastMoveAt = now;
    } else if (event === 'attack') {
      if (now - this.lastAttackAt < 6000) return;
      this.lastAttackAt = now;
    } else if (!force && event === 'ability') {
      if (now - this.lastSpokeAt < 3500) return;
    }

    const pool = HERO_LINES[classId][event];
    if (!pool || pool.length === 0) return;
    const text = pool[Math.floor(Math.random() * pool.length)];
    const priority =
      event === 'select' || event === 'ult' || event === 'kill' || event === 'death' || event === 'start';

    this.activeSubtitle = {
      id: this.subtitleSeq++,
      speaker: HERO_CLASSES[classId].name,
      text,
      classId,
      team,
      isAnnouncer: false,
      ttl: event === 'move' || event === 'attack' ? 2.8 : 3.8,
    };

    this.speakViaStudio(text, classId, priority);
  }

  public playAnnouncer(text: string, team: Team | 'neutral' = 'neutral') {
    this.activeSubtitle = {
      id: this.subtitleSeq++,
      speaker: 'Диктор арены',
      text,
      team,
      isAnnouncer: true,
      ttl: 4.0,
    };
    this.speakViaStudio(text, 'announcer', true);
  }
}

export const voiceEngine = new VoiceEngine();
