// url-admin Worker
// Secrets required: GITHUB_TOKEN, ADMIN_PASSWORD
// Route: url.chiacheng1112.com/api/*

const OWNER = 'Jiachang1112';
const REPO = 'URL';
const GH = `https://api.github.com/repos/${OWNER}/${REPO}/contents/`;
const ORIGIN = 'https://url.chiacheng1112.com';

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': ORIGIN,
      'Access-Control-Allow-Headers': 'Authorization, Content-Type',
      'Access-Control-Allow-Methods': 'GET, PUT, POST, OPTIONS'
    }
  });
}

async function hmac(key, text) {
  const cryptoKey = await crypto.subtle.importKey(
    'raw', new TextEncoder().encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']
  );
  const signature = await crypto.subtle.sign('HMAC', cryptoKey, new TextEncoder().encode(text));
  return btoa(String.fromCharCode(...new Uint8Array(signature))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function makeSession(env) {
  const exp = Date.now() + 7 * 24 * 60 * 60 * 1000;
  const sig = await hmac(env.ADMIN_PASSWORD + '|' + env.GITHUB_TOKEN, String(exp));
  return `${exp}.${sig}`;
}

async function checkSession(env, request) {
  const header = request.headers.get('Authorization') || '';
  const token = header.replace(/^Bearer\s+/i, '');
  const [exp, sig] = token.split('.');
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  return sig === await hmac(env.ADMIN_PASSWORD + '|' + env.GITHUB_TOKEN, exp);
}

async function github(env, path, options = {}) {
  const response = await fetch(GH + path, {
    ...options,
    headers: {
      Authorization: 'Bearer ' + env.GITHUB_TOKEN,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'url-admin-worker',
      ...(options.headers || {})
    }
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.message || ('GitHub HTTP ' + response.status));
  return body;
}

const decode = (base64) => new TextDecoder().decode(
  Uint8Array.from(atob(base64.replace(/\n/g, '')), (c) => c.charCodeAt(0))
);
const encode = (text) => btoa(String.fromCharCode(...new TextEncoder().encode(text)));

function validateFolders(folders) {
  if (folders === undefined) return '';
  if (!Array.isArray(folders)) return '資料夾格式錯誤';
  for (const folder of folders) {
    if (typeof folder !== 'string' || !folder.trim() || folder.includes('/') || folder.length > 40) return '資料夾名稱錯誤';
  }
  return '';
}

function validateItems(items) {
  if (!Array.isArray(items)) return '清單格式錯誤';
  const seen = new Set();
  for (const item of items) {
    if (!item.title || !item.url) return '每一筆都要填標題和目標';
    if (!/^[a-z0-9-_]+$/.test(item.short || '')) return `短網址「${item.short}」格式錯誤`;
    if (seen.has(item.short)) return `短網址「${item.short}」重複了`;
    seen.add(item.short);
    if (item.type !== '檔案' && item.type !== '連結') return '類型錯誤';
  }
  return '';
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === 'OPTIONS') return json({});
    if (!env.GITHUB_TOKEN || !env.ADMIN_PASSWORD) return json({ error: 'Worker 密鑰尚未設定' }, 500);

    try {
      if (url.pathname === '/api/login' && request.method === 'POST') {
        const { password } = await request.json().catch(() => ({}));
        if (!password || password !== env.ADMIN_PASSWORD) return json({ error: '密碼錯誤' }, 401);
        return json({ token: await makeSession(env) });
      }

      if (url.pathname === '/api/public' && request.method === 'GET') {
        const file = await github(env, 'data.json');
        const data = JSON.parse(decode(file.content));
        return json({ items: data.items || [], folders: data.folders || [] });
      }

      if (!(await checkSession(env, request))) return json({ error: '請先登入' }, 401);

      if (url.pathname === '/api/data' && request.method === 'GET') {
        const file = await github(env, 'data.json');
        const data = JSON.parse(decode(file.content));
        return json({ items: data.items || [], folders: data.folders || [], sha: file.sha });
      }

      if (url.pathname === '/api/data' && request.method === 'PUT') {
        const { items, folders, sha } = await request.json().catch(() => ({}));
        const problem = validateItems(items) || validateFolders(folders);
        if (problem) return json({ error: problem }, 400);
        for (const folder of folders || []) {
          const keepPath = ('files/' + folder + '/.gitkeep').split('/').map(encodeURIComponent).join('/');
          try {
            await github(env, keepPath);
          } catch {
            await github(env, keepPath, {
              method: 'PUT',
              body: JSON.stringify({ message: 'Create folder ' + folder, content: '' })
            });
          }
        }
        const result = await github(env, 'data.json', {
          method: 'PUT',
          body: JSON.stringify({
            message: 'Update links',
            content: encode(JSON.stringify({ folders: folders || [], items }, null, 2) + '\n'),
            sha
          })
        });
        return json({ sha: result.content.sha });
      }

      if (url.pathname === '/api/file' && request.method === 'DELETE') {
        const body = await request.json();
        const path = String(body.path || '');
        if (!path.startsWith('files/') || path.includes('..')) return json({ error: '路徑不正確' }, 400);
        const encoded = path.split('/').map(encodeURIComponent).join('/');
        const file = await github(env, encoded);
        await github(env, encoded, {
          method: 'DELETE',
          body: JSON.stringify({ message: 'Delete ' + path, sha: file.sha })
        });
        return json({ ok: true });
      }

      if (url.pathname === '/api/folder' && request.method === 'DELETE') {
        const body = await request.json();
        const name = String(body.name || '').trim();
        if (!name || /[\/:*?"<>|]/.test(name)) return json({ error: '資料夾名稱不正確' }, 400);
        const dir = ('files/' + name).split('/').map(encodeURIComponent).join('/');
        try {
          const entries = await github(env, dir);
          for (const entry of Array.isArray(entries) ? entries : []) {
            if (entry.type === 'file') {
              const encoded = entry.path.split('/').map(encodeURIComponent).join('/');
              await github(env, encoded, {
                method: 'DELETE',
                body: JSON.stringify({ message: 'Delete ' + entry.path, sha: entry.sha })
              });
            }
          }
        } catch (error) {
          if (!String(error.message).includes('Not Found')) throw error;
        }
        return json({ ok: true });
      }

      if (url.pathname === '/api/upload' && request.method === 'POST') {
        const { name, content } = await request.json().catch(() => ({}));
        if (!/^[\p{L}\p{N}][\p{L}\p{N}._-]*(\/[\p{L}\p{N}][\p{L}\p{N}._-]*)*$/u.test(name || '') || !content) return json({ error: '檔名或內容錯誤' }, 400);
        if (content.length > 28 * 1024 * 1024) return json({ error: '檔案太大，請控制在 20 MB 以內' }, 400);
        const path = 'files/' + name;
        const apiPath = path.split('/').map(encodeURIComponent).join('/');
        let sha;
        try { sha = (await github(env, apiPath)).sha; } catch { sha = undefined; }
        await github(env, apiPath, {
          method: 'PUT',
          body: JSON.stringify({ message: 'Upload ' + name, content, ...(sha ? { sha } : {}) })
        });
        return json({ path });
      }

      return json({ error: 'Not found' }, 404);
    } catch (error) {
      return json({ error: error.message }, 500);
    }
  }
};
