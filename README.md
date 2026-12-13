# sv

Everything you need to build a Svelte project, powered by [`sv`](https://github.com/sveltejs/cli).

## Creating a project

If you're seeing this, you've probably already done this step. Congrats!

```sh
# create a new project
npx sv create my-app
```

To recreate this project with the same configuration:

```sh
# recreate this project
bun x sv@1.10.0 create --template minimal --types ts --add prettier eslint vitest="usages:component,unit" tailwindcss="plugins:typography,forms" storybook sveltekit-adapter="adapter:bun" devtools="plugins:rolldown,vite,vitest" --install bun svelte-modern-boilerplate
```

## Adding features

Add features to your project with `sv add`:

```sh
npx sv add
```

For example, to add Tailwind CSS:

```sh
npx sv add tailwindcss
```

## Developing

Once you've created a project and installed dependencies with `npm install` (or `pnpm install` or `yarn`), start a development server:

```sh
npm run dev

# or start the server and open the app in a new browser tab
npm run dev -- --open
```

## MEPRO APP

The MEPRO APP site, with the same Firebase accounts and Firestore data as the original.

| Address                  | What it is                                 |
| ------------------------ | ------------------------------------------ |
| `/login`                 | Login                                      |
| `/`                      | The app. Without a login it opens `/login` |
| `/aluno`                 | Student area                               |
| `/catalogo?e=COMPANY`    | Public catalogue                           |
| `/ajuda`, `/privacidade` | Help centre and privacy policy             |

The old `.html` addresses still work (`src/hooks.ts`).

- `src/lib/firebase`: the config of both projects and the SDK. Development, `localhost` and any hostname with "staging" use `mepro-staging`; **every other hostname uses production**.
- `src/lib/auth`: login, waiting time after failures, single device per user, and the end of a session.
- `src/lib/mepro/js`: the app screens, carried over from `MEPRO_APP/public/js`. They are classic scripts that share one global scope. `src/lib/mepro/app.ts` loads them and gives them Firebase as the global `MEPRO`.
- `src/service-worker`: push notifications.

- `src/routes/*.css`: Tailwind. `tailwind.css` is the shared setup, and each page adds its colours as theme tokens (`bg-pri`, `text-mut`). The app scripts build HTML with class names such as `btn` and toggle them, so those stay as component classes written with `@apply`.

Each page is its own document (`data-sveltekit-reload` in `app.html`), because `estilo.css` and the login's Tailwind Preflight both style bare elements.

The Firestore rules and indexes, the WhatsApp worker and the Android app stay in the MEPRO_APP repository. A new production domain must be allowed in the Firebase console if the API key is restricted by website.

## API docs

Swagger UI is served at `/api/docs`, and the OpenAPI document at `/api/openapi.json`.

When you add an endpoint under `src/routes/api`, describe it in `src/lib/server/openapi.ts`. A unit test fails if the two do not match.

## Building

To create a production version of your app:

```sh
bun run --bun build
```

You can preview the production build with `npm run preview`.

# svelte-mordern-boilerplate
