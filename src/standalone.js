// スタンドアローン実行ファイル用エントリーポイント（bun build --compile の入力）
// HTML/CSS/JS は実行ファイルに埋め込まれたものを配信し、
// quizzes.xlsx / quiz.mp3 / answer.mp3 は実行ファイルと同じフォルダから読み込む。
const { spawn } = require('child_process');
const { createApp } = require('./appServer');
const { resolveDataDir, resolvePort } = require('./config');
const { listenWithFallback, printStartupInfo } = require('./listen');
// scripts/build-standalone.js が src/public から生成するファイル
const embeddedAssets = require('./generated/assets');

function embeddedStatic(req, res, next) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return next();
  const urlPath = req.path === '/' ? '/index.html' : req.path;
  const asset = embeddedAssets[urlPath];
  if (!asset) return next();
  res.type(asset.type);
  res.set('Cache-Control', 'no-cache');
  res.send(asset.body);
}

function openBrowser(url) {
  if (process.env.NO_BROWSER) return;
  const [cmd, args] =
    process.platform === 'win32' ? ['cmd', ['/c', 'start', '', url]]
      : process.platform === 'darwin' ? ['open', [url]]
        : ['xdg-open', [url]];
  try {
    const child = spawn(cmd, args, { stdio: 'ignore', detached: true });
    child.on('error', () => {}); // ブラウザが開けなくてもサーバーは動かし続ける
    child.unref();
  } catch (_) {
    // 無視
  }
}

// ダブルクリック起動だとエラー時にウィンドウがすぐ閉じるので、Enter を待つ
function waitForEnterAndExit(code) {
  console.error('\nEnter キーを押すと終了します。');
  process.stdin.resume();
  process.stdin.once('data', () => process.exit(code));
}

const dataDir = resolveDataDir();
const app = createApp({ dataDir, staticMiddleware: embeddedStatic });

listenWithFallback(app, resolvePort())
  .then((port) => {
    printStartupInfo(port, dataDir);
    console.log('\n終了するにはこのウィンドウを閉じるか Ctrl+C を押してください。');
    openBrowser(`http://localhost:${port}`);
  })
  .catch((err) => {
    console.error('サーバーの起動に失敗しました:', err.message);
    waitForEnterAndExit(1);
  });
