// 修补 easyeda-api 桥接服务的响应双写缺陷
// 症状：请求超时或客户端断开后，catch 分支再次 writeHead -> ERR_HTTP_HEADERS_SENT -> 进程崩溃
// 做法：加 safeSend 响应守卫 + 进程级兜底，不改动原有业务逻辑
import { readFileSync, writeFileSync, copyFileSync, existsSync } from 'node:fs';

const FILE = 'C:/Users/王浩/.dsh/skills/easyeda-api/scripts/bridge-server.mjs';
const BACKUP = FILE + '.bak';

if (!existsSync(FILE)) {
  console.error('目标文件不存在: ' + FILE);
  process.exit(1);
}

let src = readFileSync(FILE, 'utf8');
const original = src;

if (src.includes('function safeSend(')) {
  console.log('已经是打过补丁的版本，跳过');
  process.exit(0);
}

const edits = [
  {
    name: 'safeSend 辅助函数',
    from: 'const REQUEST_TIMEOUT_MS = 30_000;',
    to: `const REQUEST_TIMEOUT_MS = 30_000;

/**
 * 安全响应：已发送过响应头时不再重复写，避免 ERR_HTTP_HEADERS_SENT 崩溃。
 */
function safeSend(res, status, payload) {
  if (res.headersSent || res.writableEnded) {
    try { res.end(); } catch { /* 连接可能已断开，忽略 */ }
    return;
  }
  try {
    res.writeHead(status, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(payload));
  } catch { /* 套接字已销毁，忽略 */ }
}`,
  },
  {
    name: '响应对象错误监听',
    from: 'const httpServer = createServer(async (req, res) => {',
    to: `const httpServer = createServer(async (req, res) => {
  // 客户端中途断开时不要让 socket 错误冒泡成未捕获异常
  res.on('error', () => {});`,
  },
  {
    name: '/select 的 catch',
    from: `    catch {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Invalid request body' }));
    }`,
    to: `    catch {
      safeSend(res, 400, { error: 'Invalid request body' });
    }`,
  },
  {
    name: '/execute 缺少 code',
    from: `        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Missing "code" field (string)' }));
        return;`,
    to: `        safeSend(res, 400, { error: 'Missing "code" field (string)' });
        return;`,
  },
  {
    name: '/execute 的 catch',
    from: `    } catch (err) {
      const status = err.message?.includes('not connected') ? 503 : 500;
      res.writeHead(status, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ success: false, error: err.message }));
    }`,
    to: `    } catch (err) {
      const status = err.message?.includes('not connected') ? 503 : 500;
      safeSend(res, status, { success: false, error: err.message });
    }`,
  },
  {
    name: '进程级兜底',
    from: '\nstart();',
    to: `
// ─── 进程级兜底 ─────────────────────────────────────────────────────
// 桥接服务是长期驻留进程，单个请求的异常不应导致整个服务退出
process.on('uncaughtException', (err) => {
  console.error('[guard] uncaughtException: ' + (err && err.message));
});
process.on('unhandledRejection', (err) => {
  console.error('[guard] unhandledRejection: ' + (err && err.message));
});

start();`,
  },
];

const failed = [];
for (const e of edits) {
  if (!src.includes(e.from)) {
    failed.push(e.name);
    continue;
  }
  src = src.replace(e.from, e.to);
}

if (failed.length) {
  console.error('以下补丁点未找到，已放弃写入: ' + failed.join(', '));
  process.exit(2);
}

copyFileSync(FILE, BACKUP);
writeFileSync(FILE, src, 'utf8');
console.log('补丁已写入，备份: ' + BACKUP);
console.log('字节数: ' + original.length + ' -> ' + src.length);
