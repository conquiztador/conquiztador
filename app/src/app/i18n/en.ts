import type {
    AvatarId,
    MapId,
    PowerUpKind,
    PowerUpMode,
    QuestionCategory,
} from "@conquiztador/core";

import type { Board, Period } from "app/services/AccountService";
import { historicRegions } from "./historicRegions";
import { unnamedRegions } from "./unnamedRegions";

/**
 * English UI text. This file defines the shape of `Messages`; every other
 * language must provide the same keys (TypeScript enforces it).
 *
 * Messages that depend on who acts or on a count are functions, so each
 * language can get its own grammar (verb forms, plurals) right.
 */

/** Someone a sentence talks about: the local player ("you") or another. */
export interface Who {
    name: string;
    you: boolean;
}

const plural = (n: number, one: string, many: string) =>
    `${n} ${n === 1 ? one : many}`;

export const en = {
    languageName: "English",
    switchLanguage: "Switch to Bulgarian · Превключи на български",

    menu: {
        title: "Conquiztador",
        tagline: "Conquer the map, one question at a time",
        multiplayer: "Multiplayer",
        multiplayerDetails: "Play with friends in any mode",
        about: "About the game",
    },

    landing: {
        newGame: "New game",
        intro:
            "Pick a region, beat its defender at trivia, and it's yours. Play against bots or up to four friends.",
        seeHow: "See how it works",
        howTitle: "How a turn works",
        target: {
            title: "Choose your target",
            text:
                "Attack any region next to your land. Close in on a rival, or build a wall around what you already hold.",
            alt:
                "The map of Bulgaria split between four players during a match",
        },
        question: {
            title: "Answer to conquer",
            text:
                "You and the defender get the same question. If you're right and they're wrong, the region changes hands.",
            alt: "A battle with a question and four possible answers",
        },
        tieBreaker: {
            title: "Both right? Closest guess wins",
            text:
                "A number decides it: how many, how long, which year. If you're equally close, the faster answer wins.",
            alt: "A tie-breaker question answered on a number pad",
        },
        siegeTitle: "Three shields between you and a capital",
        siegeText:
            "Every win breaks one shield and lets you strike again at once. Take the capital and everything its owner holds becomes yours.",
        modesTitle: "Six ages, twenty-seven maps",
        modesText:
            "The rules stay the same. The map, the look and the battles change.",
        modeAlt: (map: string) => `A match on the map “${map}”`,
        friendsTitle: "Bring your friends",
        friendsText:
            "Open a room for up to five players, set a password if you like, and let bots fill the empty seats.",
        finalTitle: "The map is waiting",
        finalText: "A free account keeps the points you win.",
    },

    /** Game modes and their maps, for the lobby and room settings. */
    modes: {
        mode: "Mode",
        map: "Map",
        names: {
            modern: "Classic",
            medieval: "Medieval",
            ancient: "Ancient",
            napoleonic: "Napoleonic",
            worldWar1: "World War I",
            worldWar2: "World War II",
        },
        /** Buttons in the main menu. */
        titles: {
            modern: "New game",
            medieval: "Medieval mode",
            ancient: "Ancient mode",
            napoleonic: "Napoleonic mode",
            worldWar1: "World War I mode",
            worldWar2: "World War II mode",
        },
        short: {
            modern:
                "Conquer today's world: Bulgaria, Europe, the United States or the whole globe",
            medieval:
                "Fight for historic realms: the Balkans, Europe, the British Isles, Iberia, the Holy Land",
            ancient:
                "Lead the ancient world: the Mediterranean, Greece, the Near East, the Punic Wars, Gaul",
            napoleonic:
                "March with the Grande Armée or against it: Europe, Germany, Italy, Spain",
            worldWar1:
                "Command a front of 1914–1918: Europe, the Western Front, the Balkans, the Middle East",
            worldWar2:
                "Plan the operations of 1939–1945: Europe, the Eastern Front, North Africa, the Pacific",
        },
        details: {
            modern:
                "Today's provinces, states and countries. Dashed lines are sea routes you can attack across.",
            medieval:
                "Historic realms, thrones and sieges. The rules are the same: answer to conquer, and hold the most realms at the end. Dashed lines are sea routes you can attack across.",
            ancient:
                "City-states, legions and empires of antiquity. The rules are the same: answer to conquer, and hold the most lands at the end. Dashed lines are sea routes you can attack across.",
            napoleonic:
                "Muskets, cuirassiers and cannon smoke. The rules are the same: answer to conquer, and hold the most provinces at the end. Dashed lines are sea routes you can attack across.",
            worldWar1:
                "Trenches, field guns and the first tanks and aircraft. The rules are the same: answer to conquer, and hold the most sectors at the end. Dashed lines are sea routes you can attack across.",
            worldWar2:
                "Tank columns, air raids and landings from the sea. The rules are the same: answer to conquer, and hold the most zones at the end. Dashed lines are sea routes you can attack across.",
        },
        maps: {
            bulgaria: "Bulgaria",
            bulgariaSmall: "Small Bulgaria",
            world: "The world",
            europeToday: "Europe today",
            unitedStates: "United States",
            balkans: "The Balkans",
            europe: "Europe",
            britishIsles: "British Isles",
            iberia: "Iberia",
            holyLand: "Holy Land",
            mediterranean: "Mediterranean",
            greece: "Greek world",
            nearEast: "Balkans & Near East",
            punicWars: "Punic Wars",
            gaul: "Gaul",
            europe1812: "Europe 1812",
            centralEurope: "Central Europe",
            italy1796: "Italy 1796",
            peninsularWar: "Peninsular War",
            europe1914: "Europe 1914",
            westernFront: "Western Front",
            balkanFront: "Balkan Front",
            ottomanFronts: "Middle East",
            europe1939: "Europe 1939",
            easternFront: "Eastern Front",
            northAfrica: "North Africa",
            pacific: "Asia & the Pacific",
        } as Record<MapId, string>,
        mapDetails: {
            bulgaria: (n: number) => `${n} provinces.`,
            bulgariaSmall: (n: number) =>
                `${n} large regions, for a quicker match.`,
            world: (n: number) =>
                `${n} countries and regions on six continents, from Alaska to New Zealand.`,
            europeToday: (n: number) =>
                `${n} countries, from Ireland and Portugal to Russia and Turkey.`,
            unitedStates: (n: number) =>
                `${n} states, from California to Maine, with the smallest joined to their neighbours.`,
            balkans: (n: number) =>
                `${n} lands of tsars, despots and emperors, from Croatia to Constantinople.`,
            europe: (n: number) =>
                `${n} kingdoms and empires, from Portugal to the steppes of Cumania.`,
            britishIsles: (n: number) =>
                `${n} Saxon, Welsh, Gaelic and Norse realms, with the Irish Sea to cross.`,
            iberia: (n: number) =>
                `${n} Christian kingdoms and Moorish taifas, from Galicia to Granada.`,
            holyLand: (n: number) =>
                `${n} crusader fiefs, emirates and cities, from Edessa and Antioch to Jerusalem and Cairo.`,
            mediterranean: (n: number) =>
                `${n} provinces and neighbours of Rome, from Lusitania to Mesopotamia.`,
            greece: (n: number) =>
                `${n} city-states, islands and kingdoms around the Aegean, from Corcyra to Lydia.`,
            nearEast: (n: number) =>
                `${n} lands of Thracians, Greeks, Egyptians and Persians, from Illyria to Parthia.`,
            punicWars: (n: number) =>
                `${n} cities and peoples caught between Rome and Carthage, from Gades to Syracuse.`,
            gaul: (n: number) =>
                `${n} tribes of Gaul and their neighbours, from the Aquitani to the Britons and the Suebi.`,
            europe1812: (n: number) =>
                `${n} lands of Napoleon, his allies and his enemies, from Lisbon to Moscow.`,
            centralEurope: (n: number) =>
                `${n} provinces and battlefields, from Waterloo through Jena and Austerlitz to Friedland.`,
            italy1796: (n: number) =>
                `${n} cities and battlefields of Bonaparte's first campaigns, from Montenotte and Lodi to Sicily.`,
            peninsularWar: (n: number) =>
                `${n} provinces and fortresses, from Lisbon and Cádiz to Zaragoza and Toulouse.`,
            europe1914: (n: number) =>
                `${n} lands of the empires and their neighbours, from Ireland to Anatolia.`,
            westernFront: (n: number) =>
                `${n} sectors around the trench line, from Flanders through the Somme and Verdun to the Vosges.`,
            balkanFront: (n: number) =>
                `${n} sectors from Belgrade and Bucharest to Doiran, Thessalonica and Gallipoli.`,
            ottomanFronts: (n: number) =>
                `${n} sectors from Gallipoli and the Caucasus to Sinai, Baghdad and the Hejaz.`,
            europe1939: (n: number) =>
                `${n} lands on the eve of war, from Ireland to Moscow.`,
            easternFront: (n: number) =>
                `${n} sectors, from Leningrad and Moscow to Stalingrad, the Caucasus and Budapest.`,
            northAfrica: (n: number) =>
                `${n} sectors around the Mediterranean, from Casablanca through Tobruk to El Alamein and Rome.`,
            pacific: (n: number) =>
                `${n} islands, ports and provinces, from Manchuria to Singapore and Guadalcanal.`,
        } as Record<MapId, (n: number) => string>,
    },

    account: {
        login: "Log in",
        register: "Create account",
        logout: "Log out",
        email: "Email",
        password: "Password",
        username: "Player name (optional)",
        haveAccount: "Already have an account? Log in",
        noAccount: "New here? Create an account",
        loginFailed: "Wrong email or password.",
        tooManyLogins: "Too many attempts. Wait a minute and try again.",
        emailProblem: "That email is invalid or already registered.",
        usernameProblem: "That player name is taken or invalid.",
        passwordProblem:
            "Choose a stronger password: at least 8 characters, not only digits, not a common one or like your email.",
        serverUnreachable: "Can't reach the server. Try again later.",
        loggedInAs: (name: string) => `Logged in as ${name}`,
        points: (n: string) => `${n} points`,
        back: "Back",
        repeatPassword: "Repeat password",
        passwordMismatch: "The passwords don't match.",
        checkEmail: (email: string) =>
            `We sent a link to ${email}. Open it to confirm your account.`,
        unconfirmed:
            "Confirm your email first. Check your inbox for the link we sent.",
        confirmed: "Your email is confirmed. You can log in now.",
        confirmFailed:
            "That link is invalid or already used. Log in to get a new one if you still need it.",
        forgotPassword: "Forgot your password?",
        resetPassword: "Reset password",
        sendLink: "Email me a link",
        resetSent: "If that email has an account, we sent it a link.",
        newPassword: "New password",
        changePassword: "Change password",
        passwordChanged: "Password changed. You can log in now.",
        resetFailed: "That link is invalid or has expired. Ask for a new one.",
        newLink: "Get a new link",
        backToLogin: "Back to log in",
    },

    /** The settings page. */
    profile: {
        title: "Settings",
        avatar: "Avatar",
        avatars: {
            knight: "Knight",
            king: "King",
            queen: "Queen",
            hoplite: "Hoplite",
            centurion: "Centurion",
            khan: "Khan",
            grenadier: "Grenadier",
            admiral: "Admiral",
            pilot: "Pilot",
            commando: "Commando",
            lion: "Lion",
            owl: "Owl",
        } as Record<AvatarId, string>,
        noAvatar: "First letter of your name",
        currentPassword: "Current password",
        wrongPassword: "That isn't your current password.",
        passwordChanged:
            "Password changed. Your other devices have to log in again.",
        deleteAccount: "Delete account",
        deleteWarning:
            "Your account, points and leaderboard results are deleted for good. This can't be undone.",
        deleteForever: "Delete my account",
        deleted: "Your account was deleted.",
        loginExpired: "You've been logged out. Log in again.",
    },

    leaderboard: {
        title: "Leaderboards",
        board: "Ranked by",
        boards: {
            wins: "Games won",
            points: "Total points",
            capitals: "Capitals captured",
            answers: "Correct answers",
        } as Record<Board, string>,
        period: "Period",
        periods: {
            today: "Today",
            week: "This week",
            month: "This month",
            year: "Last 12 months",
        } as Record<Period, string>,
        onlyHumans: "Only matches against other players count.",
        none: "Nobody is on this leaderboard yet.",
        retry: "Try again",
        loading: "Loading…",
    },

    chat: {
        title: "Chat",
        placeholder: "Write a message",
        send: "Send",
        empty: "No messages yet.",
        tooFast: "You're writing too fast. Wait a few seconds.",
        close: "Close chat",
        open: (unread: number) =>
            unread
                ? `Chat, ${plural(unread, "new message", "new messages")}`
                : "Chat",
    },

    rooms: {
        title: "Rooms",
        create: "Create room",
        none: "No rooms yet. Create one!",
        join: "Join",
        full: "Full",
        locked: "Locked",
        playing: "Playing",
        byAuthor: (name: string) => `by ${name}`,
        seats: (filled: number, total: number) => `${filled}/${total}`,
        rounds: (n: number) => `${n} rounds`,
        protected: "Password protected",
        name: "Room name",
        defaultName: (player: string) => `${player}'s room`,
        passwordOptional: "Password (optional)",
        enterPassword: "This room needs a password",
        cancel: "Cancel",
        connecting: "Connecting…",
        disconnected: "Lost connection to the game server.",
        reconnect: "Reconnect",
        gone: "You're no longer in that room or match.",
        replaced: "You opened the game in another window.",
        reconnecting: "Connection lost — reconnecting…",
        startingSolo: "Starting your match…",
        // Room screen
        settings: "Settings",
        language: "Question language",
        languages: { en: "English", bg: "Bulgarian" } as Record<string, string>,
        seatCount: "Seats",
        roundsLabel: "Rounds",
        placement: "Starting capital",
        seat: (n: number) => `Seat ${n}`,
        open: "Open",
        waitingForPlayer: "Waiting for a player…",
        bot: "Bot",
        author: "Host",
        you: "you",
        leave: "Leave",
        lock: "Lock & start",
        unlock: "Cancel",
        needAllSeats: "Fill every seat to start.",
        waitingForHost: "Waiting for the host to start…",
        startsIn: (seconds: number) => `Starting in ${seconds}…`,
        starting: "The match is starting!",
        removed: "The host gave your seat to a bot.",
        closed: "The room was closed.",
        errors: {
            room_not_found: "That room no longer exists.",
            wrong_password: "Wrong password.",
            too_many_attempts:
                "Too many wrong passwords. Wait a minute and try again.",
            room_full: "That room is full.",
            room_locked: "That room is locked.",
            already_in_room: "Leave your current room first.",
            not_in_room: "You're not in a room.",
            not_author: "Only the host can do that.",
            invalid: "That isn't possible right now.",
            not_your_turn: "It's not your turn.",
            no_questions: "There are no questions in that language yet.",
            internal: "Something went wrong on the server.",
        } as Record<string, string>,
    },

    lobby: {
        title: "New conquest",
        opponents: "Opponents",
        difficulty: "Bot difficulty",
        easy: "Easy",
        medium: "Medium",
        hard: "Hard",
        rounds: "Rounds",
        short: (n: number) => `Short · ${n}`,
        standard: (n: number) => `Standard · ${n}`,
        long: (n: number) => `Long · ${n}`,
        startingCapital: "Starting capital",
        choose: "Choose",
        random: "Random",
        start: "Start",
        back: "Back",
    },

    /** Match settings shared by the lobby and room settings. */
    settings: {
        custom: "Custom",
        roundsRange: (min: number, max: number) =>
            `Enter a whole number from ${min} to ${max}.`,
        powerUps: "Power-ups",
        powerUpKinds: "Power-ups in play",
        needKind: "Choose at least one power-up.",
        category: "Questions",
        categories: {
            any: "All topics",
            history: "History",
            geography: "Geography",
            science: "Science",
            nature: "Nature",
            culture: "Culture",
            entertainment: "Entertainment",
            sports: "Sports",
            literature: "Literature",
        } as Record<QuestionCategory, string>,
        neutralForces: "Neutral forces",
        on: "On",
        off: "Off",
        neutralsOn: "Free regions fight back: answer to take them.",
        neutralsOff:
            "Take turns claiming neighbouring regions before the first round. Any left over are taken without a fight.",
        noNeutrals: "No neutral forces",
    },

    powerUps: {
        names: {
            fiftyFifty: "50/50",
            rangeFinder: "Range Finder",
            fortify: "Fortify",
            extraTime: "Extra Time",
            scout: "Scout",
        } as Record<PowerUpKind, string>,
        /** What each power-up does, for tooltips and settings. */
        descriptions: {
            fiftyFifty: "Hides two wrong answers.",
            rangeFinder: "Shows a range around the tie-breaker answer.",
            fortify: "Builds a wall around one of your regions.",
            extraTime: "Adds 5 seconds to your timer.",
            scout: "Shows the category of your next question.",
        } as Record<PowerUpKind, string>,
        modes: {
            none: "No power-ups",
            oneEach: "One of each",
            random: "Random",
            reward: "Reward",
            catchUp: "Catch-up",
        } as Record<PowerUpMode, string>,
        modeHints: {
            none: "No power-ups in this match.",
            oneEach: "Everyone starts with one of each power-up in play.",
            random: "Everyone starts with 3 random power-ups.",
            reward:
                "Earn one for every 3rd correct answer and every 2nd region you take.",
            catchUp:
                "Players who fall behind get one for every 2nd wrong answer and every region they lose.",
        } as Record<PowerUpMode, string>,
        used: (who: Who, name: string) =>
            who.you ? `You used ${name}` : `${who.name} used ${name}`,
        earned: (who: Who, name: string) =>
            who.you ? `You earned ${name}!` : `${who.name} earned ${name}`,
        /** A power-up's name with "a"/"an", as in "earned a Scout". */
        aName: {
            fiftyFifty: "a 50/50",
            rangeFinder: "a Range Finder",
            fortify: "a Fortify",
            extraTime: "an Extra Time",
            scout: "a Scout",
        } as Record<PowerUpKind, string>,
        chooseFortify: "Choose one of your regions to fortify",
        cancel: "Cancel",
        between: (min: string, max: string) =>
            `The answer is between ${min} and ${max}`,
        scouted: (category: string) => `Next question: ${category}`,
        noCategory: "no category",
        charges: (name: string, n: number) => `${name}: ${n}`,
        rejected: (reason: string) => `Power-up not used: ${reason}`,
    },

    players: {
        you: "You",
        neutral: "Neutral",
        bots: {
            Asparuh: "Asparuh",
            Krum: "Krum",
            Simeon: "Simeon",
            Samuil: "Samuil",
        } as Record<string, string>,
    },

    status: {
        selectingYourCapital: "Selecting your capital…",
        selectingCapital: (name: string) => `${name} is selecting a capital…`,
        yourCapital: (region: string) => `Your capital: ${region}`,
        choseCapital: (name: string, region: string) =>
            `${name} chose ${region}`,
        chooseCapital: "Choose your capital",
        chooseClaim: "Your turn — claim a region",
        claiming: (name: string) => `${name} is claiming a region…`,
        claimed: (who: Who, region: string) =>
            who.you ? `You claim ${region}` : `${who.name} claims ${region}`,
        yourTurn: "Your turn — choose a region to attack",
        choosingTarget: (name: string) => `${name} is choosing a target…`,
        attacks: (who: Who, region: string) =>
            who.you
                ? `You attack ${region}!`
                : `${who.name} attacks ${region}!`,
        roundComplete: (round: number) => `Round ${round} complete`,
        finalRoundComplete: "Final round complete!",
        gameOver: "Game over",
        botTakesOver: (name: string) => `${name} left — a bot plays on`,
        secondsLeft: (n: number) => `${n}s`,
        siegeContinues: (battle: number) =>
            `Siege continues!\nBattle ${battle} for the capital`,
        tieBreaker: "Both correct!\nTie-breaker…",
        holds: (who: Who, region: string) =>
            who.you ? `You hold ${region}!` : `${who.name} holds ${region}!`,
        conquers: (who: Who, region: string) =>
            who.you
                ? `You conquer ${region}!`
                : `${who.name} conquers ${region}!`,
        capitalCaptured: (eliminated: Who) =>
            `Capital captured!\n${
                eliminated.you
                    ? "You are eliminated"
                    : `${eliminated.name} is eliminated`
            }`,
        wallBreached: "The wall is breached!",
        capitalHit: (shields: number) =>
            `Capital hit! ${plural(shields, "shield", "shields")} left`,
    },

    battle: {
        battleFor: (region: string) => `Battle for ${region}`,
        capitalSiege: (battle: number, shields: number) =>
            `Capital siege — battle ${battle}, ${plural(
                shields,
                "shield",
                "shields"
            )} left`,
        walled: "Walled",
        phaseMcq: "Phase 1 · Multiple choice",
        phaseNumeric:
            "Phase 2 · Tie-breaker: closest answer wins, then fastest",
        noAnswer: "No answer",
        correct: "Correct",
        wrong: "Wrong",
        yourAnswer: "Your answer",
        submit: "Submit",
        lockedIn: "Locked in",
        delete: "Delete",
        correctAnswer: (value: string) => `Correct answer: ${value}`,
        answerDetail: (answer: string, off: string, seconds: string) =>
            `Answer ${answer}  ·  off by ${off}  ·  ${seconds}s`,
        wins: "WINS",
        bothAnswering: (a: string, b: string) => `${a} and ${b} are answering…`,
        timeLeft: (seconds: number, opponentDone: boolean) =>
            `${seconds}s left  ·  Opponent ${
                opponentDone ? "has answered" : "is thinking…"
            }`,
    },

    hud: {
        round: (round: number, rounds: number) => `Round ${round}/${rounds}`,
        quit: "Quit",
        regions: "Regions",
        shields: "Capital shields",
        out: "out",
        powerUps: "Power-ups",
    },

    gameOver: {
        draw: "It's a draw!",
        victory: "Victory!",
        wins: (name: string) => `${name} wins`,
        nobody: "Nobody",
        eliminated: "eliminated",
        regions: (n: number) => plural(n, "region", "regions"),
        mainMenu: "Main menu",
        playAgain: "Play again",
        backToRoom: "Back to the room",
        pointsEarned: (n: string) => `+${n} points`,
    },

    controls: {
        mute: "Mute",
        unmute: "Unmute",
        fullscreen: "Fullscreen",
        exitFullscreen: "Exit fullscreen",
    },

    regions: {
        vidin: "Vidin",
        montana: "Montana",
        vratsa: "Vratsa",
        pleven: "Pleven",
        lovech: "Lovech",
        "veliko-tarnovo": "Veliko Tarnovo",
        ruse: "Ruse",
        silistra: "Silistra",
        razgrad: "Razgrad",
        targovishte: "Targovishte",
        shumen: "Shumen",
        dobrich: "Dobrich",
        varna: "Varna",
        burgas: "Burgas",
        sliven: "Sliven",
        yambol: "Yambol",
        "stara-zagora": "Stara Zagora",
        gabrovo: "Gabrovo",
        plovdiv: "Plovdiv",
        haskovo: "Haskovo",
        kardzhali: "Kardzhali",
        smolyan: "Smolyan",
        pazardzhik: "Pazardzhik",
        blagoevgrad: "Blagoevgrad",
        kyustendil: "Kyustendil",
        pernik: "Pernik",
        "sofia-city": "Sofia City",
        "sofia-province": "Sofia Province",
        ...historicRegions("en"),
        ...unnamedRegions("bulgariaSmall", "the region"),
    } as Record<string, string>,

    /** Replaces the messages above while playing in a historic mode. */
    eras: {
        worldWar2: {
            players: { neutral: "Local resistance" },
            status: {
                selectingYourCapital: "Finding a place for your command post…",
                selectingCapital: (name: string) =>
                    `${name} is setting up a command post…`,
                yourCapital: (region: string) => `Your command post: ${region}`,
                choseCapital: (name: string, region: string) =>
                    `${name} sets up a command post in ${region}`,
                chooseCapital: "Choose where to set up your command post",
                yourTurn: "Your turn — choose a zone to attack",
                choosingTarget: (name: string) =>
                    `${name} waits for reconnaissance…`,
                attacks: (who: Who, region: string) =>
                    who.you
                        ? `You launch an attack on ${region}!`
                        : `${who.name} launches an attack on ${region}!`,
                roundComplete: (round: number) => `Operation ${round} is over`,
                finalRoundComplete: "The last operation is over!",
                gameOver: "Cease-fire",
                botTakesOver: (name: string) =>
                    `${name} left — the chief of staff (bot) takes command`,
                siegeContinues: (battle: number) =>
                    `The attack goes on!\nWave ${battle} against the command post`,
                tieBreaker:
                    "Neither side gives way!\nOne more question decides…",
                holds: (who: Who, region: string) =>
                    `${
                        who.you ? "You hold" : `${who.name} holds`
                    } ${region}!\nThe attack was beaten back`,
                conquers: (who: Who, region: string) =>
                    `${
                        who.you ? "You take" : `${who.name} takes`
                    } ${region}!\nThe defences are broken`,
                capitalCaptured: (eliminated: Who) =>
                    `The command post has fallen!\n${
                        eliminated.you
                            ? "Your army surrenders"
                            : `The army of ${eliminated.name} surrenders`
                    }`,
                wallBreached: "The bunkers are breached!",
                capitalHit: (shields: number) =>
                    `Direct hit on the command post!\n${plural(
                        shields,
                        "shield",
                        "shields"
                    )} left`,
            },
            battle: {
                battleFor: (region: string) => `The battle for ${region}`,
                capitalSiege: (battle: number, shields: number) =>
                    `Attack on the command post — wave ${battle}, ${plural(
                        shields,
                        "shield",
                        "shields"
                    )} left`,
                walled: "Bunkers",
                phaseMcq: "First strike · Choose your answer",
                phaseNumeric:
                    "Tank duel · The closest answer wins, then the fastest",
                wins: "PREVAILS",
            },
            hud: {
                round: (round: number, rounds: number) =>
                    `Operation ${round}/${rounds}`,
                regions: "Zones",
                shields: "Shields of the command post",
                out: "surrendered",
            },
            gameOver: {
                draw: "No side prevailed!",
                victory: "Victory!",
                wins: (name: string) => `${name} wins the war`,
                eliminated: "surrendered",
                regions: (n: number) => plural(n, "zone", "zones"),
                playAgain: "New operation",
            },
        },
        napoleonic: {
            players: { neutral: "Local militia" },
            status: {
                selectingYourCapital: "Your court is choosing a palace…",
                selectingCapital: (name: string) =>
                    `${name} is choosing a palace…`,
                yourCapital: (region: string) => `Your palace: ${region}`,
                choseCapital: (name: string, region: string) =>
                    `${name} holds court in ${region}`,
                chooseCapital: "Choose where to hold court",
                yourTurn: "Your turn — choose a province to march on",
                choosingTarget: (name: string) =>
                    `${name} bends over the campaign map…`,
                attacks: (who: Who, region: string) =>
                    who.you
                        ? `You send your columns against ${region}!`
                        : `${who.name} sends columns against ${region}!`,
                roundComplete: (round: number) => `War ${round} is over`,
                finalRoundComplete: "The last war is over!",
                gameOver: "Peace is signed",
                botTakesOver: (name: string) =>
                    `${name} left — a marshal (bot) takes command`,
                siegeContinues: (battle: number) =>
                    `The attack goes on!\nAssault ${battle} on the palace`,
                tieBreaker: "Neither line wavers!\nOne more question decides…",
                holds: (who: Who, region: string) =>
                    `${
                        who.you ? "You hold" : `${who.name} holds`
                    } ${region}!\nThe square did not break`,
                conquers: (who: Who, region: string) =>
                    `${
                        who.you ? "You take" : `${who.name} takes`
                    } ${region}!\nThe drums beat the victory`,
                capitalCaptured: (eliminated: Who) =>
                    `The palace has fallen!\n${
                        eliminated.you
                            ? "You go into exile"
                            : `${eliminated.name} goes into exile`
                    }`,
                wallBreached: "The redoubt is taken!",
                capitalHit: (shields: number) =>
                    `Cannonballs hit the palace!\n${plural(
                        shields,
                        "shield",
                        "shields"
                    )} left`,
            },
            battle: {
                battleFor: (region: string) => `The battle for ${region}`,
                capitalSiege: (battle: number, shields: number) =>
                    `Attack on the palace — assault ${battle}, ${plural(
                        shields,
                        "shield",
                        "shields"
                    )} left`,
                walled: "Redoubt",
                phaseMcq: "First volley · Choose your answer",
                phaseNumeric:
                    "Cavalry charge · The closest answer wins, then the fastest",
                wins: "GLORIOUS",
            },
            hud: {
                round: (round: number, rounds: number) =>
                    `War ${round}/${rounds}`,
                regions: "Provinces",
                shields: "Shields of the palace",
                out: "exiled",
            },
            gameOver: {
                draw: "The congress decides nothing!",
                victory: "Glory to the victor!",
                wins: (name: string) => `${name} rules the continent`,
                eliminated: "exiled",
                regions: (n: number) => plural(n, "province", "provinces"),
                playAgain: "Return from exile",
            },
        },
        worldWar1: {
            players: { neutral: "Local garrison" },
            status: {
                selectingYourCapital: "Finding a place for your headquarters…",
                selectingCapital: (name: string) =>
                    `${name} is setting up headquarters…`,
                yourCapital: (region: string) => `Your headquarters: ${region}`,
                choseCapital: (name: string, region: string) =>
                    `${name} sets up headquarters in ${region}`,
                chooseCapital: "Choose where to set up headquarters",
                yourTurn: "Your turn — choose a sector to attack",
                choosingTarget: (name: string) =>
                    `${name} studies the staff map…`,
                attacks: (who: Who, region: string) =>
                    who.you
                        ? `You go over the top at ${region}!`
                        : `${who.name} goes over the top at ${region}!`,
                roundComplete: (round: number) => `Offensive ${round} is over`,
                finalRoundComplete: "The last offensive is over!",
                gameOver: "The guns fall silent",
                botTakesOver: (name: string) =>
                    `${name} left — an officer (bot) takes command`,
                siegeContinues: (battle: number) =>
                    `The attack goes on!\nAssault ${battle} on headquarters`,
                tieBreaker:
                    "Stalemate in the trenches!\nOne more question decides…",
                holds: (who: Who, region: string) =>
                    `${
                        who.you ? "You hold" : `${who.name} holds`
                    } ${region}!\nThe line did not break`,
                conquers: (who: Who, region: string) =>
                    `${
                        who.you ? "You take" : `${who.name} takes`
                    } ${region}!\nThe front has moved`,
                capitalCaptured: (eliminated: Who) =>
                    `Headquarters has fallen!\n${
                        eliminated.you
                            ? "Your army lays down its arms"
                            : `The army of ${eliminated.name} lays down its arms`
                    }`,
                wallBreached: "The trench line is broken!",
                capitalHit: (shields: number) =>
                    `Direct hit on headquarters!\n${plural(
                        shields,
                        "shield",
                        "shields"
                    )} left`,
            },
            battle: {
                battleFor: (region: string) => `The battle for ${region}`,
                capitalSiege: (battle: number, shields: number) =>
                    `Attack on headquarters — assault ${battle}, ${plural(
                        shields,
                        "shield",
                        "shields"
                    )} left`,
                walled: "Trenches",
                phaseMcq: "Over the top · Choose your answer",
                phaseNumeric:
                    "Artillery duel · The closest answer wins, then the fastest",
                wins: "BREAKTHROUGH",
            },
            hud: {
                round: (round: number, rounds: number) =>
                    `Offensive ${round}/${rounds}`,
                regions: "Sectors",
                shields: "Shields of headquarters",
                out: "surrendered",
            },
            gameOver: {
                draw: "Stalemate!",
                victory: "Victory!",
                wins: (name: string) => `${name} wins the war`,
                eliminated: "surrendered",
                regions: (n: number) => plural(n, "sector", "sectors"),
                playAgain: "New campaign",
            },
        },
        ancient: {
            players: { neutral: "Local tribes" },
            status: {
                selectingYourCapital: "The oracle is choosing your citadel…",
                selectingCapital: (name: string) =>
                    `${name} asks the oracle where to settle…`,
                yourCapital: (region: string) => `Your citadel: ${region}`,
                choseCapital: (name: string, region: string) =>
                    `${name} founds a citadel in ${region}`,
                chooseCapital: "Choose where to found your citadel",
                yourTurn: "Your turn — choose a land to march on",
                choosingTarget: (name: string) => `${name} reads the omens…`,
                attacks: (who: Who, region: string) =>
                    who.you
                        ? `You lead your army to ${region}!`
                        : `${who.name} leads an army to ${region}!`,
                roundComplete: (round: number) => `Year ${round} is over`,
                finalRoundComplete: "The last year of war is over!",
                gameOver: "Peace at last",
                botTakesOver: (name: string) =>
                    `${name} left — a general (bot) takes command`,
                siegeContinues: (battle: number) =>
                    `The siege goes on!\nAssault ${battle} on the citadel`,
                tieBreaker:
                    "Shield against shield!\nOne more question decides…",
                holds: (who: Who, region: string) =>
                    `${
                        who.you ? "You hold" : `${who.name} holds`
                    } ${region}!\nThe shield wall did not break`,
                conquers: (who: Who, region: string) =>
                    `${
                        who.you ? "You take" : `${who.name} takes`
                    } ${region}!\nA trophy rises on the battlefield`,
                capitalCaptured: (eliminated: Who) =>
                    `The citadel has fallen!\n${
                        eliminated.you
                            ? "The gods have left you"
                            : `The gods have left ${eliminated.name}`
                    }`,
                wallBreached: "The city walls are breached!",
                capitalHit: (shields: number) =>
                    `The gates give way!\n${plural(
                        shields,
                        "shield",
                        "shields"
                    )} left`,
            },
            battle: {
                battleFor: (region: string) => `The battle for ${region}`,
                capitalSiege: (battle: number, shields: number) =>
                    `Siege of the citadel — assault ${battle}, ${plural(
                        shields,
                        "shield",
                        "shields"
                    )} left`,
                walled: "City walls",
                phaseMcq: "The lines meet · Choose your answer",
                phaseNumeric:
                    "Single combat · The closest answer wins, then the fastest",
                wins: "TRIUMPHANT",
            },
            hud: {
                round: (round: number, rounds: number) =>
                    `Year ${round}/${rounds}`,
                regions: "Lands",
                shields: "Shields of the citadel",
                out: "defeated",
            },
            gameOver: {
                draw: "The gods are undecided!",
                victory: "Triumph!",
                wins: (name: string) => `${name} wears the laurels`,
                eliminated: "conquered",
                regions: (n: number) => plural(n, "land", "lands"),
                playAgain: "Another war",
            },
        },
        medieval: {
            players: { neutral: "Local lord" },
            status: {
                selectingYourCapital: "A seat for your throne is being chosen…",
                selectingCapital: (name: string) =>
                    `${name} seeks a seat for the throne…`,
                yourCapital: (region: string) =>
                    `Your throne stands in ${region}`,
                choseCapital: (name: string, region: string) =>
                    `${name} raises a throne in ${region}`,
                chooseCapital: "Choose where to raise your throne",
                yourTurn: "Your turn — choose a realm to march on",
                choosingTarget: (name: string) => `${name} musters an army…`,
                attacks: (who: Who, region: string) =>
                    who.you
                        ? `You march on ${region}!`
                        : `${who.name} marches on ${region}!`,
                roundComplete: (round: number) => `Campaign ${round} is over`,
                finalRoundComplete: "The last campaign is over!",
                gameOver: "The war is over",
                botTakesOver: (name: string) =>
                    `${name} left — a steward (bot) rules on`,
                siegeContinues: (battle: number) =>
                    `The siege goes on!\nAssault ${battle} on the throne`,
                tieBreaker: "Swords locked!\nOne more question decides…",
                holds: (who: Who, region: string) =>
                    `${region} stands!\n${
                        who.you
                            ? "Your banner still flies"
                            : `${who.name} holds the walls`
                    }`,
                conquers: (who: Who, region: string) =>
                    `${region} has fallen!\n${
                        who.you
                            ? "Your banner flies over it"
                            : `${who.name} raises a banner over it`
                    }`,
                capitalCaptured: (eliminated: Who) =>
                    `The throne has fallen!\n${
                        eliminated.you
                            ? "Your reign is over"
                            : `The reign of ${eliminated.name} is over`
                    }`,
                wallBreached: "The ramparts are breached!",
                capitalHit: (shields: number) =>
                    `The gates splinter!\n${plural(
                        shields,
                        "shield",
                        "shields"
                    )} left`,
            },
            battle: {
                battleFor: (region: string) => `The battle for ${region}`,
                capitalSiege: (battle: number, shields: number) =>
                    `Siege of the throne — assault ${battle}, ${plural(
                        shields,
                        "shield",
                        "shields"
                    )} left`,
                walled: "Ramparts",
                phaseMcq: "First clash · Choose your answer",
                phaseNumeric:
                    "Duel · The closest answer wins, then the fastest",
                wins: "VICTORIOUS",
            },
            hud: {
                round: (round: number, rounds: number) =>
                    `Campaign ${round}/${rounds}`,
                regions: "Realms",
                shields: "Shields of the throne",
                out: "fallen",
            },
            gameOver: {
                draw: "An uneasy truce!",
                victory: "Hail the conqueror!",
                wins: (name: string) => `${name} takes the crown`,
                eliminated: "dethroned",
                regions: (n: number) => plural(n, "realm", "realms"),
                playAgain: "March again",
            },
        },
    },
};

export type Messages = typeof en;
