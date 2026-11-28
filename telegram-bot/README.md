# Telegram bot se website change karna

Flow: Telegram message → Cloudflare Worker → GitHub Action (Claude change karta hai, build check, push) → Cloudflare Pages deploy → Telegram par "done".

## 1. Telegram bot banayein
1. Telegram mein **@BotFather** kholein, `/newbot` bhejein, naam dein.
2. Jo **token** mile use sambhal kar rakhein (kisi chat mein paste na karein).

## 2. Keys banayein
- **Anthropic API key:** https://console.anthropic.com → API Keys → Create key.
- **GitHub token:** https://github.com/settings/tokens → "Generate new token (classic)" → scope `repo` tick karein.
  (Repo `ahtashamsami` ke account mein hai. Agar aap collaborator hain to classic token chalega.)

## 3. GitHub secrets daalein
Repo → Settings → Secrets and variables → Actions → New repository secret:
- `ANTHROPIC_API_KEY`
- `TELEGRAM_BOT_TOKEN`

## 4. Cloudflare Worker banayein
1. Cloudflare dashboard → Workers & Pages → Create → Worker → naam: `telegram-site-bot` → Deploy.
2. "Edit code" → `worker.js` ka sara code paste karein → Deploy.
3. Worker → Settings → Variables and Secrets mein ye add karein (type: Secret):
   - `TELEGRAM_BOT_TOKEN`
   - `TELEGRAM_WEBHOOK_SECRET` (koi bhi lambi random string, sirf letters/numbers)
   - `GITHUB_TOKEN`
   - `GITHUB_REPO` = `ahtashamsami/Speed-Test`
   - `ALLOWED_TELEGRAM_USER_ID` (abhi `0` rakh dein, step 6 mein update karein)

## 5. Telegram ko Worker se jodein
Browser mein ye URL kholein (apni values daal kar):
```
https://api.telegram.org/bot<BOT_TOKEN>/setWebhook?url=https://telegram-site-bot.<aap-ka-subdomain>.workers.dev&secret_token=<WEBHOOK_SECRET>
```
Jawab mein `"ok":true` aana chahiye.

## 6. Apni ID set karein
Bot ko `/id` bhejein. Jo number aaye use Worker ke `ALLOWED_TELEGRAM_USER_ID` mein daal kar save karein.
Ab sirf aap ke messages par change hoga.

## 7. Test
Bot ko bhejein: `Footer mein copyright saal 2026 kar do`.
1-5 minute mein "✅ Change push ho gaya" aana chahiye, phir Cloudflare deploy kar dega.
Agar build fail ho to kuch push nahi hota aur bot link bhej deta hai.
