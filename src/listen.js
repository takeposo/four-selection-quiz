const os = require('os');
const fs = require('fs');
const path = require('path');
const { EXCEL_FILE, SOUND_FILES } = require('./appServer');

const MAX_PORT_TRIES = 10;

/**
 * 指定ポートで待ち受ける。使用中なら次の番号を順に試す。
 * @returns {Promise<number>} 実際に待ち受けたポート番号
 */
function listenWithFallback(app, startPort) {
  return new Promise((resolve, reject) => {
    const tryListen = (port, remaining) => {
      const server = app.listen(port);
      server.once('listening', () => resolve(port));
      server.once('error', (err) => {
        if (err.code === 'EADDRINUSE' && remaining > 1) {
          console.warn(`ポート ${port} は使用中のため ${port + 1} を試します`);
          tryListen(port + 1, remaining - 1);
        } else {
          reject(err);
        }
      });
    };
    tryListen(startPort, MAX_PORT_TRIES);
  });
}

/** 同じネットワーク上の端末（スマホ等）からアクセスするための IPv4 アドレス一覧 */
function getLanAddresses() {
  const result = [];
  for (const list of Object.values(os.networkInterfaces())) {
    for (const addr of list || []) {
      if (addr.family === 'IPv4' && !addr.internal) {
        result.push(addr.address);
      }
    }
  }
  return result;
}

/** 起動時の案内を表示する */
function printStartupInfo(port, dataDir) {
  console.log(`サーバーが起動しました: http://localhost:${port}`);
  for (const ip of getLanAddresses()) {
    console.log(`  同じネットワークの端末から: http://${ip}:${port}`);
  }
  console.log('');
  console.log(`データフォルダ: ${dataDir}`);
  for (const file of [EXCEL_FILE, ...SOUND_FILES]) {
    const exists = fs.existsSync(path.join(dataDir, file));
    console.log(`  ${exists ? '[あり]' : '[なし]'} ${file}`);
  }
  if (!fs.existsSync(path.join(dataDir, EXCEL_FILE))) {
    console.log(`\n※ ${EXCEL_FILE} をデータフォルダに置いてからブラウザで「開始」してください。`);
  }
}

module.exports = { listenWithFallback, printStartupInfo };
