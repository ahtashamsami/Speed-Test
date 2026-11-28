// Cloudflare Worker: Telegram bot -> GitHub Action
// Secrets (Worker > Settings > Variables and Secrets):
//   TELEGRAM_BOT_TOKEN       BotFather se mila token
//   TELEGRAM_WEBHOOK_SECRET  koi bhi lambi random string (khud banayein)
//   ALLOWED_TELEGRAM_USER_ID aap ki Telegram numeric ID (bot ko /id bhej kar milegi)
//   GITHUB_TOKEN             GitHub token (repo access ke sath)
//   GITHUB_REPO              ahtashamsami/Speed-Test

export default {
  async fetch(request, env) {
    if (request.method !== 'POST') return new Response('ok');

    // Sirf Telegram ki requests (secret header match hona chahiye)
    if (request.headers.get('X-Telegram-Bot-Api-Secret-Token') !== env.TELEGRAM_WEBHOOK_SECRET) {
      return new Response('forbidden', { status: 403 });
    }

    const update = await request.json().catch(() => null);
    const msg = update?.message;
    if (!msg?.text) return new Response('ok');

    const chatId = msg.chat.id;
    const fromId = String(msg.from?.id ?? '');
    const text = msg.text.trim();

    if (text === '/id' || text === '/start') {
      await reply(env, chatId, `Aap ki Telegram ID: ${fromId}`);
      return new Response('ok');
    }

    // Sirf owner ke messages maane jayenge
    if (fromId !== String(env.ALLOWED_TELEGRAM_USER_ID)) {
      return new Response('ok');
    }

    if (text.length > 4000) {
      await reply(env, chatId, 'Message bohat lamba hai, chhota kar ke bhejein.');
      return new Response('ok');
    }

    const res = await fetch(`https://api.github.com/repos/${env.GITHUB_REPO}/dispatches`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.GITHUB_TOKEN}`,
        Accept: 'application/vnd.github+json',
        'User-Agent': 'telegram-site-bot',
      },
      body: JSON.stringify({
        event_type: 'telegram-change',
        client_payload: { instruction: text, chat_id: String(chatId) },
      }),
    });

    if (res.ok) {
      await reply(env, chatId, '⏳ Kaam shuru ho gaya. Change push hone par main bata dunga.');
    } else {
      await reply(env, chatId, `❌ GitHub ne request reject ki (status ${res.status}). Token check karein.`);
    }
    return new Response('ok');
  },
};

async function reply(env, chatId, text) {
  await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: chatId, text }),
  });
}
