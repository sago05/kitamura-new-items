# キタムラ中古新着アプリ

カメラのキタムラの中古新着（更新日順）を、GitHub Actionsが30分ごとに
チェックして `data/items.json` に追加していきます。
スマホではGitHub Pagesのページを開くと、新着が上から並んで見られます。

## 仕組み

- `.github/workflows/update.yml` … 30分ごとに自動実行
- `scripts/fetch.mjs` … キタムラの一覧を取得して新着だけ追加
- `data/items.json` … 追加された商品のリスト（新しい順、最大500件）
- `index.html` … スマホで見る画面（NEWバッジ、商品名で絞り込み）

## セットアップ

1. GitHubで新しいリポジトリを作る（Publicがおすすめ。ActionsとPagesが無料で使えます）
2. このフォルダの中身をリポジトリに入れる
3. リポジトリの Settings → Actions → General で
   「Workflow permissions」を **Read and write permissions** にする
4. Settings → Pages で、Branch を `main` / `(root)` にして保存する
5. Actions タブで「キタムラ新着を更新」を開き、Run workflow で1回手動実行する
6. PagesのURL（`https://<ユーザー名>.github.io/<リポジトリ名>/`）をスマホで開く
7. ブラウザのメニューから「ホーム画面に追加」するとアプリのように使えます

## 注意

- GitHub Actionsの定期実行は、混雑時に数分〜遅れることがあります
- 60日間リポジトリに動きがないと定期実行が止まる場合があります
  （そのときはActionsタブから再開できます）
- 絞り込み条件を変えたいときは、ワークフローの環境変数 `KITAMURA_URL` に
  キタムラで絞り込んだ一覧ページのURLを設定してください
- サイトのページ形式が変わると取得できなくなる場合があります
