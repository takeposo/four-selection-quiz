// 開発用エントリーポイント（npm start）
// HTML/CSS/JS は src/public から直接配信する。
const express = require('express');
const path = require('path');
const { createApp } = require('./appServer');
const { resolveDataDir, resolvePort } = require('./config');
const { listenWithFallback, printStartupInfo } = require('./listen');

const dataDir = resolveDataDir();
const app = createApp({
  dataDir,
  staticMiddleware: express.static(path.join(__dirname, 'public'))
});

listenWithFallback(app, resolvePort())
  .then((port) => printStartupInfo(port, dataDir))
  .catch((err) => {
    console.error('サーバーの起動に失敗しました:', err.message);
    process.exit(1);
  });
