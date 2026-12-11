# Chess

A clean, distraction-free online and offline chess web application designed to run as a zero-build static site on GitHub Pages (`username.github.io/reponame`) with a minimal Supabase backend for 4-letter room-code multiplayer.

## Modes

1. **Online (4-Letter Room Code)** — Create a private room with a 4-letter consonant code (e.g. `KTRP`), share the code or `?room=KTRP` invite link, pick color and time control, and play with synchronized clocks, draw offers, resign, and rematch. No accounts or logins required.
2. **vs. Computer (Calibrated Elo Bots)** — Play offline against 8 calibrated AI bots (`250` Beginner to `2300` Master) running in a non-blocking Web Worker (`worker.js`) with alpha-beta pruning, quiescence search, MVV-LVA move ordering, tapered PeSTO evaluation, transposition table, opening book, and softmax Elo calibration.
3. **Pass & Play (Local 1-Device)** — Two players on one device with optional auto-flip and time controls (`Untimed`, `1+0`, `3+0`, `3+2`, `5+0`, `10+0`).

## Project Structure

- `index.html` — Application shell and layout
- `style.css` — Flat dark navy & black theme
- `app.js` — Board UI, FIDE rules (`chess.js`), Web Audio sound effects, clocks, and Supabase RPC client
- `worker.js` — Standalone Web Worker chess AI engine
- `supabase/schema.sql` — Single-table (`public.chess_rooms`) schema and `SECURITY DEFINER` RPCs

## Setup: Online Multiplayer (Supabase)

Offline modes (**vs. Computer** and **Pass & Play**) work immediately without any backend configuration. To enable **Online** mode:

1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** in your Supabase dashboard, paste the contents of `supabase/schema.sql`, and run it.
3. Go to **Project Settings → API** and copy your **Project URL** and **anon public key**.
4. Open `app.js` and paste them into the constants at the top of the file:

```js
const SUPABASE_URL = 'https://your-project-id.supabase.co';
const SUPABASE_ANON_KEY = 'your-anon-key';
```

> **Security Note:** Direct `anon`/`authenticated` table access to `public.chess_rooms` is revoked. All room creation, joining, polling, moves, and actions execute through `SECURITY DEFINER` PostgreSQL RPC functions. Stale rooms older than 3 hours are automatically cleaned up on room creation.

## Deployment (GitHub Pages)

All asset and worker paths are relative (`./style.css`, `./app.js`, `./worker.js`), so no build step is needed:

1. Push the repository to GitHub.
2. Go to **Settings → Pages**.
3. Under **Build and deployment**, select **Deploy from a branch**, choose `main` and `/ (root)`, and save.
4. Your site will be live at `https://<username>.github.io/<reponame>/`.

## Local Development

Because the app uses ES modules and a Web Worker, serve the directory with any local static server (rather than opening `index.html` directly via `file://`):

```bash
npx serve .
# or
python -m http.server 8000
```
