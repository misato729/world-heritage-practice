# 世界遺産ラボ

世界遺産検定1級・準1級・2級の学習サービスです。日本と世界の遺産を、歴史・文化・自然のつながりから学べる演習基盤を用意しています。

公式2級テキスト（公開中の模試1〜10は第6版第2刷、非公開の模試11〜20は第5版第2刷）と公式一次資料に基づく、分野混在順の模試1〜20（各60問・四肢択一、計1200問）を教材正本に収録しています。2026年11月18日の依頼により模試11〜20は非公開（`private`）としました。2026年11月19日に模試1〜5を過去問準拠の改稿版へ差し替え、模試6〜10は改稿が終わるまで非公開としたため、当時の公開は模試1〜5の300問でした（[模試1〜3](docs/grade2-mocks-01-03-rework-release-20261119.md)・[模試4〜5](docs/grade2-mocks-04-05-rework-release-20261119.md)の記録）。同日、模試1〜5を公式テキスト第6版第2刷へ照合・改訂しました（[記録](docs/grade2-mocks-01-05-textbook-v6-20261119.md)）。サイドバーとトップの模試一覧では、模試11以降を「開発中」と表示します（準1級・1級は模試11以降）。各回の「その他」は5問・各2点とし、日本の推薦・登録動向、海外の新規登録、危機遺産、無形文化遺産、災害・保全などの書籍外の知識を扱います。模試11〜20は[問題・解答解説・解答用紙と開発反映記録](docs/grade2-mocks-11-20-20261114.md)、模試6〜10は[確認記録](docs/grade2-mocks-06-10-20261114.md)、模試1〜5は[改稿記録](docs/grade2-rework-20261112.md)を参照してください。初回の[模試2〜5の作成記録](docs/mock-exams-02-05-20261106.md)、模試1の[その他の改訂記録](docs/mock-exam-01-other-revision-20261106.md)と[分野混在化の改訂記録](docs/mock-exam-01-revision-20261105.md)は当時の版の履歴として保持します。

準1級は公式テキスト第2版第2刷と公式一次資料に基づく模試1〜10（各60問、計600問・2400肢）を専用開発DBへ登録しています。模試2〜10の[問題・解答解説・解答用紙と確認記録](docs/pre1-mocks-02-10-integration-20261114.md)、模試1の[記録](docs/pre1-mock-01-integration-20261114.md)を参照してください。準1級の登録入力は確認済みのローカル専用archiveで、初期seedの2級教材と区別して保持します。

1級模試1（90問・360肢・200点）は専用開発DBと本番に登録済みです。写真・地図・共通リードの下線と空欄、指示文からの開閉に対応しています。開発ではPC・スマートフォン幅で全90問を確認しました。[登録・表示確認記録](docs/grade1-mock-01-integration-20261116.md)と[本番配信記録](docs/grade1-mock-01-release-20261116.md)を参照してください。模試2〜10は[作成途中で中断](docs/grade1-mocks-02-10-progress-20261116.md)しています。

## 構成と機能

Nuxt 4 / NitroのTypeScript API / PostgreSQL 16を使用します。認証はBetter Auth、業務DBはPrisma、マイグレーションはPrisma Migrateです。

- 単一選択・正答1件の問題演習、回答後の正誤・解説・出典表示
- 会員登録・ログイン、回答履歴、間違えた問題の復習
- 管理者による問題の編集・公開、利用資格に応じたお気に入り
- 基礎知識、日本の遺産、世界の自然遺産、世界の文化遺産、その他の5大分類

表示ブロックは文章・引用・穴埋め・表に加え、共通リードの下線・空欄と、出典・ライセンス表示付きの写真・地図に対応しています。画像には拡大リンクを付けています。制限時間付きの受験と、試験全体の配点による得点集計は未実装です。

## ローカル起動

```bash
cp .env.example .env
# .envのDBパスワードと認証用シークレットを開発用の値に設定
docker compose up --build -d
```

ホームは `http://localhost:3110` です。独立したComposeプロジェクト `world-heritage-practice` とDB `world_heritage_development` を使用します。既存サービスの環境変数・利用者・DBをコピーしないでください。

初回起動でPrismaのマイグレーションを適用します。developmentでのseedは、設定から大分類をDBへ同期します。教材JSONは2級模試1〜20の1200問で、模試11〜20は非公開（`private`）として投入されます。空の開発DBにだけ教材を投入し、既存の教材問題を上書きしません。

## 設定と教材

| 場所 | 役割 |
| --- | --- |
| `config/exam.json` | 名称、配色、試験構成、分類、公開状況の案内 |
| `content/questions.json` | 教材の正本。2級模試1〜20の1200問（公開は改稿版の模試1〜10、模試11〜20は非公開） |
| DBの `major_categories` | 設定から同期する5大分類のコード・表示名・表示順 |
| `frontend/test-support/` | テスト内だけで使う合成データ生成 |
| `past-exam/` / `textbook/` / `local-only/` | ローカル専用資料。GitとDockerから除外 |

教材は問題・解答解説をMarkdownで作成し、内容と利用条件の確認後に別途登録します。資料PDFや抽出本文をリモートへ送らないでください。問題を公開する際は `site.notice` の案内も更新します。

大分類は設定ファイルを正本とし、DBへ次のコマンドで同期します。再実行しても同じ行を重複登録・不要更新しません。既存の設定外分類は削除しません。

```bash
docker compose exec frontend npm run operations -- categories:sync
```

分類登録の実施結果は[大分類のDB登録](docs/categories-db-20261105.md)に記録しています。

各級の模試1〜3は無料、4以降は全級共通の月額500円（税込）の対象です。2026年11月15日に本番運用と月額プランの申込み受付を開始しました。現在の公開先は[世界遺産ラボ](https://world-heritage.misato-lab.com)です。現在は2級の模試1〜10（改稿版）、準1級の模試1〜10、1級の模試1〜10を公開しています。2級模試6〜10も第6版第2刷に合わせて改稿しました。2級模試11〜20は2026年11月18日から非公開です（[非公開化の記録](docs/grade2-mocks-11-20-private-20261118.md)）。2級模試11〜20の追加は[本番反映記録](docs/grade2-mocks-11-20-release-20261115.md)、配信先・Stripe設定・検証範囲・残る運用事項は[初回の本番配信記録](docs/deployment-20261115.md)を参照してください。

パスワード再設定メールと、既存APIの固定カテゴリに対するSentry障害通知も本番で有効にしています。設定先・実配送と通知の確認結果・運用範囲は[メール・障害通知の設定記録](docs/mail-notifications-20261115.md)を参照してください。

1級・準1級・2級を一つのアプリで扱い、この世界遺産ラボを3級種共通のサブスクリプションにしています。[設計方針](docs/multi-grade-subscription-design.md)と[実装記録](docs/multi-grade-subscription-implementation.md)を参照してください。

## 検証と構成

対応Node.jsは `frontend/package.json` の `engines` に従ってください。

```bash
npm --prefix frontend ci
node --experimental-strip-types scripts/check-template.mjs
node scripts/check-private-sources.mjs
npm --prefix frontend run schema:check
npm --prefix frontend test
npm --prefix frontend run typecheck
npm --prefix frontend run build
```

DB/APIとPlaywrightは、合成データだけを使う独立したtest用DBで実行します。[検証手順](docs/testing.md)、[構成](docs/architecture.md)、[カスタマイズ](docs/customization.md)、[初期構築の記録](docs/setup-20261105.md)を参照してください。

## 試験情報と派生元

試験形式・学習範囲・配点比率は[世界遺産検定2級の公式案内](https://www.sekaken.jp/each_grade/ex_class2/)と[受検の目安](https://www.sekaken.jp/each_grade/criterion/)を2026年11月5日に確認しています。本サイトは独自の学習サービスです。

派生元は [exam-practice-template](https://github.com/misato729/exam-practice-template)、取得時コミットは `9ce93c6c07f746cd5f084ff2b874c1773919eb4b` です。派生元の運用履歴・完了記録・認証情報・教材を引き継がず、新しい履歴から開始しています。
