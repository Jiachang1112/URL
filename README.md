# URL

個人公開資料入口：簡報、文件與常用連結集中在一個靜態網站，支援搜尋、分類與短網址跳轉。

## 結構

- `index.html`：資料庫首頁
- `data.json`：資料清單，新增項目改這裡
- `files/`：簡報、PDF 等公開檔案放這裡
- `404.html`：短網址跳轉，例如 `/ai-store`、`/github`
- `assets/`：樣式與前端程式

## 新增資料

1. 把檔案放進 `files/`，檔名用英文小寫與連字號。
2. 在 `data.json` 的 `items` 加一筆：

```json
{
  "title": "標題",
  "category": "簡報",
  "type": "檔案",
  "url": "files/example.pptx",
  "short": "example",
  "date": "2026-12-21",
  "description": "一句話說明。"
}
```

3. 推上 GitHub 後，首頁會出現卡片，`/example` 也能直接跳轉。

## 綁定網域（GitHub Pages）

1. GitHub repo → Settings → Pages → Source 選 `main` 分支根目錄。
2. Custom domain 填子網域（例如 `url.chiacheng1112.com`），repo 根目錄會產生 `CNAME` 檔。
3. Cloudflare DNS 新增 CNAME：名稱 `url`，目標 `jiachang1112.github.io`，先選 DNS only。
4. 等 GitHub 驗證完成後開啟 Enforce HTTPS。

## 注意

這是公開 repo 與公開網站，任何人都能下載裡面的檔案。不要放密碼、私人文件或未公開資料。
