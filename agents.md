# AGENTS.md — Conquiztador Development Guide

## 1. Project Overview

**Conquiztador** is a turn-based, trivia-driven territory conquest game inspired by classic map-control trivia games. Players compete to conquer regions on a map (**Bulgaria**, divided into its 28 provinces/oblasts, or a historic map, §2.9) by answering multiple-choice and numerical estimation trivia questions.

- **Game Modes:** Single-Player (vs. AI Bots) and Multiplayer (2 to 5 players in a room, any mix of humans and bots — see §2.6).
- **Match Formats:** Configurable round limits (e.g., Short: 3 rounds, Standard: 5 rounds, Long: 7 rounds).
- **Primary Objective:** Control the highest number of territories (or highest total score/points) at the end of the final round, OR eliminate opponents by capturing their Capitals.
- **Languages:** English and Bulgarian. UI text follows each player's chosen language; questions come from a separate pool per language (an English player only gets English questions).
- **Accounts & Points:** Players earn points during matches (§2.7). Points are saved to the player's account to be spent on purchases later.

---

## 2. Core Game Rules & Mechanics

### 2.1 Setup & Initialization

1. **Lobby Configuration:**
   - Select Game Mode (Single-Player / Multiplayer). Multiplayer setup happens in a room (§2.6).
   - Select the map, which also decides the mode: classic, medieval, ancient, Napoleonic, World War I or World War II (§2.9).
   - Select Player Count (2–5 participants).
   - Select Match Length (presets 3, 5, 7, or any custom whole number from 1 to 15).
   - Select power-ups: supply mode and which kinds are in play (§2.5).
   - Select Starting Placement Mode: **Random** or **Draft/Selected** (players pick their starting Capital region in turn order).
   - Select the **question category**: any, or one of the eight top categories (§3.6).
   - Select **neutral forces**: on (default) or off.
   - Capitals may not border each other: at least one region must separate any two capitals.
2. **Map Data:**
   - The map consists of interconnected nodes (regions/oblasts).
   - Each region must define an adjacency list (`neighbors: string[]`) to validate legal attacks.
   - Each player starts with **1 Capital territory** (3 HP/shields). All other territories start as **Neutral/Unoccupied** (1 HP).
3. **Neutral forces off:**
   - After every capital is placed, players claim one free region each in turn order, without fights. A claim must border the player's own land (sea routes count); no jumps.
   - A player with no free region next to their land claims one of the free regions closest to it, so everyone still gets the same number.
   - Claiming goes on in whole turns until fewer free regions remain than there are players, so everyone has the same number. Then round 1 starts.
   - A left-over free region is taken without a battle by a player who borders it; it uses their turn.
   - Claims and free captures earn no points and don't count towards power-ups.
   - A claim uses the 20-second choice timer (§2.8). Bots (Medium, Hard) keep their land compact; Easy bots claim any allowed region.

### 2.2 Turn & Round Structure

- A **Round** consists of every active player taking **1 turn** in sequence (turn order may rotate or randomize per round for fairness).
- **Turn Action:**
  1. The active player selects a target territory adjacent to any territory they currently control.
  2. _(Optional)_ Pre-battle power-ups are activated (e.g., attacking through a Wall).
  3. A **Battle** is initiated:
     - **If Occupied:** Attacker vs. Territory Owner (Human or Bot).
     - **If Unoccupied:** Attacker vs. Neutral Bot (environment defender).

### 2.3 Battle Resolution (Trivia Combat)

Battles consist of up to two phases:

1. **Phase 1: Multiple-Choice Question (4 options)**
   - Both Attacker and Defender answer simultaneously within a strict timer (e.g., 15 seconds).
   - **Attacker Correct & Defender Wrong:** Attacker wins the battle.
   - **Attacker Wrong (regardless of Defender):** Defender wins/holds the territory. Turn ends.
   - **Both Wrong:** Defender holds the territory. Turn ends.
   - **Both Correct:** Proceed to **Phase 2 (Tie-Breaker)**.

2. **Phase 2: Numerical Estimation Question (Open Number)**
   - Both players input a numeric value within a timer (e.g., 15 seconds).
   - System records `answerValue` and `responseTimeMs`.
   - **Winner Determination:**
     1. Smallest absolute difference: `|playerAnswer - correctAnswer|`.
     2. **Tie-breaker:** If both players are equally close, the player with the lower `responseTimeMs` (answered first) wins.

### 2.4 Territory Capture & Capital Siege Rules

- **Standard Territory (1 HP):**
  - Winning a battle immediately transfers ownership to the Attacker. The Attacker's turn ends.
- **Capital Territory (3 HP):**
  - Capitals require **3 successful attacks** to be captured.
  - **Blitz/Chain Attack Mechanic:** If an Attacker wins a battle against a Capital and reduces its HP (e.g., from 3 to 2, or 2 to 1), **the Attacker immediately initiates another battle** against that same Capital within the same turn.
  - This chain continues until either:
    - The Capital reaches 0 HP (Captured!).
    - The Defender wins a battle (defends successfully), ending the Attacker's turn.
  - **Capital Capture Consequence:** When a player's Capital is captured, that player is eliminated, and all of their remaining territories either transfer to the conqueror or revert to neutral (configurable rule; default: transfer to conqueror).

### 2.5 Power-Ups & Modifiers

Players have access to tactical power-ups. Rules and values live in `core/src/powerUps.ts`.

- **50/50 (Hint):** During a multiple-choice question you're answering (before you answer), hides two wrong options. Once per question.
- **Range Finder:** During the numeric tie-breaker (before you answer), shows an integer bracket containing the answer, about ±25% of it wide (at least 4 wide) and randomly placed, so the answer isn't always in the middle.
- **Fortify / Wall:** A free action on your turn, before choosing a target: walls one of your regions. The next successful attack on it only breaks the wall (no HP lost). The wall lasts until it is breached. A region can hold one wall.
- **Extra Time:** Adds 5 seconds to **your own** timer for the current question only (multiple-choice or numeric). The response time used for the tie-breaker is still the real time.
- **Scout:** On your turn, before choosing a target: shows the main category (§3.6) of the question your next battle will use (the question is drawn now and kept for that battle; it doesn't carry into capital-chain follow-ups). Whether the opponent has answered is always shown to everyone, so Scout doesn't cover that.

Power-ups visible to everyone: each player's charges and every use (but only the user sees what a power-up revealed). A failed use costs no charge.

- **When the server accepts a use:** Fortify / Scout only while you hold your target prompt; 50/50, Range Finder and Extra Time only while the server waits for your answer and your own time (incl. grace) hasn't run out. Otherwise `not_your_turn`; a rule violation (no charge, wrong question type, already used, not your region) is `invalid`; outside a match `not_in_room`.
- **Extra Time in a battle:** the question waits until the latest player's deadline (+ grace); the other player's limit is unchanged, so their late answer still counts as wrong.
- **Order of news:** bots' 50/50 is announced right after the `battle` event, their Range Finder right after `tieBreaker`; power-ups earned by answering after `mcqResult`, by taking/losing a region after `battleResult`. Each `powerUpUsed` / `powerUpGranted` state differs from the previous state shown by exactly that one charge (so no battle outcome leaks early).

**Supply (room setting `powerUps`: a mode plus the enabled kinds):**

| Mode | Players get |
| --- | --- |
| `none` | No power-ups. |
| `oneEach` | One charge of each enabled kind at the start. |
| `random` | 3 random charges of enabled kinds at the start (kinds may repeat). |
| `reward` | Nothing at the start; a random enabled power-up for every 3rd correct multiple-choice answer and every 2nd region taken. |
| `catchUp` | Nothing at the start; a random enabled power-up for every 2nd wrong multiple-choice answer (including timeouts) and every region lost. |

- A player never holds more than 3 charges of one kind (earned ones beyond that are skipped).
- Neutral defenders never get power-ups. Bots get them like players.
- Default for new rooms and single-player: `oneEach` with all five kinds.

**Bots** (§3.3) use power-ups by simple rules: Fortify on their own capital when it borders another player's land and isn't walled yet (Easy bots only half the time); 50/50 in every capital battle and in 20% of other battles; Range Finder in every tie-breaker. They don't use Extra Time or Scout (they gain nothing from them). With 50/50 a bot that doesn't "know" the answer guesses between the two options left; with Range Finder its numeric spread is halved and kept inside the bracket.

### 2.6 Multiplayer Rooms

1. **Room list:** Players can see the existing rooms and create new ones.
2. **Access:** A room is either **open** (anyone can join) or **protected with a password** (joining requires the password). After 5 wrong passwords for a room, a player must wait up to a minute before trying again.
3. **Joining:** Players join a room by taking a free seat that is open for players.
4. **Room author (host):** The player who created the room controls it:
   - **Settings:** map (§2.9), match length, placement mode, number of seats (2–5), question category, neutral forces (§2.1), power-ups (§2.5) and **question language** (all players in a room get questions from the same language pool; each player still sees the UI in their own language).
   - **Seats:** each seat is either **open for a player** or a **Bot** with its own difficulty (**Easy**, **Medium**, **Hard**). Turning an occupied seat into a bot removes that player from the seat.
5. **Locking & start:** When every seat is filled (by a player or a bot), the author can **lock** the room. A short **5-second countdown** follows, then the match starts.
6. **After the match:** the room reopens with the same seats, so the players can go again (the author locks it again). A seat whose player quit mid-match stays a bot.
7. **Single-player** is a private room (not listed) with the player and 1–4 bots. It starts immediately, without a countdown, and closes when the match ends.
8. **One room per player:** a player can sit in one room at a time. Opening the game in a second window takes over the connection (the first window is told so).

### 2.7 Points & Rewards

- **Accounts:** Multiplayer and single-player both require a logged-in account. Single-player is a private room with bots only, run by the game server like any other match, so its points can't be faked. Email case never matters. Passwords must pass Django's validators (at least 8 characters, not common, not all digits, not like the email). After 10 wrong passwords in a minute, logins to that account are refused until the minute is over. Registration and password reset ask for the password twice (checked in the client). A new account can't log in until the emailed link is opened; logging in with the right password sends it again. A password reset link also confirms the address and ends the account's other logins. Both links last 3 days, work once, and are sent at most once a minute. A reset request gets the same answer whether or not the account exists.
- **Settings page** (from the landing page and the menu, needs a login):
  - **Avatar:** one of 12 preselected pictures (drawn in `app/src/app/ui/Avatar.tsx`), or none, which shows the first letter of the name. Players can't upload pictures. The ids are listed twice, in `AVATARS` (`core/src/protocol.ts`) and `Avatar` (`backend/conquiztador/contrib/users/models.py`); keep the two in step. Avatars show in rooms, chat, the match HUD and leaderboards.
  - **Password:** changing it needs the current one and ends the account's logins everywhere else. Wrong guesses count towards the login limit above.
  - **Deleting the account** needs the password, happens at once and can't be undone. The player's points go with it, so they also disappear from the leaderboards. Questions they wrote stay, without an author.
- **Point values** (human players only; bots earn nothing):

  | Event | Points |
  | --- | --- |
  | Correct multiple-choice answer | 10 |
  | Winning a tie-breaker (numeric) battle | 10 |
  | Taking a region | 25 |
  | Each hit on a capital's shields (including the final, capturing hit) | 25 |
  | Capturing a capital (on top of the hit) | 100 |
  | Winning the match | 200 |

- Points are computed by the game server, never trusted from the client, and saved to the player's account as ledger entries (with a running balance).
- "Correct answer" counts multiple-choice answers only; a tie-breaker counts as a win only for the closer (or, if equal, faster) player.
- Each player's points are saved once at the end of the match, with a per-event breakdown, and the game-over screen shows what they earned. A player who leaves early keeps what they earned so far but gets no victory bonus; once a bot plays their seat, the seat earns nothing more. If a player deletes their account mid-match, only their points are dropped; everyone else is still credited. If Django can't be reached, saving is retried in the background for about ten minutes; points that still can't be saved are logged. The same match is never credited twice (the ledger is unique per player, match and event).
- The game server also says whether the match was **against humans** (§2.11), which is saved with the points.
- Saved points will be spent on purchases later (not designed yet).

### 2.8 Multiplayer Timing & Connection Rules

- **Choice timer:** a human has 20 seconds to choose a capital (draft), a region to claim (§2.1) or a target; when it expires the server picks one using the bot logic, so no player can stall a match. The HUD shows the seconds left.
- **Answer timing:** response times are measured by the server, from when it sent the question to when the answer arrives (clients can't claim to be faster).
- **Quitting:** a player who quits mid-match is replaced by a Medium bot immediately. If no humans are left, the match stops (points earned so far are still saved).
- **Disconnects:** a player who disconnects mid-match has 60 seconds to reconnect (the client retries automatically and resumes the match where it is, including an open question). Meanwhile their questions time out unanswered. After that, a Medium bot takes over the seat for the rest of the match. On resume the server re-sends the open question with its **base** time left (possibly 0 while Extra Time still runs), then that player's power-up effects for it (50/50, Range Finder, Extra Time — the client adds the bonus once), and at their target prompt their Scout result for this turn.
- **Lost connections:** both sides check the connection every 10 seconds and drop it if the other side was silent since the last check, so a phone that lost signal is noticed within about 20 seconds; the 60-second reconnect window starts then. A player who comes back to a match or room that no longer exists is sent to the room list with a message.
- **Slow Django:** the game server gives every Django request 5 seconds.
- **Server shutdown:** running matches stop, and the points earned so far are saved (without a victory bonus) before the server exits, waiting at most 8 seconds.
- **Before the match:** if anyone leaves during the 5-second countdown, it is cancelled and the room unlocks; the author can also cancel it. If the author leaves, the next player becomes author; an empty room is closed.

### 2.9 Modes & Maps

The room setting `map` picks the map, and every map belongs to an **era**, which is the mode. There's no separate mode setting. Rules, points and questions are the same in every mode; only the map, wording and look differ.

| Mode (era) | Maps |
| --- | --- |
| Classic (`modern`) | `bulgaria` (28 provinces), `bulgariaSmall` (15 unnamed regions), `world` (53), `europeToday` (38), `unitedStates` (44) |
| Medieval (`medieval`) | `balkans` (32), `europe` (40), `britishIsles` (33), `iberia` (22), `holyLand` (36) |
| Ancient (`ancient`) | `mediterranean` (41), `greece` (42), `nearEast` (40), `punicWars` (41), `gaul` (47) |
| Napoleonic (`napoleonic`) | `europe1812` (53), `centralEurope` (47), `italy1796` (45), `peninsularWar` (48) |
| World War I (`worldWar1`) | `europe1914` (46), `westernFront` (38), `balkanFront` (45), `ottomanFronts` (42) |
| World War II (`worldWar2`) | `europe1939` (45), `easternFront` (48), `northAfrica` (39), `pacific` (42) |

- **Landing page:** the game opens on it (how a turn works, capital sieges, the modes, multiplayer, with real screenshots). "New game" and the mode cards lead to the game setup, after logging in if there's no saved login. "Back" from there returns to the landing page; after a match, "Main menu" leads to the menu. The screenshots, one set per language, are retaken with `app/scripts/landing_screenshots.mts`.
- The main menu has one button per mode with a one-line description; the lobby and room settings explain the chosen mode and map in a few words.
- `bulgariaSmall` groups neighbouring provinces and shows no names (messages say "the region"); edit the groups in `app/scripts/gen_bulgaria_small.py` and rerun it.
- `world` joins countries into regions and `unitedStates` joins the smallest states to a neighbour, so that every region can be tapped.
- Modern maps show Crimea as part of Ukraine.
- Historic regions are unions of modern provinces, so their borders are approximate and don't claim to show one exact year.
- Some regions border each other **across the sea** (drawn as dashed lines); those attacks work like any other.
- Each historic mode has its own wording (medieval: capital → throne, round → campaign; ancient: capital → citadel, round → year; Napoleonic: capital → palace, round → war; World War I: capital → headquarters, round → offensive; World War II: capital → command post, round → operation), palette, fonts and battle / victory screens.

### 2.10 Chat

- Players in a room can write to each other, in the room and during the match. Single-player has no chat, and during a match it only shows if there is (or was) another person in the room.
- A message is plain text of up to 200 characters. A player can send 5 messages per 10 seconds; the next ones are refused, and the client keeps the text so it can be sent again.
- The game server keeps the room's last 50 messages in memory, through rematches, and sends them to anyone who joins or reconnects. They're gone when the room closes; nothing is saved to Django.
- **The chat never gets in the way of a question:** in your own battle it's hidden from the start until you've answered. On tall screens the open chat also closes when it's your turn to choose on the map. What you were writing is kept. While the chat is closed, a new message shows for 5 seconds next to its button, which counts the unread ones.

### 2.11 Leaderboards

- Four boards: **games won**, **total points**, **capitals captured** and **correct answers** (multiple choice, as in §2.7). Four periods: **today**, **this week** (from Monday), **this month** and the **last 12 months**. Days start at midnight in the server's time zone (`TIME_ZONE`).
- **Only matches against humans count:** the match started with at least two human players. It still counts if the others leave early, and everything earned in it counts, including against bots and neutral regions in the same match.
- Each board shows the top 50; players with the same score share a place. A player's own place is always shown if they have a score. Only logged-in players can see the boards.
- They're computed from the points ledger (`backend/conquiztador/contrib/points/leaderboards.py`), so nothing has to be reset when a period ends. For matches from before the ledger recorded who played, two accounts earning points in one match counts as a match against humans.

---

## 3. Architecture & Engineering Guidelines for AI Agents

When writing code, designing schemas, or implementing features for Conquiztador, adhere to the following principles:

### 3.1 Authoritative State Machine

- **Server-Authoritative Logic:** All game state transitions, timer validations, answer checks, and adjacency verifications must be enforced by a central state machine (or backend server in multiplayer) to prevent cheating (e.g., inspecting network payloads for correct answers).
- **Where it runs:** matches run on the **Node game server** (`server/`, TypeScript, WebSockets), which uses the same `core` engine package as the client. **Django** owns accounts, questions and the points ledger. The game server fetches questions (with solutions) from Django using a shared secret; that endpoint is never callable from browsers, and no public endpoint checks answers. If Django can't be reached while a player connects, the game server closes with its own code (not "auth failed"), so the client keeps the login and can retry.
- **Never expose `correctAnswer` to the client** until the round timer expires or both players have submitted their answers.
- **Server-paced matches:** the game server drives the match and waits a fixed time for each step (`MATCH_TIMING` in `core/src/protocol.ts`): capital reveals, bot thinking, question reveals, battle results. The client plays the server's events in order, fitting each animation inside that time; if it falls behind (e.g. the tab was in the background) it skips animations to catch up. Change client animation lengths and `MATCH_TIMING` together.
- **Protocol:** every WebSocket message is typed in `core/src/protocol.ts` and validated with zod on the server. Bump `PROTOCOL_VERSION` on incompatible changes.
- **Explicit States:**
  - `LOBBY` -> `CAPITAL_SELECTION` -> `TERRITORY_SELECTION` (neutral forces off) -> `TURN_SELECT_TARGET` -> `BATTLE_MCQ` -> `BATTLE_NUMERIC` -> `BATTLE_RESOLUTION` -> `ROUND_END` -> `GAME_OVER`

### 3.2 Map & Graph Integrity

- Maps live in `core/src/maps` (`MAPS`, by id): a clean TypeScript graph plus the shapes to draw. The server tells clients which map a match uses in its `started` event.
- Every map except Bulgaria's is generated by `app/scripts/gen_historic_maps.py` from Natural Earth data (Greek municipalities: geoBoundaries); edit the region lists there and rerun it, never the generated files. Region names (all languages) are in `app/src/app/i18n/historicRegions.ts`.
- A mode's look: `app/src/app/era.ts` holds the era on screen. Each era brings a palette (CSS variables in `styles/eras.css`, canvas colours in `game/ui.ts`; keep the two in step), wording (`eras` in each dictionary, replacing the plain messages) and a scene set (`ui/scenes`). Screens themselves are shared: don't branch on the era in a component when a variable or message can do it.
- Always validate graph symmetry in unit tests (if Region A lists Region B as a neighbor, Region B must list Region A).

### 3.3 Bot / AI Opponent Design

Bots are required for both Single-Player mode and defending Unoccupied territories.

- **Difficulty Tiers:** `Easy`, `Medium`, `Hard`.
- **Strategic Target Selection:**
  - Prioritize attacking territories that complete a cluster or border an opponent's damaged Capital.
  - Avoid attacking fortified (Walled) territories unless no other moves exist.
- **Trivia Simulation:**
  - Bots should not be omniscient. Simulate human-like behavior:
    - Probability $P(\text{correct})$ based on difficulty (e.g., Easy: 40%, Medium: 65%, Hard: 85%).
    - Numerical variance based on a Gaussian distribution around the true value.
    - Simulated response delay (`responseTimeMs` between 2500ms and 9000ms) so tie-breakers remain fair and realistic.

### 3.4 UI/UX & Responsiveness

- **Interactive Map:** Regions should clearly display ownership color, Capital icon + HP indicator (3 shields/hearts), Wall status, and highlight valid attackable neighbors on the active player's turn.
- **Clear Feedback:** Clearly animate Capital siege chains so players understand why they are immediately entering a second or third consecutive question.
- **Motion:** Animate what the player did or won: the attack crossing the map, provinces flooding with the new colour *after* the battle card closes, points floating up. Motion never blocks input: answers are clickable while they appear. Under `prefers-reduced-motion`, confetti, sparks and map shake are off (`prefersCalm` in `ui/motion.ts`) and CSS animations are cut short. Map tweens run by the clock, so slow devices drop frames instead of falling behind the server.
- **Scenes:** the classic theme is modern warfare; medieval mode has knights, castles and siege engines; ancient mode has hoplites, war elephants and temples; Napoleonic mode has musketeers, cuirassiers, cannon and palaces; World War I mode has trenches, biplanes, airships and the first tanks; World War II mode has tanks, fighters, flak and bombed cities, with no real insignia or party symbols. Big moments (battle opening, results, victory, defeat) play over dark vector scenes from `ui/Scene.tsx`, with the artwork of each era in `ui/scenes`; everything you read or tap for longer stays on the light look below. Scenes are cropped to fill their box from the bottom centre, so keep the main subject low and in the middle, where phones show it. Flags fly in the winner's player colour.
- **Look:** light and flat. Colours, radii and shadows are CSS variables in `app/src/app/styles/main.css` (the canvas uses `colors()` in `game/ui.ts`; keep the two in step). Gold means "your move / you can choose this"; green and red only mean right and wrong. Icons are line drawings from `ui/Icon.tsx`, not emoji. The font (Onest) is bundled and covers Cyrillic.
- **Layout:** only the map is drawn on the canvas; every other screen is React in real CSS pixels, never scaled. A timed question must fit without scrolling, down to 320×568 and on phones held sideways.
- **Simple first:** settings most players leave alone (power-ups, a room's settings) are folded behind a one-line summary.

### 3.5 Running Locally

Three processes (npm workspaces at the repo root: `core`, `app`, `server`; run `npm install` at the root):

- **Django** (accounts, questions, points): `cd backend && pipenv run server` → `:8000`.
- **Game server** (rooms and matches): `cd server && npm start` → `:8090`, WebSocket path `/ws`.
- **Web app**: `cd app && npm start` → `:8080`. Vite proxies `/api` to Django and `/ws` to the game server, so phones on the LAN only need port 8080.
- `GAME_SERVER_SECRET` must be the same for Django and the game server. Both default to a development value; production must set it (the game server refuses to start without it).

### 3.6 Questions & Categories

- **Categories form a tree** (`Category.parent`): History → Ancient History → Ancient Greece → Persian Wars. The eight top categories are History, Geography, Science, Nature, Culture, Entertainment, Sports and Literature. Each language has its own copy of the tree.
- **A question belongs to several categories** and to all their parents, so filtering by any level finds it. Its `main_category` is the top of its first tag. That's the only one the game shows (Scout, battle card): a narrower one could give away the answer.
- **A match's category:** with one chosen, every question (multiple-choice and numeric) has it among its categories; otherwise questions come from all of them. Only top categories can be chosen, so each has enough questions.
- The built-in set is in `backend/conquiztador/contrib/questions/fixtures`: the tree in `categories.txt`, and one question per line with both languages in `questions/<category>.jsonl`. Older questions are in `seed_questions.json`. The first option is the correct one. Never change or reuse an `id`. `seed_questions` loads everything and can be run again after any edit.
- Tag a question with the narrowest categories that fit (1–6, the first inside its own top category); parents are added automatically. Every top category keeps at least 500 questions per language.
- Write questions with one undisputed answer that won't change soon, and options that are clearly wrong. Numeric answers are whole numbers the number pad can type (up to 9 digits).

---

## 4. Coding Standards & Conventions

- **Type Safety:** Strictly type all game events, socket payloads, question models, and map entities.
- **Separation of Concerns:** Keep core game rules (pure functions for combat resolution, win-condition checks, and pathfinding/adjacency) completely decoupled from UI rendering and networking layers.
- **Testing:** Any modifications to combat resolution, Capital chain-attacks, or win conditions must include unit tests covering edge cases (e.g., simultaneous ties, Capital captured on the final turn of the final round).

---

## 5. Keeping This Document Up to Date

- This file is the source of truth for **game rules and design decisions**. When a feature adds or changes a rule (combat, scoring, rooms, points, languages, etc.), update the relevant section here in the same change.
- Record decisions, not just intentions: once a value or behaviour is settled (e.g. point amounts, timers), write the concrete value here.
