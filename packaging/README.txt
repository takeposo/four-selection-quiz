Four Selection Quiz（四択クイズ）

■ 使い方
1. このフォルダに次のファイルを置いてください（実行ファイルと同じ場所）。
   - quizzes.xlsx … 問題リスト（必須）。sample-quizzes.xlsx を名前変更して試せます。
   - quiz.mp3     … 出題時の音（任意）
   - answer.mp3   … 正解表示時の音（任意）
2. 実行ファイルを起動します。
   - Windows : four-selection-quiz.exe をダブルクリック
   - macOS   : four-selection-quiz をダブルクリック（ターミナルが開きます）
   - Linux   : ターミナルで ./four-selection-quiz
3. ブラウザが自動で開きます。開かない場合は表示された URL を開いてください。
   同じネットワークのスマホ等からは、表示された http://192.168.x.x:3300 などでアクセスできます。
4. 終了するときはウィンドウを閉じるか Ctrl+C を押してください。

■ 補足
- 出題済みの記録は同じフォルダの quiz_state.json に保存されます。
- 環境変数 PORT でポート番号（既定 3300）、QUIZ_DATA_DIR でデータフォルダを変更できます。
- 環境変数 NO_BROWSER=1 を指定するとブラウザを自動で開きません。
