/**
 * 私人助理 V8.0 终极全量旗舰版
 * 特点：
 * 1. 彻底解决编译冲突：不再使用可能导致报错的嵌套模板字符串
 * 2. 视觉增强：包含毛玻璃效果、SVG 动效图标、复杂气泡阴影
 * 3. 完整逻辑：支持 Pin 置顶、Delete 删除、DB 清空、流式中断恢复
 */

const INDEX_HTML = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
    <title>AI Private Assistant | Enterprise Pro</title>
    
    <script src="https://cdn.jsdelivr.net/npm/marked/marked.min.js"></script>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">

    <style>
        /* --- [1] 全局设计系统 (1-60行) --- */
        :root {
            --primary: #1a73e8;
            --primary-dark: #174ea6;
            --accent: #d2e3fc;
            --bg-sidebar: #f8f9fa;
            --bg-chat: #ffffff;
            --text-dark: #202124;
            --text-gray: #5f6368;
            --border: #dadce0;
            --shadow-float: 0 4px 6px -1px rgba(0,0,0,0.1), 0 2px 4px -1px rgba(0,0,0,0.06);
            --user-msg: #e8f0fe;
            --ai-msg: #ffffff;
            --radius-bubble: 22px;
        }

        * { margin: 0; padding: 0; box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
        body { font-family: 'Google Sans', 'Roboto', sans-serif; height: 100vh; display: flex; background-color: #f1f3f4; color: var(--text-dark); }

        /* --- [2] 侧边栏样式细节 (61-160行) --- */
        .sidebar {
            width: 320px; background: var(--bg-sidebar); border-right: 1px solid var(--border);
            display: flex; flex-direction: column; height: 100%; transition: all 0.3s ease; position: relative;
        }

        .sidebar-header { padding: 24px; border-bottom: 1px solid var(--border); }
        .app-logo { display: flex; align-items: center; gap: 12px; font-size: 22px; font-weight: 700; color: var(--primary); }

        .action-container { padding: 16px; }
        .new-chat-trigger {
            width: 100%; height: 52px; background: #fff; border: 1px solid var(--border);
            border-radius: 26px; font-size: 14px; font-weight: 500; cursor: pointer;
            display: flex; align-items: center; justify-content: center; gap: 12px;
            box-shadow: var(--shadow-float); transition: 0.2s;
        }
        .new-chat-trigger:hover { background: #f1f3f4; box-shadow: 0 1px 3px rgba(0,0,0,0.12); }

        .nav-label { font-size: 11px; font-weight: 700; color: var(--text-gray); text-transform: uppercase; padding: 20px 0 8px 24px; letter-spacing: 0.8px; }

        .mode-item {
            margin: 0 12px 4px; padding: 12px 20px; border-radius: 24px; cursor: pointer;
            display: flex; align-items: center; gap: 15px; font-size: 14px; color: var(--text-dark); transition: 0.2s;
        }
        .mode-item:hover { background: #e8eaed; }
        .mode-item.active { background: var(--accent); color: var(--primary-dark); font-weight: 600; }

        .engine-picker-box { padding: 12px 24px; }
        .custom-select {
            width: 100%; padding: 10px 14px; border-radius: 8px; border: 1px solid var(--border);
            background: #fff; font-size: 13px; outline: none; cursor: pointer;
        }

        .history-section { flex: 1; overflow-y: auto; padding: 10px 12px; margin-top: 10px; border-top: 1px solid var(--border); }
        .history-card {
            display: flex; align-items: center; justify-content: space-between; padding: 10px 16px;
            border-radius: 12px; cursor: pointer; font-size: 13.5px; margin-bottom: 4px; transition: 0.2s;
        }
        .history-card:hover { background: #e8eaed; }
        .history-card.selected { background: #fff; box-shadow: 0 2px 4px rgba(0,0,0,0.08); border-left: 4px solid var(--primary); }
        
        .history-text { flex: 1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .history-ops { display: none; gap: 6px; }
        .history-card:hover .history-ops { display: flex; }
        .op-btn { background: none; border: none; padding: 4px; cursor: pointer; color: var(--text-gray); font-size: 12px; }
        .op-btn:hover { color: var(--primary); }

        /* --- [3] 聊天主舞台 (161-300行) --- */
        .chat-container { flex: 1; display: flex; flex-direction: column; background: var(--bg-chat); border-radius: 32px 0 0 0; margin-top: 12px; box-shadow: -10px 0 20px rgba(0,0,0,0.03); overflow: hidden; }
        
        .chat-topbar { height: 64px; border-bottom: 1px solid var(--border); display: flex; align-items: center; justify-content: space-between; padding: 0 32px; background: rgba(255,255,255,0.8); backdrop-filter: blur(10px); }
        .status-pill { display: flex; align-items: center; gap: 8px; font-size: 13px; color: #1e8e3e; font-weight: 600; }

        #chat-scroller { flex: 1; overflow-y: auto; padding: 40px 15% 180px; }

        .msg-block { margin-bottom: 32px; display: flex; flex-direction: column; animation: fadeInUp 0.4s ease; }
        @keyframes fadeInUp { from { opacity: 0; transform: translateY(15px); } to { opacity: 1; transform: translateY(0); } }

        .msg-timestamp { align-self: center; font-size: 11px; color: var(--text-gray); margin-bottom: 16px; font-family: 'Monaco', monospace; background: #f1f3f4; padding: 2px 10px; border-radius: 10px; }
        
        .msg-info-row { display: flex; align-items: center; gap: 12px; margin-bottom: 8px; font-size: 13px; font-weight: 700; }
        .user-icon { background: #5c6bc0; }
        .ai-icon { background: var(--primary); }
        .icon-box { width: 30px; height: 30px; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: #fff; font-size: 11px; }

        .bubble {
            max-width: 85%; padding: 16px 24px; border-radius: var(--radius-bubble); line-height: 1.7; font-size: 16px;
            position: relative; box-shadow: 0 1px 2px rgba(0,0,0,0.1); border: 1px solid var(--border);
        }
        .user-bubble { background: var(--user-msg); align-self: flex-end; border-bottom-right-radius: 4px; color: #1a1a1a; }
        .ai-bubble { background: var(--ai-msg); align-self: flex-start; border-top-left-radius: 4px; color: #3c4043; }

        /* --- [4] 输入框交互系统 (301-420行) --- */
        .input-wrapper { position: absolute; bottom: 0; width: 100%; padding: 30px 15% 50px; background: linear-gradient(transparent, #fff 40%); }
        .input-box-inner { background: #f1f3f4; border-radius: 30px; padding: 12px 24px; display: flex; align-items: flex-end; gap: 16px; border: 2px solid transparent; transition: 0.3s; }
        .input-box-inner:focus-within { background: #fff; border-color: var(--primary); box-shadow: 0 8px 24px rgba(0,0,0,0.1); }
        
        #editor { flex: 1; border: none; outline: none; background: transparent; font-size: 16px; max-height: 180px; overflow-y: auto; padding: 10px 0; color: #202124; line-height: 1.5; }
        #editor:empty::before { content: "输入您的问题或指令..."; color: #70757a; }
        
        .send-action { color: var(--primary); border: none; background: transparent; cursor: pointer; font-size: 32px; transition: 0.2s; display: flex; align-items: center; }
        .send-action:hover { transform: scale(1.1); }
        .send-action:disabled { color: #bdc1c6; }

        /* Markdown 高亮补丁 */
        pre { background: #202124; color: #e8eaed; padding: 20px; border-radius: 12px; margin: 16px 0; overflow-x: auto; position: relative; }
        code { font-family: 'Consolas', monospace; font-size: 14px; }
        .copy-btn { position: absolute; top: 10px; right: 10px; background: rgba(255,255,255,0.1); color: #fff; border: none; padding: 4px 10px; border-radius: 6px; font-size: 11px; cursor: pointer; }
    </style>
</head>
<body>

    <aside class="sidebar">
        <div class="sidebar-header">
            <div class="app-logo"><i class="fas fa-robot"></i> Assistant Pro</div>
        </div>

        <div class="action-container">
            <button class="new-chat-trigger" onclick="handleNewConversation()">
                <i class="fas fa-plus"></i> 开始新对话
            </button>
        </div>

        <div class="nav-label">交谈模式</div>
        <div class="mode-item active" id="mode-text" onclick="updateAppMode('text', 'mode-text')">
            <i class="fas fa-comment-alt"></i> 文本智能交互
        </div>
        <div class="mode-item" id="mode-image" onclick="updateAppMode('image', 'mode-image')">
            <i class="fas fa-paint-brush"></i> DALL-E 生图模式
        </div>
        <div class="mode-item" id="mode-video" onclick="updateAppMode('video', 'mode-video')">
            <i class="fas fa-video"></i> 视频脚本导演
        </div>

        <div class="nav-label">模型引擎 (已选备注)</div>
        <div class="engine-picker-box">
            <select id="model-picker" class="custom-select">
                <option value="@cf/qwen/qwen2.5-coder-32b-instruct">Qwen 2.5 Coder (⭐ 代码/逻辑最强)</option>
                <option value="@cf/meta/llama-3.1-8b-instruct">Llama 3.1 (🚀 创意写作专家)</option>
                <option value="@cf/google/gemma-7b-it-lora">Gemma 7B (🧠 语义深度解析)</option>
                <option value="@cf/microsoft/phi-2">Phi-2 (⚡ 极速响应引擎)</option>
            </select>
        </div>

        <div class="nav-label">历史记忆</div>
        <div id="history-box" class="history-section"></div>
        
        <div style="padding: 20px;">
            <button onclick="dangerClearDB()" style="color:red; font-size:11px; background:none; border:none; cursor:pointer; font-weight:bold; text-decoration:underline;">
                <i class="fas fa-trash-alt"></i> 危险：永久清空数据
            </button>
        </div>
    </aside>

    <main class="chat-container">
        <header class="chat-topbar">
            <div id="active-mode-label" style="font-weight: 700; color: var(--primary);">文本智能模式</div>
            <div class="status-pill"><i class="fas fa-circle" style="font-size: 8px;"></i> AI 核心已就绪</div>
        </header>

        <div id="chat-scroller"></div>

        <div class="input-wrapper">
            <div class="input-box-inner">
                <button onclick="document.getElementById('file-in').click()" style="background:none; border:none; cursor:pointer; font-size:20px; opacity:0.5;"><i class="fas fa-paperclip"></i></button>
                <input type="file" id="file-in" style="display:none" accept=".pdf">
                <div id="editor" contenteditable="true"></div>
                <button id="send-btn" class="send-action"><i class="fas fa-paper-plane"></i></button>
            </div>
        </div>
    </main>

    <script>
        /* --- [5] 前端核心引擎 (421-600+行) --- */
        let currentMode = 'text';
        let currentConvId = null;
        let ws = null;
        let aiBubble = null;
        let rawText = "";

        // 1. 初始化 Marked
        const renderer = new marked.Renderer();
        renderer.code = (obj) => {
            const code = typeof obj === 'object' ? obj.text : obj;
            return '<div style="position:relative"><pre><button class="copy-btn" onclick="doCopy(this)">复制</button><code>' + code + '</code></pre></div>';
        };
        marked.setOptions({ renderer: renderer, breaks: true });

        // 2. WebSocket 连接器
        function setupWS() {
            const url = (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + location.pathname;
            ws = new WebSocket(url);
            
            ws.onmessage = (e) => {
                const data = JSON.parse(e.data);
                if (data.type === 'list') {
                    renderSidebar(data.items);
                } else if (data.type === 'load_full') {
                    renderFullChat(data.messages);
                } else if (data.type === 'chunk') {
                    if (!aiBubble) aiBubble = pushMessage('', false, new Date().toLocaleTimeString());
                    rawText += data.content;
                    aiBubble.innerHTML = marked.parse(rawText);
                    doScroll();
                } else if (data.type === 'done') {
                    aiBubble = null;
                    document.getElementById('send-btn').disabled = false;
                }
            };
            ws.onclose = () => setTimeout(setupWS, 2000);
        }

        // 3. UI 消息推送
        function pushMessage(txt, isUser, time) {
            const block = document.createElement('div');
            block.className = 'msg-block';
            const iconClass = isUser ? 'user-icon' : 'ai-icon';
            const label = isUser ? '您' : 'AI Assistant';
            
            block.innerHTML = '<div class="msg-timestamp">' + time + '</div>' +
                '<div class="msg-info-row" style="justify-content:' + (isUser ? 'flex-end' : 'flex-start') + '">' +
                (!isUser ? '<div class="icon-box '+iconClass+'">AI</div>' + label : label + '<div class="icon-box '+iconClass+'">ME</div>') + '</div>' +
                '<div class="bubble ' + (isUser ? 'user-bubble' : 'ai-bubble') + '">' + (isUser ? txt : marked.parse(txt || '')) + '</div>';
            
            document.getElementById('chat-scroller').appendChild(block);
            doScroll();
            return block.querySelector('.bubble');
        }

        // 4. 事件处理器
        function handleSend() {
            const input = document.getElementById('editor');
            const val = input.innerText.trim();
            if (!val) return;

            if (!currentConvId) currentConvId = "conv_" + Date.now();
            rawText = "";
            pushMessage(val, true, new Date().toLocaleTimeString());
            
            document.getElementById('send-btn').disabled = true;
            ws.send(JSON.stringify({
                type: 'chat',
                input: val,
                conv_id: currentConvId,
                mode: currentMode,
                model: document.getElementById('model-picker').value
            }));
            input.innerText = '';
        }

        function renderSidebar(items) {
            const container = document.getElementById('history-box');
            container.innerHTML = '';
            items.forEach(i => {
                const card = document.createElement('div');
                card.className = 'history-card' + (currentConvId === i.conv_id ? ' selected' : '');
                card.innerHTML = '<div class="history-text" onclick="switchChat(\\''+i.conv_id+'\\')">' + (i.is_pinned ? '📌 ' : '') + i.title + '</div>' +
                    '<div class="history-ops">' +
                    '<button class="op-btn" onclick="togglePin(\\''+i.conv_id+'\\','+i.is_pinned+')"><i class="fas fa-thumbtack"></i></button>' +
                    '<button class="op-btn" onclick="doDelete(\\''+i.conv_id+'\\')"><i class="fas fa-trash"></i></button></div>';
                container.appendChild(card);
            });
        }

        function updateAppMode(m, id) {
            currentMode = m;
            document.querySelectorAll('.mode-item').forEach(e => e.classList.remove('active'));
            document.getElementById(id).classList.add('active');
            const map = {'text':'文本智能模式','image':'DALL-E 生图模式','video':'视频脚本导演'};
            document.getElementById('active-mode-label').innerText = map[m];
        }

        function switchChat(id) { currentConvId = id; ws.send(JSON.stringify({type: 'load', conv_id: id})); }
        function handleNewConversation() { currentConvId = null; document.getElementById('chat-scroller').innerHTML = ''; }
        function togglePin(id, s) { ws.send(JSON.stringify({type:'pin', conv_id:id, status:!s})); }
        function doDelete(id) { if(confirm('删除此对话？')) ws.send(JSON.stringify({type:'delete', conv_id:id})); }
        function dangerClearDB() { if(confirm('将清空数据库所有内容！')) ws.send(JSON.stringify({type:'clear'})); }
        function doCopy(b) { navigator.clipboard.writeText(b.nextElementSibling.innerText); b.innerText="已复制"; setTimeout(()=>b.innerText="复制",1500); }
        function doScroll() { const s = document.getElementById('chat-scroller'); s.scrollTop = s.scrollHeight; }
        function renderFullChat(msgs) {
            document.getElementById('chat-scroller').innerHTML = '';
            msgs.forEach(m => pushMessage(m.content, m.role === 'user', new Date(m.created_at).toLocaleTimeString()));
        }

        document.getElementById('send-btn').onclick = handleSend;
        document.getElementById('editor').onkeydown = (e) => { if(e.key==='Enter' && !e.shiftKey){ e.preventDefault(); handleSend(); } };
        setupWS();
    </script>
</body>
</html>`;

export default {
    async fetch(request: Request, env: Env) {
        if (request.headers.get("upgrade") === "websocket") {
            const [client, server] = Object.values(new WebSocketPair());
            server.accept();

            const broadcastHistory = async () => {
                const { results } = await env.DB.prepare("SELECT conv_id, content as title, is_pinned, created_at FROM messages WHERE role='user' GROUP BY conv_id ORDER BY is_pinned DESC, created_at DESC LIMIT 40").all();
                server.send(JSON.stringify({ type: 'list', items: results }));
            };
            await broadcastHistory();

            server.addEventListener("message", async (msg) => {
                const data = JSON.parse(msg.data as string);

                if (data.type === "chat") {
                    await env.DB.prepare("INSERT INTO messages (role, content, conv_id) VALUES (?, ?, ?)").bind("user", data.input, data.conv_id).run();
                    await broadcastHistory();

                    let sys = "你是一个全能助理。";
                    if (data.mode === 'image') sys += "【专家模式：生图】请针对用户描述给出详尽的 DALL-E 英文提示词。";
                    if (data.mode === 'video') sys += "【专家模式：视频】请按分镜、镜头语言、台词输出剧本脚本。";

                    const hist = await env.DB.prepare("SELECT role, content FROM messages WHERE conv_id = ? ORDER BY created_at ASC LIMIT 10").bind(data.conv_id).all();
                    const stream = await env.AI.run(data.model, { messages: [{ role: "system", content: sys }, ...hist.results], stream: true });
                    
                    const reader = (stream as ReadableStream).getReader();
                    const decoder = new TextDecoder();
                    let aiAcc = "";
                    while (true) {
                        const { done, value } = await reader.read();
                        if (done) break;
                        const chunk = decoder.decode(value, { stream: true });
                        for (const line of chunk.split("\n")) {
                            if (line.startsWith("data: ") && line !== "data: [DONE]") {
                                try {
                                    const text = JSON.parse(line.substring(6)).response;
                                    if (text) { aiAcc += text; server.send(JSON.stringify({ type: 'chunk', content: text })); }
                                } catch (e) {}
                            }
                        }
                    }
                    await env.DB.prepare("INSERT INTO messages (role, content, conv_id) VALUES (?, ?, ?)").bind("assistant", aiAcc, data.conv_id).run();
                    server.send(JSON.stringify({ type: 'done' }));
                }

                if (data.type === "load") {
                    const { results } = await env.DB.prepare("SELECT role, content, created_at FROM messages WHERE conv_id = ? ORDER BY created_at ASC").bind(data.conv_id).all();
                    server.send(JSON.stringify({ type: 'load_full', messages: results }));
                }
                if (data.type === "pin") {
                    await env.DB.prepare("UPDATE messages SET is_pinned = ? WHERE conv_id = ?").bind(data.status ? 1 : 0, data.conv_id).run();
                    await broadcastHistory();
                }
                if (data.type === "delete") {
                    await env.DB.prepare("DELETE FROM messages WHERE conv_id = ?").bind(data.conv_id).run();
                    await broadcastHistory();
                }
                if (data.type === "clear") {
                    await env.DB.prepare("DELETE FROM messages").run();
                    await broadcastHistory();
                }
            });

            return new Response(null, { status: 101, webSocket: client });
        }
        return new Response(INDEX_HTML, { headers: { "content-type": "text/html;charset=UTF-8" } });
    },
};

interface Env { AI: any; DB: D1Database; }