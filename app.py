
import os
import sqlite3
from dotenv import load_dotenv
from flask import Flask, render_template, request, jsonify
from google import genai

load_dotenv()
API_KEY = os.getenv("GEMINI_API_KEY")

client = genai.Client(api_key=API_KEY) if API_KEY else None

app = Flask(__name__)

# データベースの保存先
DATABASE = os.path.join(os.path.dirname(__file__), "chat.db")


# データベースの初期化
def init_db():
    conn = sqlite3.connect(DATABASE)
    cursor = conn.cursor()

    # 会話テーブル
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS conversations (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            create_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)

    # メッセージテーブル
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS messages (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            conversation_id INTEGER NOT NULL,
            role TEXT NOT NULL,
            content TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (conversation_id)
                REFERENCES conversations(id)
        )
    """)

    conn.commit()
    conn.close()


init_db()


# 会話を新しく作成
def create_conversation(title):
    conn = sqlite3.connect(DATABASE)
    cursor = conn.cursor()

    cursor.execute("""
        INSERT INTO conversations (title)
        VALUES (?)
    """, (title,))

    conversation_id = cursor.lastrowid

    conn.commit()
    conn.close()

    return conversation_id


# メッセージを保存
def save_message(conversation_id, role, content):
    conn = sqlite3.connect(DATABASE)
    cursor = conn.cursor()

    cursor.execute("""
        INSERT INTO messages (conversation_id, role, content)
        VALUES (?, ?, ?)
    """, (conversation_id, role, content))

    conn.commit()
    conn.close()


@app.route('/')
def home():
    return render_template('index.html')


@app.route('/about')
def about():
    return "About Page"

@app.route('/conversations', methods=['GET'])
def get_conversations():
    conn = sqlite3.connect(DATABASE)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()

    cursor.execute("""
    SELECT id, title, create_at
    FROM conversations
    ORDER BY id DESC
    """)

    conversations = [dict(row) for row in cursor.fetchall()]
    conn.close()

    return jsonify(conversations)

@app.route('/conversations/<int:conversation_id>/messages', methods=['GET'])
def get_conversation(conversation_id):
    conn = sqlite3.connect(DATABASE)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()

    cursor.execute("""
    SELECT id, title
    FROM conversations
    WHERE id = ?
    """, (conversation_id,))

    conversation = cursor.fetchone()

    if conversation is None:
        conn.close()
        return jsonify({"error": "会話が見つかりません。"}), 404

    cursor.execute("""
    SELECT role, content, created_at
    FROM messages
    WHERE conversation_id = ?
    ORDER BY id ASC
    """, (conversation_id,))

    messages = [dict(row) for row in cursor.fetchall()]
    conn.close()

    return jsonify({
        "conversation": dict(conversation),
        "messages": messages
    })

@app.route('/chat', methods=['POST'])
def chat():
    data = request.get_json(silent=True) or {}

    history = data.get("history", [])
    conversation_id = data.get("conversation_id")

    if not history:
        return jsonify({"reply": "メッセージが空です。"})

    if client is None:
        return jsonify({"reply": "APIキーが読み込めません。"}), 500

    try:
        response = client.models.generate_content(
            model="gemini-3.5-flash-lite",
            contents=history
        )

        reply = response.text

        # 最新のユーザーメッセージを取得
        latest_message = history[-1]["parts"][0]["text"]

        # 初回なら新しい会話を作成
        if conversation_id is None:
            conversation_id = create_conversation(
                latest_message[:30]
            )

        # ユーザーとAIのメッセージを保存
        save_message(conversation_id, "user", latest_message)
        save_message(conversation_id, "model", reply)

        return jsonify({
            "reply": reply,
            "conversation_id": conversation_id
        })

    except Exception as e:
        print("Gemini API error:", repr(e))
        return jsonify({
            "reply": "APIとの通信に失敗しました。ターミナルを確認してください。"
        }), 500

@app.route('/conversations/<int:conversation_id>', methods=['DELETE'])
def delete_conversation(conversation_id):
    conn = sqlite3.connect(DATABASE)
    cursor = conn.cursor()

    # メッセージを削除
    cursor.execute("""
        DELETE FROM messages
        WHERE conversation_id = ?
    """, (conversation_id,))

    # 会話を削除
    cursor.execute("""
        DELETE FROM conversations
        WHERE id = ?
    """, (conversation_id,))

    deleted = cursor.rowcount

    conn.commit()
    conn.close()

    # 削除結果を返す
    if deleted == 0:
        return jsonify({
            "error": "会話が見つかりません。"
        }), 404

    return jsonify({
        "message": "会話を削除しました。"
    }), 200


if __name__ == '__main__':
    app.run(debug=True)