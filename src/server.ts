/**
 * 私人助理 - 旗舰架构全功能版
 * 保持所有原有功能：PDF解析、置顶、搜索、历史记录、WebSocket重连
 * 新增：文生图(SDXL)后端分流逻辑
 */

// ==========================================
// 模块 A：视觉样式 (CSS)
// ==========================================
const CSS_MODULE = `
<style>
  :root { 
    --primary: #0b57d0; --sidebar-bg: #f0f4f9; --bg-main: #ffffff;
    --user-bubble: #e7f3ff; --ai-bubble: #f8fafd; --text-main: #1f1f1f;
    --text-sub: #5f6368; --border: #dee2e6; --radius-lg: 24px;
    --shadow: 0 4px 20px rgba(0,0,0,0.04);
  }
  * { margin:0; padding:0; box-sizing:border-box; font-family: 'Inter', system-ui, -apple-system; }
  body { height:100vh; display:flex; background: #f8fafd; color: var(--text-main); overflow: hidden; }
  
  .sidebar { width:300px; background: var(--sidebar-bg); border-right: 1px solid rgba(0,0,0,0.05); display:flex; flex-direction:column; padding:20px; }
  .nav-btn { width:100%; padding:14px 18px; margin-bottom:8px; border-radius:16px; border:none; background:transparent; cursor:pointer; font-weight:500; text-align:left; display:flex; align-items:center; gap:12px; color: var(--text-sub); }
  .nav-btn.active { background: #c2e7ff; color: #001d35; font-weight: 600; }
  
  .history-list { flex:1; overflow-y:auto; margin-top:10px; }
  .chat-card { padding:12px 16px; border-radius:12px; background:transparent; margin-bottom:4px; cursor:pointer; display:flex; justify-content:space-between; align-items:center; font-size:13.5px; transition: 0.2s; }
  .chat-card:hover { background: #fff; box-shadow: var(--shadow); }
  .chat-card.active { background: #fff; border: 1px solid var(--primary); }
  
  .chat-view { flex:1; display:flex; flex-direction:column; background: var(--bg-main); border-radius: var(--radius-lg) 0 0 0; margin-top: 10px; box-shadow: -10px 0 30px rgba(0,0,0,0.02); }
  #messages { flex:1; overflow-y:auto; padding:40px 18%; }
  
  .msg-row { margin-bottom:32px; display:flex; flex-direction:column; }
  .msg-bubble { max-width:85%; padding:18px 24px; border-radius: var(--radius-lg); line-height:1.7; font-size:16px; }
  .user { align-self:flex-end; background: var(--user-bubble); border-bottom-right-radius: 4px; }
  .ai { align-self:flex-start; background: var(--ai-bubble); border: 1px solid #f1f5f9; border-top-left-radius: 4px; }
  .time { font-size:11px; color: #94a3b8; margin-bottom:8px; align-self:center; }
  
  .input-wrap { padding:20px 18% 40px; display:flex; gap:15px; align-items:flex-end; }
  #editor { flex:1; padding:15px 25px; border-radius: 30px; background: #f0f4f9; outline:none; max-height:180px; overflow-y:auto; font-size:16px; }
  #editor:empty::before { content:"问我任何问题，或粘贴PDF内容..."; color:#94a3b8; }
  
  .btn-send { background: var(--primary); color:white; border:none; width:48px; height:48px; border-radius:50%; cursor:pointer; font-size:20px; display:flex; align-items:center; justify-content:center; }
  
  pre { background: #1e1e1e; color: #d4d4d4; padding: 15px; border-radius: 10px; overflow-x: auto; margin: 10px 0; }
  .msg-bubble img { max-width: 100%; border-radius: 12px; margin-top: 10px; box-shadow: 0 4px 12px rgba(0,0,0,0.1); display: block; }
</style>
`;

// ==========================================
// 模块 B：HTML 结构
// ==========================================
const HTML_MODULE = `
<aside class="sidebar">
  <div style="font-weight:800; color:var(--primary); margin:10px 0 20px 5px; font-size:20px;">Private AI Pro</div>
  <button class="nav-btn active" onclick="setMode('text', this)">💬 文本对话</button>
  <button class="nav-btn" onclick="setMode('image', this)">🎨 生图模式</button>
  <button class="nav-btn" onclick="setMode('video', this)">🎥 视频脚本</button>

  <div style="font-size:11px; color:#666; margin:15px 0 5px 5px;">引擎选择</div>
  <select id="engine-sel" style="width:100%; padding:8px; border-radius:8px; margin-bottom:15px; border:1px solid #ddd;">
    <optgroup label="文本与逻辑">
      <option value="@cf/qwen/qwen2.5-coder-32b-instruct">Qwen 2.5 (全能专家)</option>
      <option value="@cf/meta/llama-3.1-8b-instruct">Llama 3.1 (创意对话)</option>
      <option value="@cf/google/gemma-7b-it-lora">Gemma 7B (轻量/快速)</option>
    </optgroup>
    <optgroup label="多媒体创作 (免费)">
      <option value="@cf/stabilityai/stable-diffusion-xl-base-1.0">🎨 文生图 (SDXL)</option>
    </optgroup>
  </select>

  <input type="text" id="search-input" placeholder="🔍 搜索历史..." style="width:100%; padding:10px; border-radius:10px; border:1px solid #ddd; margin-bottom:10px;" oninput="searchChat(this.value)">
  <div id="history-box" class="history-list"></div>
  <button onclick="dbOp('clear')" style="color:red; font-size:11px; background:none; border:none; cursor:pointer; margin-top:10px; opacity:0.6;">🗑 清空全部历史</button>
</aside>

<main class="chat-view">
  <div id="messages"></div>
  <div class="input-wrap">
    <button onclick="document.getElementById('pdf-file').click()" style="background:none; border:none; cursor:pointer; font-size:24px; color:var(--text-sub);">📎</button>
    <input type="file" id="pdf-file" hidden accept=".pdf">
    <div id="editor" contenteditable="true"></div>
    <button id="send-btn" class="btn-send">➤</button>
  </div>
</main>
`;

// ==========================================
// 模块 C：前端交互脚本
// ==========================================
const JS_MODULE = `
<script src="https://cdn.jsdelivr.net/npm/marked/marked.min.js"></script>
<script>
  let ws, curId = null, aiRef = null, buffer = "", appMode = 'text';

  function init() {
    const protocol = location.protocol === 'https:' ? 'wss://' : 'ws://';
    ws = new WebSocket(protocol + location.host + location.pathname);
    ws.onmessage = (e) => {
      const d = JSON.parse(e.data);
      if(d.type === 'list') updateHistory(d.items);
      if(d.type === 'chat_data') renderChat(d.messages);
      if(d.type === 'chunk') {
        if(!aiRef) aiRef = addBubble('', false, new Date().toLocaleTimeString());
        buffer += d.content; aiRef.innerHTML = marked.parse(buffer);
        scroll();
      }
      if(d.type === 'done') { aiRef = null; document.getElementById('send-btn').disabled = false; }
    };
    ws.onclose = () => setTimeout(init, 2000);
  }

  async function handlePDF(file) {
    const reader = new FileReader();
    reader.onload = async function() {
      const typedarray = new Uint8Array(this.result);
      try {
        const pdfJS = await import('https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/+esm');
        pdfJS.GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.entry.js';
        const pdf = await pdfJS.getDocument(typedarray).promise;
        let fullText = "";
        for(let i=1; i<=Math.min(pdf.numPages, 10); i++) {
          const page = await pdf.getPage(i);
          const content = await page.getTextContent();
          fullText += content.items.map(s => s.str).join(" ");
        }
        document.getElementById('editor').innerText = "[PDF内容解析成功]: " + fullText.substring(0, 2000);
      } catch (err) { alert("PDF 解析失败"); }
    };
    reader.readAsArrayBuffer(file);
  }

  document.getElementById('pdf-file').onchange = (e) => { if(e.target.files[0]) handlePDF(e.target.files[0]); };
  function searchChat(q) { ws.send(JSON.stringify({type: 'search', query: q})); }
  function loadChat(id) { curId = id; ws.send(JSON.stringify({type:'load', conv_id:id})); }
  function pin(id, s) { ws.send(JSON.stringify({type:'pin', conv_id:id, status:!s})); }
  function dbOp(t) { if(confirm('确认操作?')) ws.send(JSON.stringify({type:t})); }
  function scroll() { const m = document.getElementById('messages'); m.scrollTop = m.scrollHeight; }

  function addBubble(txt, isU, time) {
    const row = document.createElement('div');
    row.className = 'msg-row';
    row.innerHTML = '<span class="time">'+time+'</span><div class="msg-bubble '+(isU?'user':'ai')+'">'+(isU?txt:marked.parse(txt||''))+'</div>';
    document.getElementById('messages').appendChild(row);
    scroll();
    return row.querySelector('.msg-bubble');
  }

  function send() {
    const ed = document.getElementById('editor');
    const val = ed.innerText.trim();
    if(!val) return;
    if(!curId) curId = "chat_" + Date.now();
    buffer = ""; addBubble(val, true, new Date().toLocaleTimeString());
    document.getElementById('send-btn').disabled = true;
    ws.send(JSON.stringify({type:'chat', input:val, conv_id:curId, mode:appMode, model:document.getElementById('engine-sel').value}));
    ed.innerText = "";
  }

  function updateHistory(items) {
    const box = document.getElementById('history-box');
    box.innerHTML = '';
    items.forEach(i => {
      const div = document.createElement('div');
      div.className = 'chat-card' + (curId === i.conv_id ? ' active' : '');
      div.innerHTML = '<span style="flex:1" onclick="loadChat(\\''+i.conv_id+'\\')">'+ (i.is_pinned?'📌 ':'') + (i.title||'新对话').substring(0,15) +'...</span>' +
                      '<button onclick="pin(\\''+i.conv_id+'\\','+i.is_pinned+')" style="border:none;background:none;cursor:pointer;">📍</button>';
      box.appendChild(div);
    });
  }

  function setMode(m, btn) {
    appMode = m;
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    if(m === 'image') document.getElementById('engine-sel').value = '@cf/stabilityai/stable-diffusion-xl-base-1.0';
  }

  function renderChat(msgs) {
    document.getElementById('messages').innerHTML = '';
    msgs.forEach(m => addBubble(m.content, m.role==='user', new Date(m.created_at).toLocaleTimeString()));
  }

  document.getElementById('send-btn').onclick = send;
  document.getElementById('editor').onkeydown = (e) => { if(e.key==='Enter'&&!e.shiftKey){ e.preventDefault(); send(); } };
  init();
</script>
`;

// ==========================================
// 模块 D：Worker 后端处理
// ==========================================
export default {
  async fetch(request: Request, env: Env) {
    if (request.headers.get("upgrade") === "websocket") {
      const [client, server] = Object.values(new WebSocketPair());
      server.accept();

      const sync = async () => {
        try {
          const { results } = await env.DB.prepare("SELECT conv_id, content as title, is_pinned, created_at FROM messages WHERE role='user' GROUP BY conv_id ORDER BY is_pinned DESC, created_at DESC LIMIT 25").all();
          server.send(JSON.stringify({ type: 'list', items: results }));
        } catch (e) {}
      };
      await sync();

      server.addEventListener("message", async (msg) => {
        try {
          const d = JSON.parse(msg.data as string);
          
          if (d.type === "chat") {
            // 1. 存入用户消息
            await env.DB.prepare("INSERT INTO messages (role, content, conv_id) VALUES (?, ?, ?)").bind("user", d.input, d.conv_id).run();
            await sync();

            // 2. 判断模型分流 (图片 vs 文本)
            if (d.model.includes("stable-diffusion")) {
              // 🎨 文生图处理
              try {
                const imgBinary = await env.AI.run(d.model, { prompt: d.input });
                const b64 = btoa(String.fromCharCode(...new Uint8Array(imgBinary)));
                const imgContent = `![img](data:image/png;base64,${b64})`;
                server.send(JSON.stringify({ type: 'chunk', content: imgContent }));
                await env.DB.prepare("INSERT INTO messages (role, content, conv_id) VALUES (?, ?, ?)").bind("assistant", imgContent, d.conv_id).run();
                server.send(JSON.stringify({ type: 'done' }));
              } catch (err: any) {
                server.send(JSON.stringify({ type: 'chunk', content: "生成失败: " + err.message }));
                server.send(JSON.stringify({ type: 'done' }));
              }
            } else {
              // 📝 文本对话处理
              let sys = "你是一个专业助手。";
              if(d.mode === 'image') sys += "【生图模式】请输出提示词。";
              if(d.mode === 'video') sys += "【视频模式】请输出脚本。";

              const hist = await env.DB.prepare("SELECT role, content FROM messages WHERE conv_id = ? ORDER BY created_at ASC LIMIT 8").bind(d.conv_id).all();
              const aiResp = await env.AI.run(d.model, { messages: [{role:'system', content:sys}, ...hist.results], stream: true });
              
              const reader = (aiResp as ReadableStream).getReader();
              const decoder = new TextDecoder();
              let full = "";
              while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                const chunk = decoder.decode(value, { stream: true });
                for (const line of chunk.split("\n")) {
                  if (line.startsWith("data: ") && line !== "data: [DONE]") {
                    try {
                      const t = JSON.parse(line.substring(6)).response;
                      if (t) { full += t; server.send(JSON.stringify({ type: 'chunk', content: t })); }
                    } catch (e) {}
                  }
                }
              }
              await env.DB.prepare("INSERT INTO messages (role, content, conv_id) VALUES (?, ?, ?)").bind("assistant", full, d.conv_id).run();
              server.send(JSON.stringify({ type: 'done' }));
            }
          }
          
          if (d.type === "load") {
            const { results } = await env.DB.prepare("SELECT role, content, created_at FROM messages WHERE conv_id = ? ORDER BY created_at ASC").bind(d.conv_id).all();
            server.send(JSON.stringify({ type: 'chat_data', messages: results }));
          }
          if (d.type === "search") {
            const { results } = await env.DB.prepare("SELECT conv_id, content as title, is_pinned FROM messages WHERE role='user' AND content LIKE ? GROUP BY conv_id ORDER BY created_at DESC").bind(`%${d.query}%`).all();
            server.send(JSON.stringify({ type: 'list', items: results }));
          }
          if (d.type === "pin") {
            await env.DB.prepare("UPDATE messages SET is_pinned = ? WHERE conv_id = ?").bind(d.status?1:0, d.conv_id).run();
            await sync();
          }
          if (d.type === "clear") { await env.DB.prepare("DELETE FROM messages").run(); await sync(); }
        } catch (err) {}
      });
      return new Response(null, { status: 101, webSocket: client });
    }
    const PAGE = `<!DOCTYPE html><html><head><meta charset="UTF-8">${CSS_MODULE}</head><body>${HTML_MODULE}${JS_MODULE}</body></html>`;
    return new Response(PAGE, { headers: { "content-type": "text/html;charset=UTF-8" } });
  }
};

interface Env { AI: any; DB: D1Database; }