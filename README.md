# River Sweep Boat Game (河川清掃船ゲーム)
<img width="960" height="540" alt="image" src="https://github.com/user-attachments/assets/eb59bb35-b6a9-4b9c-be3c-7faf05b213ef" />

Google Labs の AI ゲーム制作ツール **Pillowfort** を使用して制作した、河川清掃船をテーマにしたブラウザゲームです。

- [GitHubページ](https://naniwacg.github.io/river-sweep-boat-game-google-pillowfort/)

## 🚢 概要 (Overview)

- 清掃船を左右に操作して河川に浮かぶゴミを回収するゲームです。 
- ステージ開始時に天候がランダム選択されます。
- 障害物に衝突すると清掃船はダメージを受けて耐久値が下がります。耐久値が0になるとゲームオーバーです。

## 🎮 遊び方・操作方法 (How to Play)
- **移動（左右移動のみ）**: `A` `D` または `矢印キー (← →)` または `マウス左ボタンドラッグ`
- **ルール**: 川に流れているゴミを回収し、ハイスコアを目指します。

## 📁 ディレクトリ構成 (Project Structure)
Google Pillowfort のエクスポート機能により書き出されたプロジェクトファイルで構成されています。
```text
river-sweep-boat-game-google-pillowfort/
├── assets/       # 画像・音声などのゲーム内アセット
├── dist/         # ビルド済みファイル
├── pillowfort/   # Google Pillowfort 関連のメタデータ・設定ファイル
├── scripts/      # ビルドや補助用のスクリプト
├── src/          # ゲームのソースコード
├── index.html    # エントリーポイントとなる HTML ファイル
└── LICENSES.txt  # ライセンス表記
```

## 🛠️ 制作ツール (Built With)

- [Google Pillowfort](https://labs.google.com/pillowfort/about) (Google Labs)
