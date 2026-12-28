<script setup lang="ts">
useSeoMeta({ title: `プライバシーポリシー｜${SITE.name}`, robots: 'noindex' })
</script>

<template>
  <div class="page-wrap legal-page">
    <header class="page-intro"><h1>プライバシーポリシー</h1><p>個人情報の取扱いについて</p></header>
    <article class="legal-document">
      <p>{{ SITE.name }}の運営者は、以下の方針に基づき、サービスの提供に必要な情報を取り扱います。運営者は<GradeLink to="/commercial-disclosure">特定商取引法に基づく表記</GradeLink>に記載しています。</p>
      <section><h2>取り扱う情報</h2><p>会員登録時のユーザー名とメールアドレス、認証情報、解答履歴、お気に入りを取り扱います。パスワードは復元できない形式で保存します。</p><p v-if="PAYMENTS_ENABLED">有料機能を提供する場合は、決済識別子と会員資格の状態も管理します。カード番号等は決済サービスが取り扱います。</p></section>
      <section><h2>利用目的</h2><p>認証、学習履歴の表示、お気に入りの保存、契約・決済と利用資格の管理、問い合わせ対応、不正利用の防止のために情報を利用します。</p></section>
      <section><h2>Cookieと接続情報</h2><p>ログイン状態を保持するためにCookieを使用し、ログアウト時に認証用Cookieとセッションを無効にします。安定した提供と不正利用の防止のため、接続元やアクセスに関する情報を取り扱います。</p></section>
      <section>
        <h2>アクセス解析（Google アナリティクス 4）</h2>
        <p>訪問数や再訪の傾向を調べてサイトを改善するため、トップページ、各級の学習ガイド、試験概要でGoogle LLCのGoogle アナリティクスを利用します。Cookieによる識別子、閲覧ページ、閲覧日時、端末やブラウザの情報などがGoogleに送信されます。通信時にはIPアドレスもGoogleに伝わります。</p>
        <p>計測するページのURLからは検索文字列とフラグメントを除きます。会員情報、問題文、解答、決済内容は計測項目に含めません。広告向けのパーソナライズは無効にしています。</p>
        <p><a href="https://policies.google.com/technologies/partner-sites?hl=ja">Googleによるデータの利用について</a>をご確認ください。対応ブラウザでは<a href="https://tools.google.com/dlpage/gaoptout?hl=ja">オプトアウト アドオン</a>で計測を停止できます。</p>
      </section>
      <section><h2>外部サービス</h2><p>画面の配信にNetlify、APIの稼働にFly.io、データの保管にNeon、決済と契約管理にStripeを利用します。これらの事業者がサービス提供に必要な範囲で情報を取り扱い、国外の設備で処理する場合があります。有料申込み時にはメールアドレスと本サービスの会員識別子をStripeへ送信します。本サービスはカード番号・有効期限・セキュリティコードを保存しません。</p><p>パスワード再設定メールの配送にGoogleのサービスを利用し、送信先メールアドレスと有効期限付きの再設定リンクをGoogleへ送信します。障害通知にはSentryを利用し、固定の障害メッセージ・分類・環境・イベント識別子・発生時刻を送信します。Sentryには利用者情報・認証情報・問題・解答・リクエストや例外の本文を送信しません。</p><p>世界遺産マップの地図表示にGoogle Maps Platformを利用します。世界遺産マップを開くと、IPアドレスや閲覧環境の情報がGoogleへ送信され、<a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">Googleのプライバシーポリシー</a>と<a href="https://maps.google.com/help/terms_maps/" target="_blank" rel="noopener noreferrer">Google マップ／Google Earth 追加利用規約</a>が適用されます。本サービスの会員情報・解答履歴はGoogleへ送信しません。</p></section>
      <section><h2>保存と削除</h2><p>アカウント削除の操作により、登録情報と関連する学習データを削除します。契約の解約だけではアカウントや学習記録は削除されません。決済に関する取引記録は、法令遵守、会計、不正利用や問い合わせへの対応に必要な範囲・期間で保持します。復旧用バックアップに含まれる情報は、バックアップの保持期間に従って順次削除されます。</p></section>
      <section><h2>開示・訂正等</h2><p>ご本人の情報の開示・訂正・削除等については、以下の問い合わせ先へご連絡ください。本人確認のうえ、法令に従って対応します。</p></section>
      <section><h2>お問い合わせ</h2><p v-if="SITE.contact_email"><a :href="`mailto:${SITE.contact_email}`">{{ SITE.contact_email }}</a></p><p v-else>公開前に運営者の問い合わせ先を設定してください。</p></section>
    </article>
  </div>
</template>
