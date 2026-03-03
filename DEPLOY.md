# Word Chain Battle — Deployment & Embedding Guide

## Quick Start (Local)

```bash
cd ~/Desktop/word-chain-game
./start.sh
```
Game runs at: http://localhost:3001

---

## Deploy to a Server

### Option 1: Any VPS (DigitalOcean, AWS, etc.)

1. Upload the `word-chain-game` folder to your server
2. Install Node.js 18+
3. Install dependencies:
   ```bash
   cd word-chain-game
   npm install
   ```
4. Start the server:
   ```bash
   cd server
   PORT=3001 npx tsx src/index.ts
   ```
5. Use a reverse proxy (nginx) to expose it on your domain

### Option 2: Railway / Render / Fly.io (easiest)

1. Push to GitHub
2. Connect to Railway/Render
3. Set build command: `npm install`
4. Set start command: `cd server && npx tsx src/index.ts`
5. Set PORT env variable (auto-set on most platforms)

---

## Embed in Your Apps via iframe

Replace `YOUR_GAME_URL` with wherever you deploy the game
(e.g., `https://wordchain.yourdomain.com` or your server IP).

### Banglan App
```html
<iframe
  src="YOUR_GAME_URL"
  width="100%"
  height="700"
  style="border: none; border-radius: 12px; max-width: 800px;"
  allow="autoplay"
  title="Word Chain Battle"
></iframe>
```

### Clocktower App
```html
<iframe
  src="YOUR_GAME_URL"
  width="100%"
  height="700"
  style="border: none; border-radius: 12px; max-width: 800px;"
  allow="autoplay"
  title="Word Chain Battle"
></iframe>
```

### Ashiana App
```html
<iframe
  src="YOUR_GAME_URL"
  width="100%"
  height="700"
  style="border: none; border-radius: 12px; max-width: 800px;"
  allow="autoplay"
  title="Word Chain Battle"
></iframe>
```

### Full-Page Embed (Responsive)
```html
<div style="position: relative; width: 100%; height: 0; padding-bottom: 100%; max-height: 800px;">
  <iframe
    src="YOUR_GAME_URL"
    style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; border: none; border-radius: 12px;"
    allow="autoplay"
    title="Word Chain Battle"
  ></iframe>
</div>
```
