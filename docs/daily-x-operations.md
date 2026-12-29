# 今日の一問のX投稿

毎日日本時間8時7分に実行予定。GitHub側で遅延する場合がある。サイトの当日分を取得し、日付・ID・本文・選択肢順を確認する。投稿内容は月日、見出し、設問、四択のみ。Xの認証先を users/me で確認するため、通常はユーザー取得1回とURLなし投稿1回が発生する。

## 有効化前の確認

1. 公開の承認後、今日の一問のサイト機能と問題プール、投稿スクリプトとテスト、ワークフローがmainに反映されていることを確認する。Actions変数 DAILY_X_ENABLED は無効のままにする。
2. Actions の Daily question on X から main で Run workflow を実行。公開APIと原稿の照合のみを行い、Xには接続しない。ローカルでは Node 24 で node scripts/daily-x.mjs --check が同じ照合を行う。
3. OAuth 2.0 機密クライアントの読み書き設定で http://127.0.0.1:18729/callback を指定する。X_CLIENT_ID、X_CLIENT_SECRET を Actions Secrets に保存する。OAuth 1.0a 用のコンシューマーキーは使わない。
4. 対象リポジトリだけに Secrets の書き込み権限を付けた GitHub fine-grained token を X_SECRET_WRITER に登録する。期限前に更新する。この権限は同じリポジトリ内の他のシークレットにも書き込み可能なため、投稿ステップ以外に渡さない。
5. MacでGitHub CLIのログイン、X利用残高、支出上限を確認し、リポジトリ直下で `node scripts/daily-x-connect.mjs` を実行する。XのクライアントIDとシークレットを非表示の入力欄に入れ、対象アカウントで認可する。ブラウザから端末内に戻り、投稿先確認後に X_REFRESH_TOKEN を登録する。投稿は行わない。以後、更新されたトークンを保存してから投稿する。更新後の保存失敗時は再認可が必要になる場合がある。
6. 運用開始の承認後に限り、リポジトリのActions変数 DAILY_X_ENABLED を true にする。停止する場合は false にし、実行中のジョブも確認する。

## 障害時

定期実行の初回だけが対象。JST日付ごとにActionsキャッシュで実行IDを予約し、再取得して照合する。予約後の失敗では欠番を許容する。キャッシュの削除や消失時は重複防止を保証できない。通信結果が不明なら投稿先を確認し、予約削除や再送は行わない。

## 2026年12月29日 OAuth 1.0a 旧版のローカル検証

- Node 22.15.1 の型除去オプションで投稿・出題テスト9件合格。30問の公開形式、日付切替、手動時の無送信、誤アカウント、認証情報不足、通信失敗時の再送なしを模擬検証。資料保護検査成功。
- YAML読込とSecrets参照ステップの限定を確認。予約判定のシェルを抽出し、本人・別実行・欠損・完全一致なしの4ケース合格。
- 独立レビューで他実行の予約誤認を指摘。ローカルの予約ファイルを消して再取得し、実行ID照合を必須に変更。投稿関数でも条件を検査し、再レビュー合格。
- 本番APIは名前解決エラーで未確認。GitHub上の実行、X認証、投稿、課金の実測は対象外。

対象のSHA-256

```
ea7066a60e25542caa6171bae8526eb6955d5f68640e66d31380edc3338bc076  scripts/daily-x.mjs
0bdfb8d79ebe1e2c7122f43d098e7483e8596a4ca2228375544c30d0fc411cc4  scripts/daily-x.test.mjs
0c6cff921376c968bde46fcfabcd16864fe8c57731512de0316a3113523499e5  .github/workflows/daily-question.yml
c1e06defabf78e8b37933366ce27703aa99706b20eda1dab7b62187610435227  frontend/server/services/daily-question.ts
701ff4ea7f899988e3014a3c883a2e07c29242de3a0463d76e05bc4f60682c44  content/daily/grade2.json
```
