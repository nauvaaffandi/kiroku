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

function statusEmoji(status) {
  return status === 'success' ? '✅' : '❌';
}

function statusText(status) {
  return status === 'success' ? 'berhasil' : 'gagal';
}

function buildMessage({ workflow, job, status, repo, branch, runId, runUrl }) {
  const emoji = statusEmoji(status);
  const lines = [
    `🔔 Kiroku CI — ${workflow}`,
    `Status: ${emoji} ${statusText(status)}`,
    `Job: ${job}`,
    `Repo: ${repo}`,
    `Branch: ${branch}`,
    `Run ID: ${runId}`,
    `Link: ${runUrl}`,
  ];
  return lines.join('\n');
}

async function sendTelegram(token, chatId, text, runUrl) {
  const body = { chat_id: chatId, text };

  if (runUrl && runUrl !== '-') {
    body.reply_markup = {
      inline_keyboard: [
        [
          {
            text: 'Lihat Run',
            url: runUrl,
          },
        ],
      ],
    };
  }

  const res = await fetch(TELEGRAM_API(token), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  const data = await res.json().catch(() => ({}));
  return { ok: res.ok && data.ok, status: res.status, data };
}

async function main() {
  if (process.argv.includes("-help")) {
    printBuildSuccessNotifyHelp();
    process.exit(0);
  }

  const args = parseArgs(process.argv);

  const token = args.token || process.env.TELEGRAM_BOT_TOKEN || '';
  const chatId = args.chatId || args['chat-id'] || process.env.TELEGRAM_CHAT_ID || '';
  const workflow = args.workflow || process.env.WORKFLOW || 'CI';
  const job = args.job || process.env.JOB || 'ci';
  const status = args.status || process.env.JOB_STATUS || 'success';
  const runId = args.runId || process.env.GITHUB_RUN_ID || '-';
  const runUrl = args['run-url'] || process.env.GITHUB_RUN_URL || '-';
  const branch = args.branch || process.env.GITHUB_REF_NAME || '-';
  const repo = args.repo || process.env.GITHUB_REPOSITORY || '-';

  console.log('[ci-notify] input:', {
    token: maskToken(token),
    chatId: chatId ? '<set>' : '<empty>',
    workflow,
    job,
    status,
    runId,
    runUrl,
    branch,
    repo,
  });

  if (!token) {
    console.log('[ci-notify] error: TELEGRAM_BOT_TOKEN kosong');
    process.exit(1);
  }

  if (!chatId) {
    console.log('[ci-notify] error: TELEGRAM_CHAT_ID kosong');
    process.exit(1);
  }

  const text = buildMessage({ workflow, job, status, repo, branch, runId, runUrl });

  try {
    const result = await sendTelegram(token, chatId, text, runUrl);

    console.log('[ci-notify] response:', {
      status: result.status,
      ok: result.ok,
      data: result.data,
    });

    if (!result.ok) {
      console.log('[ci-notify] error: gagal kirim notifikasi ke Telegram');
      process.exit(1);
    }

    console.log('[ci-notify] notifikasi terkirim ke Telegram');
  } catch (err) {
    console.log('[ci-notify] error:', err.message);
    process.exit(1);
  }
}

main().catch((err) => {
  console.log('[ci-notify] fatal:', err.message);
  process.exit(1);
});

function printBuildSuccessNotifyHelp() {
  console.log("CI-NOTIFY — kirim notifikasi status build CI ke Telegram.");
  console.log("");
  console.log("Usage:");
  console.log("  node scripts/ci/build-success-notify.js [--token=TOKEN] [--chatId=ID] [--status=success] [...] [-help]");
  console.log("");
  console.log("Argumen (boleh juga lewat environment variable):");
  console.log("  --token     TELEGRAM_BOT_TOKEN");
  console.log("  --chatId    TELEGRAM_CHAT_ID");
  console.log("  --workflow  WORKFLOW (default: CI)");
  console.log("  --job       JOB (default: ci)");
  console.log("  --status    JOB_STATUS (default: success)");
  console.log("  --runId     GITHUB_RUN_ID (default: -)");
  console.log("  --runUrl    GITHUB_RUN_URL (default: -)");
  console.log("  --branch    GITHUB_REF_NAME (default: -)");
  console.log("  --repo      GITHUB_REPOSITORY (default: -)");
  console.log("");
  console.log("Flag:");
  console.log("  -help   Tampilkan bantuan ini dan keluar.");
  console.log("");
  console.log("Deskripsi:");
  console.log("  Membangun pesan notifikasi CI berformat teks dan mengirimkannya ke");
  console.log("  Telegram melalui Bot API (sendMessage). Token di-maskir dalam log.");
  console.log("  Keluar dengan kode 1 jika token/chatId kosong atau pengiriman gagal.");
}
