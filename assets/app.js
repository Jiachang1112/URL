const list = document.getElementById('list');
const empty = document.getElementById('empty');

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));
}

fetch('data.json')
  .then((response) => {
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return response.json();
  })
  .then((data) => {
    const items = Array.isArray(data.items) ? data.items : [];
    empty.hidden = items.length > 0;
    list.innerHTML = items.map((item) => {
      const isFile = item.type !== '連結';
      return `
        <a class="item" href="${escapeHtml(item.url)}"${isFile ? ' download' : ''}>
          <span class="title">${escapeHtml(item.title)}</span>
          <span class="action">${isFile ? '下載' : '開啟'}</span>
        </a>`;
    }).join('');
  })
  .catch(() => {
    empty.hidden = false;
    empty.textContent = '載入失敗，請重新整理。';
  });
