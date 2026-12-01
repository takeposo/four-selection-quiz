#!/usr/bin/env bun
// スタンドアローン実行ファイルをビルドする。
//
//   bun scripts/build-standalone.js                 # 全ターゲット
//   bun scripts/build-standalone.js bun-darwin-arm64 # 指定ターゲットのみ
//
// 出力: dist/<ターゲット名>/four-selection-quiz(.exe)
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT, 'src', 'public');
const GENERATED_DIR = path.join(ROOT, 'src', 'generated');
const DIST_DIR = path.join(ROOT, 'dist');
const APP_NAME = 'four-selection-quiz';

const ALL_TARGETS = [
  'bun-darwin-arm64',
  'bun-windows-x64',
  'bun-linux-x64',
  'bun-linux-arm64'
];

// 実行ファイルに埋め込む静的ファイル（mp3 は外部ファイルなので含めない）
const EMBEDDED_FILES = {
  'index.html': 'text/html; charset=utf-8',
  'style.css': 'text/css; charset=utf-8',
  'app.js': 'application/javascript; charset=utf-8'
};

function generateAssetsModule() {
  const assets = {};
  for (const [file, type] of Object.entries(EMBEDDED_FILES)) {
    assets[`/${file}`] = { type, body: fs.readFileSync(path.join(PUBLIC_DIR, file), 'utf8') };
  }
  fs.mkdirSync(GENERATED_DIR, { recursive: true });
  fs.writeFileSync(
    path.join(GENERATED_DIR, 'assets.js'),
    '// 自動生成ファイル（scripts/build-standalone.js）。編集しないでください。\n' +
      `module.exports = ${JSON.stringify(assets, null, 2)};\n`
  );
}

function build(target) {
  const outDir = path.join(DIST_DIR, target.replace(/^bun-/, ''));
  const outfile = path.join(outDir, target.includes('windows') ? `${APP_NAME}.exe` : APP_NAME);
  fs.mkdirSync(outDir, { recursive: true });

  console.log(`\n=== ${target} -> ${path.relative(ROOT, outfile)}`);
  // bun で実行されていればその bun 自身を使う（npx bun 経由でも動くように）
  const bunBin = process.versions.bun ? process.execPath : 'bun';
  const result = spawnSync(
    bunBin,
    ['build', 'src/standalone.js', '--compile', '--minify', `--target=${target}`, `--outfile=${outfile}`],
    { cwd: ROOT, stdio: 'inherit' }
  );
  if (result.status !== 0) {
    throw new Error(`${target} のビルドに失敗しました`);
  }
}

const requested = process.argv.slice(2);
const unknown = requested.filter((t) => !ALL_TARGETS.includes(t));
if (unknown.length) {
  console.error(`不明なターゲット: ${unknown.join(', ')}\n利用可能: ${ALL_TARGETS.join(', ')}`);
  process.exit(1);
}

generateAssetsModule();
for (const target of requested.length ? requested : ALL_TARGETS) {
  build(target);
}
