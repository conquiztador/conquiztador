import type { Messages, Who } from "./en";
import { historicRegions } from "./historicRegions";
import { unnamedRegions } from "./unnamedRegions";

/** Bulgarian UI text. Addresses the player informally (ти). */

/** "1 щит", "2 щита": masculine nouns take the count form after numbers. */
const shields = (n: number) => (n === 1 ? "1 щит" : `${n} щита`);
const remain = (n: number) => (n === 1 ? "остава" : "остават");

export const bg: Messages = {
    languageName: "Български",
    switchLanguage: "Превключи на английски · Switch to English",

    menu: {
        title: "Conquiztador",
        tagline: "Завладей картата, въпрос по въпрос",
        multiplayer: "Мултиплейър",
        multiplayerDetails: "Играй с приятели във всеки режим",
        about: "За играта",
    },

    landing: {
        newGame: "Нова игра",
        intro:
            "Избери област, победи защитника ѝ със знания и тя е твоя. Играй срещу ботове или с до четирима приятели.",
        seeHow: "Виж как се играе",
        howTitle: "Как протича един ход",
        target: {
            title: "Избери цел",
            text:
                "Нападни всяка област до твоите земи. Притисни съперник или издигни стена около това, което вече държиш.",
            alt: "Картата на България, разделена между четирима играчи",
        },
        question: {
            title: "Отговори, за да завладееш",
            text:
                "Ти и защитникът получавате един и същ въпрос. Ако ти познаеш, а той сгреши, областта сменя господаря си.",
            alt: "Битка с въпрос и четири възможни отговора",
        },
        tieBreaker: {
            title: "И двамата познахте? Печели по-близкият",
            text:
                "Решава число: колко, колко дълго, коя година. При еднакво близки отговори печели по-бързият.",
            alt: "Решаващ въпрос, на който се отговаря с число",
        },
        siegeTitle: "Три щита те делят от столицата",
        siegeText:
            "Всяка победа чупи един щит и веднага нападаш отново. Превземи столицата и всичко на нейния владетел става твое.",
        modesTitle: "Шест епохи, двадесет и седем карти",
        modesText:
            "Правилата са същите. Променят се картата, обликът и битките.",
        modeAlt: (map: string) => `Игра на картата „${map}“`,
        friendsTitle: "Доведи приятелите си",
        friendsText:
            "Отвори стая за до петима играчи, сложи парола, ако искаш, и остави ботовете да заемат празните места.",
        finalTitle: "Картата те чака",
        finalText: "Безплатният профил пази спечелените точки.",
    },

    modes: {
        mode: "Режим",
        map: "Карта",
        names: {
            modern: "Класически",
            medieval: "Средновековен",
            ancient: "Античен",
            napoleonic: "Наполеонов",
            worldWar1: "Първа световна",
            worldWar2: "Втора световна",
        },
        titles: {
            modern: "Нова игра",
            medieval: "Средновековен режим",
            ancient: "Античен режим",
            napoleonic: "Наполеонов режим",
            worldWar1: "Първа световна война",
            worldWar2: "Втора световна война",
        },
        short: {
            modern:
                "Завладей днешния свят: България, Европа, САЩ или цялото земно кълбо",
            medieval:
                "Битка за исторически земи: Балканите, Европа, Британските острови, Иберия, Светите земи",
            ancient:
                "Поведи древния свят: Средиземноморието, Гърция, Близкият изток, Пуническите войни, Галия",
            napoleonic:
                "Тръгни с Великата армия или срещу нея: Европа, Германия, Италия, Испания",
            worldWar1:
                "Поеми фронт от 1914–1918 г.: Европа, Западния фронт, Балканите, Близкия изток",
            worldWar2:
                "Планирай операциите от 1939–1945 г.: Европа, Източния фронт, Северна Африка, Тихия океан",
        },
        details: {
            modern:
                "Днешни области, щати и държави. Пунктирните линии са морски пътища, през които можеш да нападаш.",
            medieval:
                "Исторически земи, престоли и обсади. Правилата са същите: отговаряй, за да завладяваш, и накрая дръж най-много земи. Пунктирните линии са морски пътища, през които можеш да нападаш.",
            ancient:
                "Градове-държави, легиони и империи от древността. Правилата са същите: отговаряй, за да завладяваш, и накрая дръж най-много земи. Пунктирните линии са морски пътища, през които можеш да нападаш.",
            napoleonic:
                "Мускети, кирасири и барутен дим. Правилата са същите: отговаряй, за да завладяваш, и накрая дръж най-много провинции. Пунктирните линии са морски пътища, през които можеш да нападаш.",
            worldWar1:
                "Окопи, оръдия и първите танкове и самолети. Правилата са същите: отговаряй, за да завладяваш, и накрая дръж най-много сектори. Пунктирните линии са морски пътища, през които можеш да нападаш.",
            worldWar2:
                "Танкови колони, въздушни нападения и десанти от морето. Правилата са същите: отговаряй, за да завладяваш, и накрая дръж най-много зони. Пунктирните линии са морски пътища, през които можеш да нападаш.",
        },
        maps: {
            bulgaria: "България",
            bulgariaSmall: "Малка България",
            world: "Светът",
            europeToday: "Европа днес",
            unitedStates: "САЩ",
            balkans: "Балканите",
            europe: "Европа",
            britishIsles: "Британски острови",
            iberia: "Иберия",
            holyLand: "Светите земи",
            mediterranean: "Средиземноморие",
            greece: "Гръцкият свят",
            nearEast: "Балкани и Близък изток",
            punicWars: "Пунически войни",
            gaul: "Галия",
            europe1812: "Европа 1812",
            centralEurope: "Централна Европа",
            italy1796: "Италия 1796",
            peninsularWar: "Война в Иберия",
            europe1914: "Европа 1914",
            westernFront: "Западен фронт",
            balkanFront: "Балкански фронт",
            ottomanFronts: "Близък изток",
            europe1939: "Европа 1939",
            easternFront: "Източен фронт",
            northAfrica: "Северна Африка",
            pacific: "Азия и Тихи океан",
        },
        mapDetails: {
            bulgaria: (n: number) => `${n} области.`,
            bulgariaSmall: (n: number) =>
                `${n} големи области, за по-бърза игра.`,
            world: (n: number) =>
                `${n} страни и райони на шест континента, от Аляска до Нова Зеландия.`,
            europeToday: (n: number) =>
                `${n} държави, от Ирландия и Португалия до Русия и Турция.`,
            unitedStates: (n: number) =>
                `${n} щата, от Калифорния до Мейн; най-малките са слети със съседите си.`,
            balkans: (n: number) =>
                `${n} земи на царе, деспоти и императори, от Хърватия до Константинопол.`,
            europe: (n: number) =>
                `${n} кралства и империи, от Португалия до степите на Кумания.`,
            britishIsles: (n: number) =>
                `${n} саксонски, уелски, гелски и норвежки владения от двете страни на Ирландско море.`,
            iberia: (n: number) =>
                `${n} християнски кралства и мавърски тайфи, от Галисия до Гранада.`,
            holyLand: (n: number) =>
                `${n} кръстоносни владения, емирства и градове, от Едеса и Антиохия до Йерусалим и Кайро.`,
            mediterranean: (n: number) =>
                `${n} провинции и съседи на Рим, от Лузитания до Месопотамия.`,
            greece: (n: number) =>
                `${n} града-държави, острови и царства около Егейско море, от Коркира до Лидия.`,
            nearEast: (n: number) =>
                `${n} земи на траки, гърци, египтяни и перси, от Илирия до Партия.`,
            punicWars: (n: number) =>
                `${n} града и народа между Рим и Картаген, от Гадес до Сиракуза.`,
            gaul: (n: number) =>
                `${n} племена на Галия и техните съседи, от аквитаните до бритите и свебите.`,
            europe1812: (n: number) =>
                `${n} земи на Наполеон, съюзниците и враговете му, от Лисабон до Москва.`,
            centralEurope: (n: number) =>
                `${n} провинции и бойни полета, от Ватерло през Йена и Аустерлиц до Фридланд.`,
            italy1796: (n: number) =>
                `${n} града и бойни полета от първите походи на Бонапарт, от Монтеноте и Лоди до Сицилия.`,
            peninsularWar: (n: number) =>
                `${n} провинции и крепости, от Лисабон и Кадис до Сарагоса и Тулуза.`,
            europe1914: (n: number) =>
                `${n} земи на империите и техните съседи, от Ирландия до Анадола.`,
            westernFront: (n: number) =>
                `${n} сектора около окопите, от Фландрия през Сома и Вердюн до Вогезите.`,
            balkanFront: (n: number) =>
                `${n} сектора от Белград и Букурещ до Дойран, Солун и Галиполи.`,
            ottomanFronts: (n: number) =>
                `${n} сектора от Галиполи и Кавказ до Синай, Багдад и Хиджаз.`,
            europe1939: (n: number) =>
                `${n} земи в навечерието на войната, от Ирландия до Москва.`,
            easternFront: (n: number) =>
                `${n} сектора, от Ленинград и Москва до Сталинград, Кавказ и Будапеща.`,
            northAfrica: (n: number) =>
                `${n} сектора около Средиземно море, от Казабланка през Тобрук до Ел Аламейн и Рим.`,
            pacific: (n: number) =>
                `${n} острова, пристанища и провинции, от Манджурия до Сингапур и Гуадалканал.`,
        },
    },

    account: {
        login: "Вход",
        register: "Създай профил",
        logout: "Изход",
        email: "Имейл",
        password: "Парола",
        username: "Име на играча (по желание)",
        haveAccount: "Вече имаш профил? Влез",
        noAccount: "Нов си? Създай профил",
        loginFailed: "Грешен имейл или парола.",
        tooManyLogins: "Твърде много опити. Изчакай минута и опитай пак.",
        emailProblem: "Имейлът е невалиден или вече е регистриран.",
        usernameProblem: "Името на играча е заето или невалидно.",
        passwordProblem:
            "Избери по-сигурна парола: поне 8 знака, не само цифри, да не е често срещана или като имейла ти.",
        serverUnreachable: "Сървърът не отговаря. Опитай пак по-късно.",
        loggedInAs: (name: string) => `Влязъл си като ${name}`,
        points: (n: string) => `${n} точки`,
        back: "Назад",
        repeatPassword: "Повторете паролата",
        passwordMismatch: "Паролите не съвпадат.",
        checkEmail: (email: string) =>
            `Изпратихме връзка до ${email}. Отворете я, за да потвърдите профила си.`,
        unconfirmed:
            "Първо потвърдете имейла си. Проверете пощата си за изпратената връзка.",
        confirmed: "Имейлът ви е потвърден. Вече можете да влезете.",
        confirmFailed:
            "Връзката е невалидна или вече използвана. Ако още ви трябва нова, опитайте да влезете.",
        forgotPassword: "Забравена парола?",
        resetPassword: "Нова парола",
        sendLink: "Изпратете ми връзка",
        resetSent: "Ако има профил с този имейл, изпратихме му връзка.",
        newPassword: "Нова парола",
        changePassword: "Смени паролата",
        passwordChanged: "Паролата е сменена. Вече можете да влезете.",
        resetFailed: "Връзката е невалидна или е изтекла. Поискайте нова.",
        newLink: "Поискайте нова връзка",
        backToLogin: "Обратно към входа",
    },

    profile: {
        title: "Настройки",
        avatar: "Аватар",
        avatars: {
            knight: "Рицар",
            king: "Крал",
            queen: "Кралица",
            hoplite: "Хоплит",
            centurion: "Центурион",
            khan: "Хан",
            grenadier: "Гренадир",
            admiral: "Адмирал",
            pilot: "Пилот",
            commando: "Командос",
            lion: "Лъв",
            owl: "Бухал",
        },
        noAvatar: "Първата буква от името ти",
        currentPassword: "Сегашна парола",
        wrongPassword: "Това не е сегашната ти парола.",
        passwordChanged:
            "Паролата е сменена. На другите си устройства трябва да влезеш отново.",
        deleteAccount: "Изтриване на профила",
        deleteWarning:
            "Профилът, точките и резултатите ти в класациите се изтриват завинаги. Това не може да се отмени.",
        deleteForever: "Изтрий профила ми",
        deleted: "Профилът ти е изтрит.",
        loginExpired: "Вече не си в профила си. Влез отново.",
    },

    leaderboard: {
        title: "Класации",
        board: "Подреждане по",
        boards: {
            wins: "Спечелени игри",
            points: "Общо точки",
            capitals: "Превзети столици",
            answers: "Верни отговори",
        },
        period: "Период",
        periods: {
            today: "Днес",
            week: "Тази седмица",
            month: "Този месец",
            year: "Последните 12 месеца",
        },
        onlyHumans: "Броят се само игрите срещу други играчи.",
        none: "В тази класация още няма никого.",
        retry: "Опитай пак",
        loading: "Зареждане…",
    },

    chat: {
        title: "Чат",
        placeholder: "Напиши съобщение",
        send: "Изпрати",
        empty: "Още няма съобщения.",
        tooFast: "Пишеш твърде бързо. Изчакай няколко секунди.",
        close: "Затвори чата",
        open: (unread: number) =>
            unread
                ? `Чат, ${unread} ${
                      unread === 1 ? "ново съобщение" : "нови съобщения"
                  }`
                : "Чат",
    },

    rooms: {
        title: "Стаи",
        create: "Създай стая",
        none: "Още няма стаи. Създай първата!",
        join: "Влез",
        full: "Пълна",
        locked: "Заключена",
        playing: "Играе се",
        byAuthor: (name: string) => `от ${name}`,
        seats: (filled: number, total: number) => `${filled}/${total}`,
        rounds: (n: number) => `${n} ${n === 1 ? "рунд" : "рунда"}`,
        protected: "Защитена с парола",
        name: "Име на стаята",
        defaultName: (player: string) => `Стаята на ${player}`,
        passwordOptional: "Парола (по желание)",
        enterPassword: "Тази стая е защитена с парола",
        cancel: "Отказ",
        connecting: "Свързване…",
        disconnected: "Връзката с игровия сървър прекъсна.",
        reconnect: "Свържи се отново",
        gone: "Вече не си в тази стая или мач.",
        replaced: "Отвори играта в друг прозорец.",
        reconnecting: "Връзката прекъсна — свързваме се отново…",
        startingSolo: "Мачът ти започва…",
        settings: "Настройки",
        language: "Език на въпросите",
        languages: { en: "Английски", bg: "Български" } as Record<
            string,
            string
        >,
        seatCount: "Места",
        roundsLabel: "Рундове",
        placement: "Начална столица",
        seat: (n: number) => `Място ${n}`,
        open: "Свободно",
        waitingForPlayer: "Чака играч…",
        bot: "Бот",
        author: "Домакин",
        you: "ти",
        leave: "Напусни",
        lock: "Заключи и започни",
        unlock: "Отказ",
        needAllSeats: "Запълни всички места, за да започнеш.",
        waitingForHost: "Чакаме домакина да започне…",
        startsIn: (seconds: number) => `Започва след ${seconds}…`,
        starting: "Мачът започва!",
        removed: "Домакинът даде мястото ти на бот.",
        closed: "Стаята беше затворена.",
        errors: {
            room_not_found: "Тази стая вече не съществува.",
            wrong_password: "Грешна парола.",
            too_many_attempts:
                "Твърде много грешни пароли. Изчакай минута и опитай пак.",
            room_full: "Стаята е пълна.",
            room_locked: "Стаята е заключена.",
            already_in_room: "Първо напусни сегашната си стая.",
            not_in_room: "Не си в стая.",
            not_author: "Само домакинът може да направи това.",
            invalid: "Това не е възможно в момента.",
            not_your_turn: "Не е твой ред.",
            no_questions: "Още няма въпроси на този език.",
            internal: "Нещо се обърка на сървъра.",
        } as Record<string, string>,
    },

    lobby: {
        title: "Ново завоевание",
        opponents: "Противници",
        difficulty: "Трудност на ботовете",
        easy: "Лесна",
        medium: "Средна",
        hard: "Трудна",
        rounds: "Рундове",
        short: (n: number) => `Кратка · ${n}`,
        standard: (n: number) => `Средна · ${n}`,
        long: (n: number) => `Дълга · ${n}`,
        startingCapital: "Начална столица",
        choose: "Избор",
        random: "Случайна",
        start: "Старт",
        back: "Назад",
    },

    settings: {
        custom: "Друг брой",
        roundsRange: (min: number, max: number) =>
            `Въведи цяло число от ${min} до ${max}.`,
        powerUps: "Бонуси",
        powerUpKinds: "Бонуси в играта",
        needKind: "Избери поне един бонус.",
        category: "Въпроси",
        categories: {
            any: "Всички теми",
            history: "История",
            geography: "География",
            science: "Наука",
            nature: "Природа",
            culture: "Култура",
            entertainment: "Развлечения",
            sports: "Спорт",
            literature: "Литература",
        },
        neutralForces: "Неутрални сили",
        on: "Включени",
        off: "Изключени",
        neutralsOn:
            "Свободните области се бранят: отговорете, за да ги вземете.",
        neutralsOff:
            "Преди първия кръг се редувате да заемате съседни области. Останалите се вземат без бой.",
        noNeutrals: "Без неутрални сили",
    },

    powerUps: {
        names: {
            fiftyFifty: "50/50",
            rangeFinder: "Обхват",
            fortify: "Укрепление",
            extraTime: "Още време",
            scout: "Разузнаване",
        },
        descriptions: {
            fiftyFifty: "Скрива два грешни отговора.",
            rangeFinder:
                "Показва интервал около отговора на допълнителния въпрос.",
            fortify: "Издига стена около една от твоите области.",
            extraTime: "Добавя 5 секунди към твоето време.",
            scout: "Показва категорията на следващия ти въпрос.",
        },
        modes: {
            none: "Без бонуси",
            oneEach: "По един от всеки",
            random: "Случайни",
            reward: "Награда",
            catchUp: "Наваксване",
        },
        modeHints: {
            none: "В този мач няма бонуси.",
            oneEach: "Всеки започва с по един от всеки бонус в играта.",
            random: "Всеки започва с 3 случайни бонуса.",
            reward:
                "Печелиш бонус за всеки 3-ти верен отговор и за всяка 2-ра превзета област.",
            catchUp:
                "Който изостава, получава бонус за всеки 2-ри грешен отговор и за всяка загубена област.",
        },
        used: (who: Who, name: string) =>
            who.you ? `Използваш „${name}“` : `${who.name} използва „${name}“`,
        earned: (who: Who, name: string) =>
            who.you ? `Печелиш ${name}!` : `${who.name} печели ${name}`,
        aName: {
            fiftyFifty: "„50/50“",
            rangeFinder: "„Обхват“",
            fortify: "„Укрепление“",
            extraTime: "„Още време“",
            scout: "„Разузнаване“",
        },
        chooseFortify: "Избери една от твоите области, която да укрепиш",
        cancel: "Отказ",
        between: (min: string, max: string) =>
            `Отговорът е между ${min} и ${max}`,
        scouted: (category: string) => `Следващ въпрос: ${category}`,
        noCategory: "без категория",
        charges: (name: string, n: number) => `${name}: ${n}`,
        rejected: (reason: string) => `Бонусът не е използван: ${reason}`,
    },

    players: {
        you: "Ти",
        neutral: "Неутрални",
        bots: {
            Asparuh: "Аспарух",
            Krum: "Крум",
            Simeon: "Симеон",
            Samuil: "Самуил",
        },
    },

    status: {
        selectingYourCapital: "Избира се твоята столица…",
        selectingCapital: (name: string) => `${name} избира столица…`,
        yourCapital: (region: string) => `Твоята столица: ${region}`,
        choseCapital: (name: string, region: string) =>
            `${name} избра ${region}`,
        chooseCapital: "Избери столица",
        chooseClaim: "Ваш ред — заемете област",
        claiming: (name: string) => `${name} заема област…`,
        claimed: (who: Who, region: string) =>
            who.you ? `Заехте ${region}` : `${who.name} зае ${region}`,
        yourTurn: "Твой ред — избери област за нападение",
        choosingTarget: (name: string) => `${name} избира цел…`,
        attacks: (who: Who, region: string) =>
            who.you ? `Нападаш ${region}!` : `${who.name} напада ${region}!`,
        roundComplete: (round: number) => `Рунд ${round} приключи`,
        finalRoundComplete: "Последният рунд приключи!",
        gameOver: "Край на играта",
        botTakesOver: (name: string) =>
            `${name} излезе — бот продължава вместо него`,
        secondsLeft: (n: number) => `${n} сек`,
        siegeContinues: (battle: number) =>
            `Обсадата продължава!\nБитка ${battle} за столицата`,
        tieBreaker: "И двата отговора са верни!\nДопълнителен въпрос…",
        holds: (who: Who, region: string) =>
            who.you ? `Удържаш ${region}!` : `${who.name} удържа ${region}!`,
        conquers: (who: Who, region: string) =>
            who.you
                ? `Превземаш ${region}!`
                : `${who.name} превзема ${region}!`,
        capitalCaptured: (eliminated: Who) =>
            `Столицата е превзета!\n${
                eliminated.you
                    ? "Отпадаш от играта"
                    : `${eliminated.name} отпада от играта`
            }`,
        wallBreached: "Стената е пробита!",
        capitalHit: (n: number) =>
            `Удар по столицата! ${remain(n)[0].toUpperCase()}${remain(n).slice(
                1
            )} ${shields(n)}`,
    },

    battle: {
        battleFor: (region: string) => `Битка за ${region}`,
        capitalSiege: (battle: number, n: number) =>
            `Обсада на столица — битка ${battle}, ${remain(n)} ${shields(n)}`,
        walled: "Укрепена",
        phaseMcq: "Фаза 1 · Избор на отговор",
        phaseNumeric:
            "Фаза 2 · Допълнителен въпрос: печели най-близкият отговор, после най-бързият",
        noAnswer: "Без отговор",
        correct: "Вярно",
        wrong: "Грешно",
        yourAnswer: "Твоят отговор",
        submit: "Изпрати",
        lockedIn: "Изпратено",
        delete: "Изтрий",
        correctAnswer: (value: string) => `Верен отговор: ${value}`,
        answerDetail: (answer: string, off: string, seconds: string) =>
            `Отговор ${answer}  ·  разлика ${off}  ·  ${seconds} с`,
        wins: "ПЕЧЕЛИ",
        bothAnswering: (a: string, b: string) => `${a} и ${b} отговарят…`,
        timeLeft: (seconds: number, opponentDone: boolean) =>
            `${seconds} с  ·  Противникът ${
                opponentDone ? "отговори" : "мисли…"
            }`,
    },

    hud: {
        round: (round: number, rounds: number) => `Рунд ${round}/${rounds}`,
        quit: "Изход",
        regions: "Области",
        shields: "Щитове на столицата",
        out: "отпадна",
        powerUps: "Бонуси",
    },

    gameOver: {
        draw: "Равенство!",
        victory: "Победа!",
        wins: (name: string) => `${name} печели`,
        nobody: "Никой",
        eliminated: "отпадна",
        regions: (n: number) => (n === 1 ? "1 област" : `${n} области`),
        mainMenu: "Главно меню",
        playAgain: "Нова игра",
        backToRoom: "Обратно в стаята",
        pointsEarned: (n: string) => `+${n} точки`,
    },

    controls: {
        mute: "Изключи звука",
        unmute: "Включи звука",
        fullscreen: "Цял екран",
        exitFullscreen: "Изход от цял екран",
    },

    regions: {
        vidin: "Видин",
        montana: "Монтана",
        vratsa: "Враца",
        pleven: "Плевен",
        lovech: "Ловеч",
        "veliko-tarnovo": "Велико Търново",
        ruse: "Русе",
        silistra: "Силистра",
        razgrad: "Разград",
        targovishte: "Търговище",
        shumen: "Шумен",
        dobrich: "Добрич",
        varna: "Варна",
        burgas: "Бургас",
        sliven: "Сливен",
        yambol: "Ямбол",
        "stara-zagora": "Стара Загора",
        gabrovo: "Габрово",
        plovdiv: "Пловдив",
        haskovo: "Хасково",
        kardzhali: "Кърджали",
        smolyan: "Смолян",
        pazardzhik: "Пазарджик",
        blagoevgrad: "Благоевград",
        kyustendil: "Кюстендил",
        pernik: "Перник",
        "sofia-city": "София-град",
        "sofia-province": "Софийска област",
        ...historicRegions("bg"),
        ...unnamedRegions("bulgariaSmall", "областта"),
    },

    eras: {
        worldWar2: {
            players: { neutral: "Местна съпротива" },
            status: {
                selectingYourCapital: "Търси се място за твоя команден пункт…",
                selectingCapital: (name: string) =>
                    `${name} разполага командния си пункт…`,
                yourCapital: (region: string) =>
                    `Твоят команден пункт: ${region}`,
                choseCapital: (name: string, region: string) =>
                    `${name} разполага командния си пункт: ${region}`,
                chooseCapital: "Избери къде да разположиш командния си пункт",
                yourTurn: "Твой ред — избери зона за нападение",
                choosingTarget: (name: string) =>
                    `${name} чака вести от разузнаването…`,
                attacks: (who: Who, region: string) =>
                    who.you
                        ? `Започваш атака срещу ${region}!`
                        : `${who.name} започва атака срещу ${region}!`,
                roundComplete: (round: number) => `Операция ${round} приключи`,
                finalRoundComplete: "Последната операция приключи!",
                gameOver: "Прекратяване на огъня",
                botTakesOver: (name: string) =>
                    `${name} излезе — началник-щабът (бот) поема командването`,
                siegeContinues: (battle: number) =>
                    `Атаката продължава!\nВълна ${battle} срещу командния пункт`,
                tieBreaker: "Никой не отстъпва!\nРешава още един въпрос…",
                holds: (who: Who, region: string) =>
                    `${
                        who.you ? "Удържаш" : `${who.name} удържа`
                    } ${region}!\nАтаката е отблъсната`,
                conquers: (who: Who, region: string) =>
                    `${
                        who.you ? "Превземаш" : `${who.name} превзема`
                    } ${region}!\nОтбраната е пробита`,
                capitalCaptured: (eliminated: Who) =>
                    `Командният пункт падна!\n${
                        eliminated.you
                            ? "Твоята армия капитулира"
                            : `Армията на ${eliminated.name} капитулира`
                    }`,
                wallBreached: "Бункерите са пробити!",
                capitalHit: (n: number) =>
                    `Пряко попадение в командния пункт!\n${
                        n === 1 ? "Остава" : "Остават"
                    } ${shields(n)}`,
            },
            battle: {
                battleFor: (region: string) => `Битката за ${region}`,
                capitalSiege: (battle: number, n: number) =>
                    `Атака срещу командния пункт — вълна ${battle}, ${remain(
                        n
                    )} ${shields(n)}`,
                walled: "Бункери",
                phaseMcq: "Първи удар · Избери отговор",
                phaseNumeric:
                    "Танков двубой · Печели най-близкият отговор, после най-бързият",
                wins: "НАДДЕЛЯВА",
            },
            hud: {
                round: (round: number, rounds: number) =>
                    `Операция ${round}/${rounds}`,
                regions: "Зони",
                shields: "Щитове на командния пункт",
                out: "капитулира",
            },
            gameOver: {
                draw: "Никой не надделя!",
                victory: "Победа!",
                wins: (name: string) => `${name} печели войната`,
                eliminated: "капитулира",
                regions: (n: number) => (n === 1 ? "1 зона" : `${n} зони`),
                playAgain: "Нова операция",
            },
        },
        napoleonic: {
            players: { neutral: "Местно опълчение" },
            status: {
                selectingYourCapital: "Дворът ти избира дворец…",
                selectingCapital: (name: string) => `${name} избира дворец…`,
                yourCapital: (region: string) => `Твоят дворец: ${region}`,
                choseCapital: (name: string, region: string) =>
                    `${name} се настанява в двореца: ${region}`,
                chooseCapital: "Избери къде да бъде дворецът ти",
                yourTurn: "Твой ред — избери провинция за нападение",
                choosingTarget: (name: string) =>
                    `${name} се навежда над картата…`,
                attacks: (who: Who, region: string) =>
                    who.you
                        ? `Пращаш колоните си срещу ${region}!`
                        : `${who.name} праща колоните си срещу ${region}!`,
                roundComplete: (round: number) => `Война ${round} приключи`,
                finalRoundComplete: "Последната война приключи!",
                gameOver: "Мирът е подписан",
                botTakesOver: (name: string) =>
                    `${name} излезе — маршал (бот) поема командването`,
                siegeContinues: (battle: number) =>
                    `Атаката продължава!\nЩурм ${battle} срещу двореца`,
                tieBreaker: "Никоя редица не трепва!\nРешава още един въпрос…",
                holds: (who: Who, region: string) =>
                    `${
                        who.you ? "Удържаш" : `${who.name} удържа`
                    } ${region}!\nКарето устоя`,
                conquers: (who: Who, region: string) =>
                    `${
                        who.you ? "Превземаш" : `${who.name} превзема`
                    } ${region}!\nБарабаните бият за победа`,
                capitalCaptured: (eliminated: Who) =>
                    `Дворецът падна!\n${
                        eliminated.you
                            ? "Заминаваш в изгнание"
                            : `${eliminated.name} заминава в изгнание`
                    }`,
                wallBreached: "Редутът е превзет!",
                capitalHit: (n: number) =>
                    `Гюлета удрят двореца!\n${
                        n === 1 ? "Остава" : "Остават"
                    } ${shields(n)}`,
            },
            battle: {
                battleFor: (region: string) => `Битката за ${region}`,
                capitalSiege: (battle: number, n: number) =>
                    `Атака срещу двореца — щурм ${battle}, ${remain(
                        n
                    )} ${shields(n)}`,
                walled: "Редут",
                phaseMcq: "Първи залп · Избери отговор",
                phaseNumeric:
                    "Кавалерийска атака · Печели най-близкият отговор, после най-бързият",
                wins: "СЛАВА",
            },
            hud: {
                round: (round: number, rounds: number) =>
                    `Война ${round}/${rounds}`,
                regions: "Провинции",
                shields: "Щитове на двореца",
                out: "в изгнание",
            },
            gameOver: {
                draw: "Конгресът не реши нищо!",
                victory: "Слава на победителя!",
                wins: (name: string) => `${name} владее континента`,
                eliminated: "в изгнание",
                regions: (n: number) =>
                    n === 1 ? "1 провинция" : `${n} провинции`,
                playAgain: "Завръщане от изгнание",
            },
        },
        worldWar1: {
            players: { neutral: "Местен гарнизон" },
            status: {
                selectingYourCapital: "Търси се място за твоя щаб…",
                selectingCapital: (name: string) =>
                    `${name} разполага щаба си…`,
                yourCapital: (region: string) => `Твоят щаб: ${region}`,
                choseCapital: (name: string, region: string) =>
                    `${name} разполага щаба си: ${region}`,
                chooseCapital: "Избери къде да разположиш щаба си",
                yourTurn: "Твой ред — избери сектор за нападение",
                choosingTarget: (name: string) =>
                    `${name} разучава щабната карта…`,
                attacks: (who: Who, region: string) =>
                    who.you
                        ? `Вдигаш войниците в атака към ${region}!`
                        : `${who.name} вдига войниците в атака към ${region}!`,
                roundComplete: (round: number) =>
                    `Настъпление ${round} приключи`,
                finalRoundComplete: "Последното настъпление приключи!",
                gameOver: "Оръдията замлъкнаха",
                botTakesOver: (name: string) =>
                    `${name} излезе — офицер (бот) поема командването`,
                siegeContinues: (battle: number) =>
                    `Атаката продължава!\nЩурм ${battle} срещу щаба`,
                tieBreaker: "Затишие в окопите!\nРешава още един въпрос…",
                holds: (who: Who, region: string) =>
                    `${
                        who.you ? "Удържаш" : `${who.name} удържа`
                    } ${region}!\nФронтовата линия устоя`,
                conquers: (who: Who, region: string) =>
                    `${
                        who.you ? "Превземаш" : `${who.name} превзема`
                    } ${region}!\nФронтът се премести`,
                capitalCaptured: (eliminated: Who) =>
                    `Щабът падна!\n${
                        eliminated.you
                            ? "Твоята армия сложи оръжие"
                            : `Армията на ${eliminated.name} сложи оръжие`
                    }`,
                wallBreached: "Окопната линия е пробита!",
                capitalHit: (n: number) =>
                    `Пряко попадение в щаба!\n${
                        n === 1 ? "Остава" : "Остават"
                    } ${shields(n)}`,
            },
            battle: {
                battleFor: (region: string) => `Битката за ${region}`,
                capitalSiege: (battle: number, n: number) =>
                    `Атака срещу щаба — щурм ${battle}, ${remain(n)} ${shields(
                        n
                    )}`,
                walled: "Окопи",
                phaseMcq: "В атака · Избери отговор",
                phaseNumeric:
                    "Артилерийски двубой · Печели най-близкият отговор, после най-бързият",
                wins: "ПРОБИВ",
            },
            hud: {
                round: (round: number, rounds: number) =>
                    `Настъпление ${round}/${rounds}`,
                regions: "Сектори",
                shields: "Щитове на щаба",
                out: "извън строя",
            },
            gameOver: {
                draw: "Безизходица!",
                victory: "Победа!",
                wins: (name: string) => `${name} печели войната`,
                eliminated: "извън строя",
                regions: (n: number) => (n === 1 ? "1 сектор" : `${n} сектора`),
                playAgain: "Нова кампания",
            },
        },
        ancient: {
            players: { neutral: "Местни племена" },
            status: {
                selectingYourCapital: "Оракулът избира твоята цитадела…",
                selectingCapital: (name: string) =>
                    `${name} пита оракула къде да се засели…`,
                yourCapital: (region: string) => `Твоята цитадела: ${region}`,
                choseCapital: (name: string, region: string) =>
                    `${name} основава цитадела: ${region}`,
                chooseCapital: "Избери къде да основеш цитаделата си",
                yourTurn: "Твой ред — избери накъде да поведеш войската",
                choosingTarget: (name: string) => `${name} тълкува поличбите…`,
                attacks: (who: Who, region: string) =>
                    who.you
                        ? `Повеждаш войската към ${region}!`
                        : `${who.name} повежда войска към ${region}!`,
                roundComplete: (round: number) => `Година ${round} приключи`,
                finalRoundComplete: "Последната година на войната приключи!",
                gameOver: "Най-сетне мир",
                botTakesOver: (name: string) =>
                    `${name} излезе — пълководец (бот) поема командването`,
                siegeContinues: (battle: number) =>
                    `Обсадата продължава!\nЩурм ${battle} срещу цитаделата`,
                tieBreaker: "Щит срещу щит!\nРешава още един въпрос…",
                holds: (who: Who, region: string) =>
                    `${
                        who.you ? "Удържаш" : `${who.name} удържа`
                    } ${region}!\nСтената от щитове не се огъна`,
                conquers: (who: Who, region: string) =>
                    `${
                        who.you ? "Превземаш" : `${who.name} превзема`
                    } ${region}!\nНа бойното поле се издига трофей`,
                capitalCaptured: (eliminated: Who) =>
                    `Цитаделата падна!\n${
                        eliminated.you
                            ? "Боговете те изоставиха"
                            : `Боговете изоставиха ${eliminated.name}`
                    }`,
                wallBreached: "Градската стена е пробита!",
                capitalHit: (n: number) =>
                    `Портите поддават!\n${
                        n === 1 ? "Остава" : "Остават"
                    } ${shields(n)}`,
            },
            battle: {
                battleFor: (region: string) => `Битката за ${region}`,
                capitalSiege: (battle: number, n: number) =>
                    `Обсада на цитаделата — щурм ${battle}, ${remain(
                        n
                    )} ${shields(n)}`,
                walled: "Градска стена",
                phaseMcq: "Редиците се сблъскват · Избери отговор",
                phaseNumeric:
                    "Единоборство · Печели най-близкият отговор, после най-бързият",
                wins: "ТРИУМФ",
            },
            hud: {
                round: (round: number, rounds: number) =>
                    `Година ${round}/${rounds}`,
                regions: "Земи",
                shields: "Щитове на цитаделата",
                out: "победен",
            },
            gameOver: {
                draw: "Боговете се колебаят!",
                victory: "Триумф!",
                wins: (name: string) => `${name} носи лавровия венец`,
                eliminated: "победен",
                regions: (n: number) => (n === 1 ? "1 земя" : `${n} земи`),
                playAgain: "Нова война",
            },
        },
        medieval: {
            players: { neutral: "Местен владетел" },
            status: {
                selectingYourCapital: "Търси се място за твоя престол…",
                selectingCapital: (name: string) =>
                    `${name} търси място за престол…`,
                yourCapital: (region: string) => `Твоят престол: ${region}`,
                choseCapital: (name: string, region: string) =>
                    `${name} издига престол: ${region}`,
                chooseCapital: "Избери къде да издигнеш престола си",
                yourTurn: "Твой ред — избери накъде да поведеш войската",
                choosingTarget: (name: string) => `${name} събира войска…`,
                attacks: (who: Who, region: string) =>
                    who.you
                        ? `Тръгваш на поход към ${region}!`
                        : `${who.name} тръгва на поход към ${region}!`,
                roundComplete: (round: number) => `Поход ${round} приключи`,
                finalRoundComplete: "Последният поход приключи!",
                gameOver: "Войната свърши",
                botTakesOver: (name: string) =>
                    `${name} излезе — наместник (бот) поема властта`,
                siegeContinues: (battle: number) =>
                    `Обсадата продължава!\nЩурм ${battle} срещу престола`,
                tieBreaker: "Мечовете се кръстосаха!\nРешава още един въпрос…",
                holds: (who: Who, region: string) =>
                    `${region} устоя!\n${
                        who.you
                            ? "Твоето знаме още се вее"
                            : `${who.name} удържа стените`
                    }`,
                conquers: (who: Who, region: string) =>
                    `${region} падна!\n${
                        who.you
                            ? "Твоето знаме се вее над стените"
                            : `${who.name} издига знаме над стените`
                    }`,
                capitalCaptured: (eliminated: Who) =>
                    `Престолът падна!\n${
                        eliminated.you
                            ? "Твоето царуване свърши"
                            : `Свърши царуването на ${eliminated.name}`
                    }`,
                wallBreached: "Крепостната стена е пробита!",
                capitalHit: (n: number) =>
                    `Портите се цепят!\n${
                        n === 1 ? "Остава" : "Остават"
                    } ${shields(n)}`,
            },
            battle: {
                battleFor: (region: string) => `Битката за ${region}`,
                capitalSiege: (battle: number, n: number) =>
                    `Обсада на престола — щурм ${battle}, ${remain(
                        n
                    )} ${shields(n)}`,
                walled: "Крепостна стена",
                phaseMcq: "Първи сблъсък · Избери отговор",
                phaseNumeric:
                    "Двубой · Печели най-близкият отговор, после най-бързият",
                wins: "ПОБЕДА",
            },
            hud: {
                round: (round: number, rounds: number) =>
                    `Поход ${round}/${rounds}`,
                regions: "Земи",
                shields: "Щитове на престола",
                out: "падна",
            },
            gameOver: {
                draw: "Крехко примирие!",
                victory: "Слава на победителя!",
                wins: (name: string) => `${name} взема короната`,
                eliminated: "без престол",
                regions: (n: number) => (n === 1 ? "1 земя" : `${n} земи`),
                playAgain: "Нов поход",
            },
        },
    },
};
