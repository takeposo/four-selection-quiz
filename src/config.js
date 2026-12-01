const path = require('path');

/**
 * Bun でコンパイルされた単一実行ファイルとして動いているかを判定する。
 * node / bun コマンド経由で起動した場合は false。
 */
function isStandalone() {
  const exe = path.basename(process.execPath).toLowerCase();
  return !['node', 'node.exe', 'bun', 'bun.exe'].includes(exe);
}

/**
 * 外部から与えるファイル（quizzes.xlsx / quiz.mp3 / answer.mp3 / quiz_state.json）を置くフォルダ。
 * 優先順位:
 *   1. 環境変数 QUIZ_DATA_DIR
 *   2. スタンドアローン実行時は実行ファイルと同じフォルダ
 *   3. それ以外（npm start）はカレントディレクトリ
 */
function resolveDataDir() {
  if (process.env.QUIZ_DATA_DIR) {
    return path.resolve(process.env.QUIZ_DATA_DIR);
  }
  if (isStandalone()) {
    return path.dirname(process.execPath);
  }
  return process.cwd();
}

const DEFAULT_PORT = 3300;

function resolvePort() {
  const port = parseInt(process.env.PORT, 10);
  return Number.isInteger(port) && port > 0 ? port : DEFAULT_PORT;
}

module.exports = {
  isStandalone,
  resolveDataDir,
  resolvePort,
  DEFAULT_PORT
};
