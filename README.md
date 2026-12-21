# URL

簡報、文件與連結，集中在一個靜態網站，點了直接下載或開啟，支援短網址跳轉。

## 結構

- `index.html`：首頁
- `data.json`：清單，新增項目改這裡
- `files/`：簡報、PDF 等檔案放這裡
- `404.html`：短網址跳轉，例如 `/ai-store`、`/github`
- `assets/`：樣式與前端程式

## 新增資料

1. 把檔案放進 `files/`，檔名用英文小寫與連字號。
2. 在 `data.json` 的 `items` 加一筆：

```json
{
  "title": "標題",
  "type": "檔案",
  "url": "files/example.pptx",
  "short": "example"
}
```

連結就把 `type` 改成 `連結`、`url` 改成網址。推上 GitHub 後，首頁會出現一列，`/example` 也能直接跳轉。

## 網域

GitHub Pages 綁定 `url.chiacheng1112.com`，Cloudflare DNS 用 CNAME 指向 `jiachang1112.github.io`（DNS only）。
