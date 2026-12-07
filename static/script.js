
// HTMLの要素を取得
const input = document.getElementById('user-input');
const button = document.getElementById('send-button');
const chatBox = document.getElementById('chat-box');
const conversationList = document.getElementById('conversation-list');
const newChatButton = document.getElementById('new-chat-button');

// 会話履歴と現在の会話ID
let conversationHistory = [];
let conversationId = null;


// チャット画面にメッセージを表示
function displayMessage(text, role) {
    const messageElement = document.createElement('div');

    messageElement.textContent = text;
    messageElement.classList.add('message');

    if (role === 'user') {
        messageElement.classList.add('user-message');
    } else {
        messageElement.classList.add('ai-message');
    }

    chatBox.appendChild(messageElement);

    // 最新のメッセージまでスクロール
    chatBox.scrollTop = chatBox.scrollHeight;
}


// 会話一覧を取得して表示
async function loadConversations() {
    try {
        const response = await fetch('/conversations');
        const conversations = await response.json();

        conversationList.innerHTML = '';

        conversations.forEach(conversation => {
            const item = document.createElement('button');

            item.textContent = conversation.title;
            item.classList.add('conversation-item');

            // クリックすると会話を読み込む
            item.addEventListener('click', () => {
                loadConversation(conversation.id);
            });

            conversationList.appendChild(item);
        });

    } catch (error) {
        console.error('会話一覧の取得に失敗しました:', error);
    }
}


// 指定した会話を読み込む
async function loadConversation(id) {
    try {
        const response = await fetch(
            `/conversations/${id}/messages`
        );

        if (!response.ok) {
            throw new Error('会話を取得できませんでした。');
        }

        const data = await response.json();

        // 現在の会話IDを更新
        conversationId = data.conversation.id;

        // 画面をクリア
        chatBox.innerHTML = '';

        // 会話履歴を初期化
        conversationHistory = [];

        // 保存されたメッセージを画面と履歴に追加
        data.messages.forEach(message => {
            displayMessage(message.content, message.role);

            conversationHistory.push({
                role: message.role,
                parts: [
                    { text: message.content }
                ]
            });
        });

    } catch (error) {
        console.error('会話の読み込みに失敗しました:', error);
    }
}


// メッセージを送信

async function sendMessage() {
    const message = input.value.trim();

    if (message === '') {
        return;
    }

    // 送信前の会話履歴の長さを記録
    const previousHistoryLength = conversationHistory.length;

    // ユーザーメッセージを表示
    displayMessage(message, 'user');

    // 表示したメッセージ要素を取得
    const userMessageElement = chatBox.lastElementChild;

    // 会話履歴に追加
    conversationHistory.push({
        role: 'user',
        parts: [
            { text: message }
        ]
    });

    input.value = '';

    button.disabled = true;
    button.textContent = '送信中...';
    input.disabled = true;

    try {
        const response = await fetch('/chat', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                history: conversationHistory,
                conversation_id: conversationId
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.reply || '通信に失敗しました。');
        }

        // 会話IDを更新
        conversationId = data.conversation_id;

        // AIの返答を表示
        displayMessage(data.reply, 'model');

        // AIの返答を会話履歴に追加
        conversationHistory.push({
            role: 'model',
            parts: [
                { text: data.reply }
            ]
        });

        // 会話一覧を更新
        loadConversations();

    } catch (error) {
        console.error('通信エラー:', error);

        // 会話履歴を送信前の状態に戻す
        conversationHistory.splice(previousHistoryLength);

        // 失敗したユーザーメッセージを画面から削除
        userMessageElement.remove();

        // 入力欄に元の文章を戻す
        input.value = message;

        displayMessage(
            '通信に失敗しました。もう一度お試しください。',
            'model'
        );

    } finally {
        button.disabled = false;
        button.textContent = '送信';

        input.disabled = false;
        input.focus();
    }
}


// 新しい会話を開始
function startNewChat() {
    conversationId = null;
    conversationHistory = [];

    chatBox.innerHTML = '';

    displayMessage(
        'こんにちは！何でも聞いてください。',
        'model'
    );
}


// ボタンのクリックで送信
button.addEventListener('click', sendMessage);

// Enterキーでも送信
input.addEventListener('keydown', function(event) {
    if (event.key === 'Enter') {
        sendMessage();
    }
});

// 新しい会話ボタン
newChatButton.addEventListener('click', startNewChat);

// 会話を削除
async function deleteConversation(id) {
    const confirmed = confirm('この会話を削除しますか？');

    if (!confirmed) {
        return;
    }

    try {
        const response = await fetch(`/conversations/${id}`, {
            method: 'DELETE'
        });

        // サーバーからの応答を確認
        const data = await response.json();

        console.log('削除リクエスト:', response.status);
        console.log('サーバーの応答:', data);

        if (!response.ok) {
            throw new Error(data.error || '会話の削除に失敗しました。');
        }

        if (conversationId === id) {
            startNewChat();
        }

        await loadConversations();

    } catch (error) {
        console.error('削除エラー:', error);
        alert('削除エラー: ' + error.message);
    }
}
// アプリ起動時に会話一覧を取得
async function loadConversations() {
    try{
        const response = await fetch('/conversations');
        const conversations = await response.json();
    
    conversationList.innerHTML = '';

    conversations.forEach(conversation => {
        //会話１件分の入れ物
        const row = document.createElement('div');
        row.classList.add('conversation-row');

        //会話を開くボタン
        const openButton = document.createElement('button');
        openButton.textContent = conversation.title;
        openButton.addEventListener('click', () => {
            loadConversation(conversation.id);
        });

        //削除ボタン
        const deleteButton = document.createElement('button');
        deleteButton.textContent = '×';
        deleteButton.classList.add('delete-conversation-button');

        deleteButton.addEventListener('click', () => {
            deleteConversation(conversation.id);
        });

        row.appendChild(openButton);
        row.appendChild(deleteButton);

        conversationList.appendChild(row);
    });

    } catch (error) {
        console.error('会話一覧の取得に失敗しました:', error);
    } 
}
loadConversations();