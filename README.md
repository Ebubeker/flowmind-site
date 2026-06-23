# Flowmind website

Plain HTML/CSS/JS site (no framework) plus a tiny Node server that powers the free
AI assessment. Built to deploy on Coolify.

```
website/
  public/            static site (served at /)
    index.html
    assessment.html
    css/styles.css
    js/main.js, js/assessment.js
    assets/          logo (+ white variant), neptune image + video, favicons
    robots.txt, sitemap.xml
  server.js          serves public/ and handles POST /api/assessment
  package.json       one dependency: nodemailer
  Dockerfile         for Coolify
  .env.example       copy to .env for local dev
  _docs/             planning notes (homepage copy, design system) - not deployed
```

## How the assessment works

1. Visitor submits the form on `/assessment.html`.
2. `server.js` validates it (with a honeypot), asks **Gemini** to draft an assessment
   in your voice, then emails you the **draft + the raw intake** via your Zoho account.
3. You review/edit the draft and send it to the client. Nothing goes out unreviewed.

The Gemini key and Zoho password live only in environment variables, never in the code.

## Run locally

```bash
cd website
npm install
cp .env.example .env      # fill in GEMINI_API_KEY and your Zoho app password
npm run dev               # uses Node's --env-file; needs Node 20.6+
# open http://localhost:3000
```

## Deploy on Coolify

1. New Resource → **Application** → point it at this `website/` folder (Git repo or
   upload). Coolify autodetects Node (Nixpacks), or it uses the included `Dockerfile`.
2. Set the **port to 3000**.
3. Add **Environment Variables** (from `.env.example`):
   `GEMINI_API_KEY`, `GEMINI_MODEL`, `ZOHO_EMAIL`, `ZOHO_APP_PASSWORD`,
   `ZOHO_SMTP_HOST`, `ZOHO_SMTP_PORT`, `NOTIFY_EMAIL`.
4. Deploy, then point **flowmind.beker.dev** at the service and enable HTTPS.

## Notes

- Get a Gemini API key at https://aistudio.google.com/apikey. Default model is
  `gemini-2.5-flash` (change with `GEMINI_MODEL`).
- The assessment prompt in `server.js` mirrors `../sales/ai-assessment/3-draft-prompt.md`.
  Edit both if you change it.
- The hero video is ~background weight; if pages feel heavy on mobile later, swap it
  for the poster image on small screens.
