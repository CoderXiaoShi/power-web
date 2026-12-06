/* CDP 真实时间 E2E：demo 全流程 + 跨页面历史持久化（临时验证脚本） */
const { spawn } = require('child_process');
const http = require('http');

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 9333, PROFILE = '/tmp/chrome-e2e-' + Date.now();
const sleep = ms => new Promise(r => setTimeout(r, ms));

function getJson(path) {
  return new Promise((resolve, reject) => {
    http.get({ host: '127.0.0.1', port: PORT, path }, res => {
      let d = '';
      res.on('data', c => d += c);
      res.on('end', () => resolve(JSON.parse(d)));
    }).on('error', reject);
  });
}

async function main() {
  const chrome = spawn(CHROME, [
    '--headless=new', '--disable-gpu', '--no-sandbox',
    `--remote-debugging-port=${PORT}`, `--user-data-dir=${PROFILE}`, 'about:blank',
  ], { stdio: 'ignore' });

  let target;
  for (let i = 0; i < 30; i++) {
    await sleep(500);
    try {
      const list = await getJson('/json/list');
      target = list.find(t => t.type === 'page');
      if (target) break;
    } catch (e) { /* retry */ }
  }
  if (!target) throw new Error('CDP 目标未就绪');

  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let msgId = 0;
  const pending = new Map();
  ws.onmessage = ev => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  };
  const send = (method, params = {}) => new Promise(res => {
    const id = ++msgId;
    pending.set(id, res);
    ws.send(JSON.stringify({ id, method, params }));
  });
  const evaluate = async expr => {
    const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true });
    return r.result && r.result.result ? r.result.result.value : undefined;
  };

  await send('Runtime.enable');
  await send('Page.enable');

  // 1) demo 全流程（真实时间 ~23s）
  await send('Page.navigate', { url: 'http://localhost:8377/?demo' });
  await sleep(23000);
  console.log('总力量:', await evaluate(`document.getElementById('r-total').textContent`));
  console.log('拳数:', await evaluate(`document.getElementById('r-count').textContent`));
  console.log('单拳最高:', await evaluate(`document.getElementById('r-max').textContent`));
  console.log('时长:', await evaluate(`document.getElementById('r-dur').textContent`));
  console.log('结果页可见:', await evaluate(`!document.getElementById('view-result').classList.contains('hidden')`));
  console.log('本次会话内历史条数:', await evaluate(`document.querySelectorAll('#history-list li').length`));

  // 2) 跳转到普通首页（同浏览器会话、真实 IndexedDB 重开），验证持久化读取
  await send('Page.navigate', { url: 'http://localhost:8377/' });
  await sleep(3000);
  const n = await evaluate(`document.querySelectorAll('#history-list li').length`);
  console.log('重新打开后历史条数(期望1):', n);
  console.log('历史条目文本:', await evaluate(`(document.querySelector('#history-list .h-num')||{}).textContent`));

  // 3) 删除后再验证
  await evaluate(`document.querySelector('#history-list .del').click()`);
  await sleep(1500);
  console.log('删除后历史条数(期望0):', await evaluate(`document.querySelectorAll('#history-list li').length`));

  ws.close();
  chrome.kill();
  process.exit(0);
}

main().catch(e => { console.error('E2E 失败:', e.message); process.exit(1); });
