# Four Selection Quiz

Excelファイルから四択クイズを読み込んで出題するWebアプリケーションです。

## 機能

- Excelファイルから問題を読み込み
- 難易度別（易しい、普通、難しい）にクイズをキャッシュ
- 難易度ボタンの表示/グレイアウト制御
- 正解表示と解説表示
- 同じクイズは2度表示しない
- すべてのクイズ終了時に終了画面を表示

## セットアップ

### 必要なもの
- Node.js (v14以上)
- npm

### インストール

```bash
npm install
```

## 音声ファイルについて
音声ファイルは著作権の関係でパッケージに含まれていません。自身で利用可能な音声ファイルを用意した後、以下のパスに保存してください。

- 問題の出題時に鳴る音: `src/public/quiz.mp3`
- 正解表示の際になる音: `src/public/answer.mp3`

## 使い方

### 1. Excelファイルの準備

プロジェクトのルートディレクトリに `quizzes.xlsx` というファイルを配置してください（スタンドアローン実行ファイルの場合は実行ファイルと同じフォルダ）。
`sample-quizzes.xlsx` をコピーして名前を変えると、そのまま試せます。

先頭のシートだけを読み込みます。**1 行目はタイトル、2 行目はヘッダーとして読み飛ばし、3 行目からを問題として扱います。**

| 行 | 内容 |
|----|----|
| 1 | タイトル（自由な文字列。例: 四択クイズ 問題リスト） |
| 2 | ヘッダー（下表の「内容」を列名として書く） |
| 3〜 | 問題データ（1 行に 1 問） |

列の形式：
| 列 | 内容 | 例 | 備考 |
|----|------|----|----|
| A | 識別番号 | 1 | 必須。重複しない値にする |
| B | 問題文 | 日本の首都は？ | 必須 |
| C | 選択肢１ | 大阪 | 必須 |
| D | 選択肢２ | 京都 | 必須 |
| E | 選択肢３ | 東京 | 必須 |
| F | 選択肢４ | 神戸 | 必須 |
| G | 正解の選択肢番号 | 3 | 必須。1〜4（全角数字も可） |
| H | この問題の解説 | 東京は日本の首都です。 | 任意 |
| I | 問題の難易度 | 易しい | 任意。易しい / 普通 / 難しい（空なら普通） |
| J | ジャンル | 地理 | 任意。ジャンル別の出題に使う。「未選択」「その他」は一覧の末尾に並ぶ |

必須の列が欠けている行や、正解番号・難易度が不正な行は読み飛ばされます（サーバーのログに警告が出ます）。

### 2. サーバーの起動

```bash
npm start
```

ブラウザで `http://localhost:3300` にアクセスしてください（ポートが使用中の場合は 3301, 3302… を順に試します）。

## スタンドアローン実行ファイル（Windows / macOS / Linux）

[Bun](https://bun.sh) の `bun build --compile` で、Node.js 不要の単一実行ファイルを作成できます。
HTML/CSS/JS は実行ファイルに埋め込まれ、以下のファイルは**実行ファイルと同じフォルダ**から読み込みます。

| ファイル | 内容 |
|----|----|
| `quizzes.xlsx` | 問題リスト（必須） |
| `quiz.mp3` / `answer.mp3` | 出題音・正解音（任意） |
| `quiz_state.json` | 出題済みの記録（自動生成） |

起動するとブラウザが自動で開き、同じネットワークの端末向け URL もコンソールに表示されます。

| 環境変数 | 内容 |
|----|----|
| `PORT` | 待ち受けポート（既定 3300） |
| `QUIZ_DATA_DIR` | 上記ファイルを置くフォルダを変更 |
| `NO_BROWSER=1` | ブラウザを自動で開かない |

### ローカルでビルド

```bash
bun install
bun run build          # 全OS向け（Mac 1台から Windows/Linux 向けもクロスビルド可能）
bun run build:win      # Windows のみ（build:mac / build:linux も可）
```

出力先は `dist/<os>-<arch>/` です。

### GitHub Actions でビルド・配布

`.github/workflows/build-standalone.yml` は **マトリクスビルド** で、OS ごとのランナー（GitHub が用意する仮想マシン）を並列に起動し、それぞれでビルド・署名・起動確認・zip 化を行います。

| 配布物 | ランナー | 起動確認 |
|----|----|----|
| `four-selection-quiz-macos-arm64.zip`（Apple Silicon Mac） | macos-latest | あり |
| `four-selection-quiz-windows-x64.zip` | windows-latest | あり |
| `four-selection-quiz-linux-x64.zip` | ubuntu-latest | あり |
| `four-selection-quiz-linux-arm64.zip`（Raspberry Pi 等） | ubuntu-latest（クロスビルド） | なし |

Bun は 1 台の PC から全 OS 向けにクロスビルドできますが、macOS の署名・公証は macOS 上、Windows の署名は Windows 上でしか行えないため、OS ごとのランナーで実行しています。

各ランナーでの処理の流れ:

1. `bun scripts/build-standalone.js <ターゲット>` でビルド
2. 署名（macOS: `codesign` / Windows: `signtool`。証明書が未登録ならスキップ）
3. 署名後の実行ファイルを `sample-quizzes.xlsx` と一緒に起動し、`/api/initialize` が成功するか確認
4. 実行ファイル・`packaging/README.txt`・`sample-quizzes.xlsx` を zip にまとめる
5. macOS のみ、zip を Apple の公証サービスに提出（`notarytool`）

#### 使い方

1. **ワークフローを GitHub に置く**: `.github/workflows/build-standalone.yml` をコミットして push します。これだけで GitHub の Actions タブにワークフローが表示されます。
2. **試しにビルドする（手動実行）**: GitHub のリポジトリ画面 → **Actions** → **Build standalone executables** → **Run workflow** を押します。完了後、実行結果ページ下部の **Artifacts** から OS ごとの zip をダウンロードできます（保存期間は既定で 90 日）。
3. **リリースとして公開する**: バージョンタグを push すると、全 OS のビルド完了後に GitHub Release が作成され zip が添付されます。

   ```bash
   git tag v1.0.0
   git push origin v1.0.0
   ```

4. **（任意）署名用の証明書を登録する**: リポジトリの **Settings → Secrets and variables → Actions → New repository secret** で次の Secrets を登録すると、次回以降のビルドから自動で署名されます。

| Secret | 内容 |
|----|----|
| `MACOS_CERTIFICATE_P12` | Developer ID Application 証明書（.p12）を base64 化したもの |
| `MACOS_CERTIFICATE_PASSWORD` | .p12 のパスワード |
| `MACOS_SIGN_IDENTITY` | 例: `Developer ID Application: Your Name (TEAMID)` |
| `APPLE_ID` / `APPLE_APP_PASSWORD` / `APPLE_TEAM_ID` | 公証（notarization）用の Apple ID・App 用パスワード・チーム ID |
| `WINDOWS_CERTIFICATE_PFX` | コード署名証明書（.pfx）を base64 化したもの |
| `WINDOWS_CERTIFICATE_PASSWORD` | .pfx のパスワード |

証明書ファイルの base64 化は次のコマンドで行い、出力をそのまま Secret の値に貼り付けます。

```bash
base64 -i certificate.p12 | pbcopy                                            # macOS
[Convert]::ToBase64String([IO.File]::ReadAllBytes("cert.pfx")) | Set-Clipboard  # Windows (PowerShell)
```

#### 署名しない場合

Secrets が未登録でもビルドは成功します（macOS は ad-hoc 署名、Windows は未署名）。ただし配布先で次の警告が出るので、利用者に回避方法を伝えてください。

- **macOS**: 「開発元を検証できないため開けません」→ Finder で実行ファイルを右クリック →「開く」。それでも開けない場合はターミナルで `xattr -d com.apple.quarantine four-selection-quiz`
- **Windows**: 「Windows によって PC が保護されました」（SmartScreen）→「詳細情報」→「実行」

## 技術スタック

- **フロントエンド**: HTML5, CSS3, Vanilla JavaScript
- **バックエンド**: Node.js, Express.js
- **データ処理**: xlsx (Excel読み込み)
- **配布**: Bun (`bun build --compile`)

## ファイル構成

```
four-selection-quiz/
├── package.json
├── README.md
├── .github/workflows/
│   └── build-standalone.yml  # 各OS向けビルド・署名・リリース
├── packaging/             # 配布物に同梱する README / macOS 署名用 entitlements
├── scripts/
│   └── build-standalone.js   # スタンドアローン実行ファイルのビルド
├── src/
│   ├── server.js          # 開発用エントリー（npm start）
│   ├── standalone.js      # 実行ファイル用エントリー（静的ファイル埋め込み）
│   ├── appServer.js       # Express アプリ（API 定義）
│   ├── config.js          # データフォルダ・ポートの決定
│   ├── listen.js          # 起動処理（ポート自動選択・案内表示）
│   ├── quizLoader.js      # Excel ファイル読み込み
│   ├── quizManager.js     # クイズ管理
│   └── public/
│       ├── index.html     # メインページ
│       ├── style.css      # スタイルシート
│       └── app.js         # クライアント JavaScript
└── quizzes.xlsx           # Excelクイズファイル（ユーザー準備）
```
