# Conquiztador

A turn-based trivia game: answer questions to conquer Bulgaria, today's world or a
historic map, alone against bots or in a room of up to five players. In English
and Bulgarian.

| Folder | What it is |
| --- | --- |
| `core` | Game rules and the WebSocket protocol, shared by the app and the game server (TypeScript) |
| `app` | Web client (Pixi.js, React, Vite) |
| `server` | Game server that runs every match (Node, WebSockets) |
| `backend` | Accounts, questions and points (Django) |

Game rules and design decisions are in [agents.md](agents.md).

## Setup

You need Node 24, Python 3.12 and [pipenv](https://pipenv.pypa.io).

```sh
npm install

cd backend
pipenv install --dev
pipenv run migrate
pipenv run manage seed_questions
```

`pipenv run manage createsuperuser` makes an account for the Django admin, where
questions can be edited.

## Running

Start each in its own terminal, from the repository root:

```sh
cd backend && pipenv run server   # http://localhost:8000
cd server && npm start            # ws://localhost:8090/ws
cd app && npm start               # http://localhost:8080
```

Open <http://localhost:8080>. The app proxies `/api` and `/ws` to the other two,
so phones on the same network only need port 8080.

`npm start` in `app` also tries to open `http://conquiztador.local`, which only
works with the optional nginx setup in `app/example-nginx.conf`.

A new account has to be confirmed by email before it can log in. In
development the emails, with their links, are printed in Django's terminal. For
real delivery, use the production settings (which still need a `SECRET_KEY`) and set `EMAIL_HOST`,
`EMAIL_PORT`, `EMAIL_HOST_USER`, `EMAIL_HOST_PASSWORD`, `DEFAULT_FROM_EMAIL`
and `APP_URL` (the web app's address, used in the links).

The defaults work for development. The game server reads `PORT`, `DJANGO_URL`
and `GAME_SERVER_SECRET`; the secret must be the same for Django.

## Tests

```sh
npm test                               # core, app and server
npm run typecheck
npm run linter-check --workspace app
npm run e2e --workspace app            # browser tests, no Django needed
cd backend && pipenv run test
```

The browser tests need `npx playwright install chromium` once.
