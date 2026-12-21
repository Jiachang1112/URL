const grid = document.getElementById('grid');
const count = document.getElementById('count');
const empty = document.getElementById('empty');
const search = document.getElementById('search');
const filters = document.getElementById('filters');
let items = [];
let activeCategory = '全部';

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));
}

function renderFilters() {
  const categories = ['全部', ...new Set(items.map((item) => item.category).filter(Boolean))];
  filters.innerHTML = categories.map((category) => `
    <button class="chip" type="button" data-category="${escapeHtml(category)}"
      aria-pressed="${category === activeCategory}">${escapeHtml(category)}</button>`).join('');
  filters.querySelectorAll('.chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      activeCategory = chip.dataset.category;
      renderFilters();
      render();
    });
  });
}

function render() {
  const keyword = search.value.trim().toLowerCase();
  const visible = items.filter((item) => {
    const inCategory = activeCategory === '全部' || item.category === activeCategory;
    const haystack = [item.title, item.category, item.type, item.short, item.description]
      .join(' ').toLowerCase();
    return inCategory && (!keyword || haystack.includes(keyword));
  });

  count.textContent = `共 ${visible.length} 項資料`;
  empty.hidden = visible.length > 0;
  grid.innerHTML = visible.map((item) => `
    <a class="card" href="${escapeHtml(item.url)}">
      <div class="meta"><span>${escapeHtml(item.category || '資料')}</span><span>${escapeHtml(item.date || '')}</span></div>
      <h2>${escapeHtml(item.title)}</h2>
      <p>${escapeHtml(item.description || '')}</p>
      <span class="open">${item.type === '連結' ? '開啟連結' : '開啟／下載'}</span>
      ${item.short ? `<span class="short">/${escapeHtml(item.short)}</span>` : ''}
    </a>`).join('');
}

search.addEventListener('input', render);

fetch('data.json')
  .then((response) => {
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return response.json();
  })
  .then((data) => {
    items = Array.isArray(data.items) ? data.items : [];
    renderFilters();
    render();
  })
  .catch(() => {
    count.textContent = '';
    empty.hidden = false;
    empty.textContent = '資料清單載入失敗，請重新整理頁面。';
  });
