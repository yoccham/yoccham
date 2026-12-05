# FORM & PLAY

瀧澤よつばの個人サイトです。Portfolio、制作サービス、Web作品、Minecraftファンサイト、ポッコ、ちゃむちゃむを収録しています。Minecraftは独自の経験値スクロールバーを使います。

## 更新先

サイトは「書類 → ChatGPT → 個人サイト運営」で編集・確認します。ページや素材はこのフォルダ内の `dist/` にあります。NAS側のファイルは現状のまま保管し、今後の更新では変更しません。

## 開き方

Finderから「サイトを開く.command」をダブルクリックすると、既定のブラウザでPortfolioが開きます。このフォルダを移動する場合は、中身をまとめて移動してください。プレビューを終了するには、開いたターミナルで Control+C を押します。

画像、動画、表示用の3Dモデル、各ページは同梱されており、プレビューはNASを参照しません。Minecraftの外部埋め込みや一部の試聴、外部サイトへのリンクはインターネット接続が必要です。

## ガイドと利用条件

- Minecraftのゲーム紹介から、現世・ネザー・ジ・エンド、ボスと強敵、バイオーム、構造物を解説する `dist/home/minecraft/about.html` を開けます。解説の基準バージョンと参照資料はガイドに記載しています。
- サイト共通の利用条件は `dist/home/license/` と `dist/home/en/license/` にあります。公開ページを追加する際は、ページの言語に合う利用条件へのリンクを設けます。オリジナル画像の外部利用時に必要なクレジットは、利用条件ページで案内します。第三者の素材には権利者の条件を案内します。

## 制作サービス

日英の制作サービスページは、静止画1カットなど制作範囲を示した参考予算を掲載します。掲載額はスタートアップ価格で、今後変更になる場合があります。制作費は相談後の個別見積もりで決まります。受付状況と参考予算を変更するときは、日本語版の `dist/home/services/` と英語版の `dist/home/en/services/` で意味と金額をそろえます。新しい制作見本は日英のPortfolioに各2カットを掲載し、対応する制作カテゴリの料金案内と相互にリンクします。画像は `dist/home/assets/media/studio-studies/` のWebPを共用します。制作見本は工程と範囲を示すもので、正式料金は相談後の個別見積もりです。編集用のBlender原本は公開用の `dist/` に置きません。

## ファイル

- `dist/` に閲覧用のHTML、CSS、JavaScript、画像、動画、モデルなどが入っています。
- `preview.py` はこのMacでだけ開けるプレビューを起動します。Python 3.9以降が必要です。
- `compressed-models.json` は3Dモデルに対応する圧縮ファイルと分割ファイルの一覧です。MacのプレビューとCloudflare Workersがファイルを順につなぎ、同じGLBのURLで配信します。

## 検索エンジン向け設定

公開先は `https://yoccham.com` です。GitHubの `yoccham/yoccham` の `main` を Cloudflare Workers Builds が本番に反映します。公開用ファイルは `dist/` にあり、`robots.txt` と `sitemap.xml` は公開サイトのルートに配置します。作品や記事を追加したら、対象ページの正規URLとサイトマップを確認してください。日英のPortfolio・Web作品・制作サービスには、対応する言語版への参照を両方のページに記載しています。

Cloudflare Workersでは `_redirects` がルートをPortfolioへ転送し、存在しないページには `404.html` を使います。旧3DCG作品集の転送ページは検索対象外です。Google Search Console で `https://yoccham.com/sitemap.xml` を送信できます。
