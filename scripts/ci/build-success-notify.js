const TELEGRAM_API = (token) => `https://api.telegram.org/bot${token}/sendMessage`;

function maskToken(token) {
  if (!token) return '<empty>';
  if (token.length <= 4) return '*'.repeat(token.length);
  return token.slice(0, 4) + '*'.repeat(token.length - 8) + token.slice(-4);
}

function parseArgs(argv) {
  const args = {};
  for (let i = 2; i < argv.length; i++) {
    const arg = argv[i];
    if (arg.startsWith('--')) {
      const [key, ...rest] = arg.slice(2).split('=');
      args[key] = rest.length > 0 ? rest.join('=') : argv[++i] ?? '';
    }
  }
  return args;
}

function buildMessage({ status, repo, branch, runId, runUrl }) {
  const emoji = status === 'success' ? '✅' : '❌';
  const lines = [
    `${emoji} Build APK Android ${status === 'success' ? 'berhasil' : 'gagal'}`,
    `Repo: ${repo}`,
    `Branch: ${branch}`,
    `Run ID: ${runId}`,
    `Link: ${runUrl}`,
  ];
  return lines.join('\n');
}

async function main() {
  const args = parseArgs(process.argv);

  const token = args.token || process.env.TELEGRAM_BOT_TOKEN || '';
  const chatId = args.chatId || args['chat-id'] || process.env.TELEGRAM_CHAT_ID || '';
  const status = args.status || process.env.BUILD_STATUS || 'success';
  const runId = args.runId || process.env.GITHUB_RUN_ID || '-';
  const runUrl = args['run-url'] || process.env.GITHUB_RUN_URL || '-';
  const branch = args.branch || process.env.GITHUB_REF_NAME || '-';
  const repo = args.repo || process.env.GITHUB_REPOSITORY || '-';

  console.log('[build-success-notify] input:', {
    token: maskToken(token),
    chatId: chatId ? `<set>` : '<empty>',
    status,
    runId,
    runUrl,
    branch,
    repo,
  });

  if (!token) {
    console.log('[build-success-notify] error: TELEGRAM_BOT_TOKEN kosong');
    process.exit(1);
  }

  if (!chatId) {
    console.log('[build-success-notify] error: TELEGRAM_CHAT_ID kosong');
    process.exit(1);
  }

  const text = buildMessage({ status, repo, branch, runId, runUrl });
  const body = { chat_id: chatId, text };

  if (runUrl && runUrl !== '-') {
    body.reply_markup = {
      inline_keyboard: [
        [
          {
            text: 'Lihat Build',
            url: runUrl,
          },
        ],
      ],
    };
  }

  try {
    const res = await fetch(TELEGRAM_API(token), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    const data = await res.json().catch(() => ({}));

    console.log('[build-success-notify] response:', {
      status: res.status,
      ok: res.ok,
      data,
    });

    if (!res.ok || !data.ok) {
      console.log('[build-success-notify] error: gagal kirim notifikasi ke Telegram');
      process.exit(1);
    }

    console.log('[build-success-notify] notifikasi terkirim ke Telegram');
  } catch (err) {
    console.log('[build-success-notify] error:', err.message);
    process.exit(1);
  }
}

main().catch((err) => {
  console.log('[build-success-notify] fatal:', err.message);
  process.exit(1);
});
