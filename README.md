# AI Chat App

PythonとFlask、Gemini APIを使用して開発したAIチャットWebアプリケーションです。

## 概要

Gemini APIを利用してAIと会話できるWebアプリケーションです。

会話履歴をSQLiteデータベースに保存することで、過去の会話を読み込んだり、続きから会話したりすることができます。

## 使用技術

| 技術 | 用途 |
|---|---|
| Python | サーバーサイドの処理 |
| Flask | Webアプリケーションの構築 |
| JavaScript | チャット機能・画面操作 |
| HTML / CSS | Web画面の構築・デザイン |
| Gemini API | AIとの会話 |
| SQLite | 会話履歴の保存 |

## 主な機能

- Gemini APIを利用したAIチャット
- 会話履歴を保持した複数ターンの対話
- SQLiteによる会話データの保存
- 過去の会話履歴の一覧表示
- 過去の会話の読み込み・続きからの会話
- 新しい会話の作成
- 会話履歴の削除
- 通信エラー発生時のエラー表示と入力状態の復旧

## ディレクトリ構成

```text
AI-chat-App/
├── static/
│   ├── script.js
│   └── style.css
├── templates/
│   └── index.html
├── .env
├── .gitignore
├── app.py
├── requirements.txt
└── chat.db
```

※ `.env` と `chat.db` はGitHubには公開していません。

## セットアップ方法

### 1. リポジトリをクローン

```bash
git clone https://github.com/Yuto0908/AI-chat-App.git
cd AI-chat-App
```

### 2. 仮想環境を作成

```bash
python -m venv venv
```

### 3. 仮想環境を有効化（Windows）

```powershell
.\venv\Scripts\Activate.ps1
```

### 4. 必要なライブラリをインストール

```bash
pip install -r requirements.txt
```

### 5. APIキーを設定

プロジェクトのルートディレクトリに `.env` ファイルを作成し、Gemini APIキーを設定してください。

```env
GEMINI_API_KEY=YOUR_API_KEY
```

※ Gemini APIキーはGoogle AI Studioから取得してください。

### 6. アプリケーションを起動

```bash
python app.py
```

ブラウザで以下のURLにアクセスしてください。

```text
http://127.0.0.1:5000
```

## 今後の改善予定

- スマートフォン向けの表示・操作性の改善
- 通信エラー時の自動再試行機能
- UIデザインの改善
- エラー処理・安定性の向上