# AGENTS.md

このリポジトリで作業するエージェント・開発者向けの引き継ぎメモ。利用者向けの説明は [README.md](README.md) を参照。

## アプリの概要

Excel（`quizzes.xlsx`）から四択クイズを読み込み、ブラウザで出題する Web アプリ。司会者が画面に問題を出す用途で、効果音（出題音・正解音）を鳴らす。同じ LAN のスマホ等からもアクセスして使う（スマホ表示対応済み）。

- 難易度別（易しい / 普通 / 難しい）、ジャンル別、一覧から選択の 3 通りで出題
- 出題済みの問題は二度出さない。出題済み ID は `quiz_state.json` に保存し、再起動後も保持
- 正解・解説は出題時には返さず、`action: 'getAnswer'` で後から取得する（クライアントに先に正解を渡さない設計を維持すること）

## 構成

| パス | 役割 |
|----|----|
| `src/appServer.js` | `createApp({ dataDir, staticMiddleware })`。API ルートと mp3 配信。開発用・配布用の共通部分 |
| `src/server.js` | 開発用エントリー（`npm start`）。`src/public` を `express.static` で配信 |
| `src/standalone.js` | 単一実行ファイル用エントリー。埋め込み済み HTML/CSS/JS を配信し、ブラウザを自動で開く |
| `src/config.js` | データフォルダ・ポートの決定、スタンドアローン実行かの判定 |
| `src/listen.js` | ポート使用中なら +1 して再試行（最大 10 回）、起動時に LAN の URL と外部ファイルの有無を表示 |
| `src/quizLoader.js` | SheetJS で Excel の 1 枚目のシートを読む。全角数字・時刻セルを正規化 |
| `src/quizManager.js` | 難易度別・ジャンル別に分けてシャッフルし、出題済みを管理 |
| `src/public/` | フロントエンド（HTML/CSS/Vanilla JS）。`app.js` から `/api/*` を呼ぶ |
| `scripts/build-standalone.js` | Bun で各 OS 向け実行ファイルを作る |
| `scripts/add-samples.js` | `sample-quizzes.xlsx` にサンプル問題を追加する。ファイルが無ければタイトル行・ヘッダー行付きで新規作成する。既存ファイルに対して実行すると同じ問題が重複して追加される |
| `packaging/` | 配布 zip に同梱する `README.txt`、macOS 署名用 `entitlements.plist` |
| `.github/workflows/build-standalone.yml` | 各 OS 向けのビルド・署名・起動確認・Release |
| `quiz.service.template` | Linux サーバーで常駐させる systemd 用テンプレート（`yarn start`） |

API: `GET /api/initialize`（`?reset=true` で出題済みの記録を消去）, `GET /api/genres`, `GET /api/stats`, `GET /api/quizzes?difficulty=&genre=`, `POST /api/quiz`（body: `difficulty` / `genre` / `action: 'getAnswer' | 'getById'` + `quizId`）。

## Excel の形式

- **1 行目はタイトル、2 行目はヘッダー、3 行目からがデータ**（`quizLoader.js` は先頭 2 行を読み飛ばす）
- 列: A=ID, B=問題文, C〜F=選択肢 1〜4, G=正解番号（1〜4、全角も可）, H=解説, I=難易度（空なら「普通」）, J=ジャンル（任意）
- ジャンル一覧では「未選択」「その他」が末尾に並ぶ
- `sample-quizzes.xlsx` はこの形式のサンプル（5 問、ジャンル付き）。作り直すときはファイルを削除してから `node scripts/add-samples.js` を実行する。配布 zip にも同梱される

## 外部ファイルとデータフォルダ

`quizzes.xlsx`、`quiz.mp3`（出題音）、`answer.mp3`（正解音）、`quiz_state.json` はデータフォルダに置く。mp3 は著作権の都合でリポジトリに含めず、`.gitignore` で除外している。

データフォルダの決まり方（`src/config.js`）:
1. 環境変数 `QUIZ_DATA_DIR`
2. スタンドアローン実行時は実行ファイルと同じフォルダ（`path.dirname(process.execPath)`）
3. それ以外はカレントディレクトリ

スタンドアローン実行かどうかは `process.execPath` のファイル名が `node` / `bun` 以外かで判定している。開発時は mp3 がデータフォルダに無くても `src/public/*.mp3` が使われる。

その他の環境変数: `PORT`（既定 3300）、`NO_BROWSER=1`（ブラウザを自動で開かない）。

## コマンド

```bash
npm install
npm start                # 開発用サーバー（http://localhost:3300）
npm test                 # node:test。glob 指定のため Node 21 以上が必要
bun run build            # 全ターゲットをビルド → dist/<os>-<arch>/
bun run build:mac        # bun-darwin-arm64 のみ（build:win / build:linux もある）
```

この Mac には Bun をインストールしておらず、`npx -y bun scripts/build-standalone.js` で動作確認した（Bun 1.4.5）。

## スタンドアローン化（Bun）

- `bun build --compile` で単一実行ファイルを作る。Mac 1 台から全 OS 向けにクロスビルドできる
- ターゲット: `bun-darwin-arm64`, `bun-windows-x64`, `bun-linux-x64`, `bun-linux-arm64`。**Intel Mac 版は不要とユーザーが判断したので外した**
- ビルドスクリプトは `src/public` の `index.html` / `style.css` / `app.js` を文字列として `src/generated/assets.js` に書き出し、それを `src/standalone.js` が `require` する（`src/generated/` と `dist/` は gitignore 対象）
- **`src/public` に静的ファイルを追加したら、`scripts/build-standalone.js` の `EMBEDDED_FILES` にも追加すること**。追加しないと実行ファイル版では 404 になる
- ダブルクリックで起動した場合にエラーでウィンドウがすぐ閉じないよう、起動に失敗したときは Enter を待ってから終了する
- 実行ファイルのサイズは 1 つあたり約 90〜120MB

## CI（GitHub Actions）

`.github/workflows/build-standalone.yml`

- 起動条件: `v*` タグの push（GitHub Release まで作成）と手動実行（Artifacts に保存）。main への push だけでは動かない
- マトリクス: macos-arm64（`macos-latest`）、windows-x64、linux-x64 は各 OS のランナーでビルドし、起動確認（smoke test）まで行う。linux-arm64 は ubuntu 上でクロスビルドのみ
- 各 OS のランナーを使う理由は、署名をその OS でしか行えないことと、署名後の実行ファイルを実際に起動して確認するため
- 署名: Secrets（`MACOS_CERTIFICATE_P12` など。一覧は README）が登録されていれば Developer ID 署名と公証、Windows は Authenticode 署名を行う。未登録なら macOS は ad-hoc 署名、Windows は未署名で警告を出して続行する
- 使用アクションは Node.js 24 で動く版に更新済み（checkout@v7, upload-artifact@v7, download-artifact@v8, setup-bun@v2）。v4 系は Node.js 20 で警告が出ていた。更新後の実行で警告が消えたことを確認済み
- Bun のバージョンは 1.4.5 に固定

## 現在の状況と未解決事項（2026-12-02 時点）

- **macOS arm64 ランナーは割り当てが不安定**: 2026-12-01 に「The job was not acquired by Runner of type hosted even after multiple attempts」で 2 回失敗した（約 15 分待ってキャンセル）。同じ日のその後の実行（run 46685033981）では全ジョブ成功したが、macOS だけ約 5 分遅れて始まり、GitHub から「Due to capacity constraints, jobs targeting macOS arm64 runners may experience longer queue times」の通知が出ていた。原因は GitHub 側の macOS ランナー不足で、ワークフローの問題ではない。失敗したら「Re-run failed jobs」で再実行する。**ユーザーの方針: ワークフローは変えない**（Mac 版を Linux ランナーでクロスビルドする案、`macos-15` に固定する案は提示済みだが採用していない）
- 署名用の Secrets は未登録（Apple Developer ID・Windows のコード署名証明書とも無し）
- 起動確認の状況: macos-arm64 / windows-x64 / linux-x64 は CI の起動確認に成功（2026-12-01 の実行）。linux-arm64 は未確認（クロスビルドのみ）
- README の「必要なもの: Node.js v14 以上」は古い。`npm test` には Node 21 以上が必要

## 作業の決まりごと

- コメント、ログ、エラーメッセージ、ドキュメントは日本語で書く
- CommonJS（`require`）で書く。`src/public` はビルドツールを使わない Vanilla JS
- コミットや push はユーザーが自分で行うことが多い。依頼されない限り行わない
- 開発用（`npm start`）と配布用（実行ファイル）の両方で動くことを保つ。共通の処理は `appServer.js` に置く
