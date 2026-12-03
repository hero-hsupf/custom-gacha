# Custom Gacha

繁體中文、高度自訂、可愛療癒風的免費抽卡模擬器。創造、召喚、收藏。
目前狀態為 V0.1 網站基礎架構、召喚首頁及收藏圖鑑原型。公開儲存庫只存程式與公開素材，不存私人收藏。
預設：經典收藏卡、可自訂稀有度、稀有度機率抽卡、無限免費、魔法召喚、逐張手動翻牌、3–5 秒、神秘未取得卡、累積持有數量、網格圖鑑。
品牌：Custom Gacha；水獺召喚師；可愛療癒；電腦左側、手機底部導覽；首版繁體中文。

## 啟動 V0.1 原型

需要 Node.js 22 以上、npm 與 Python 3。從儲存庫根目錄執行 `npm run dev`，在同一台電腦開啟 `http://127.0.0.1:3000/`。網站程式無需安裝套件或建置。

首頁可切換三個示範卡池，並從「機率詳情」查閱各卡池的示例機率。桌面固定左側導覽，手機固定底部導覽。單次與十連召喚在原型中維持停用，實際抽卡及持久化留到後續版本。

伺服器啟動後，可開啟 `http://127.0.0.1:3000/#collection` 直接查看收藏圖鑑。圖鑑列出五張示範卡片，「我的收藏」顯示空狀態。

Cloud Web preview 需要先在環境設定的 **HTTP Previews** 加入 3000 並套用到目前對話。伺服器須以 `npm run dev -- --host 0.0.0.0 --port 3000` 啟動，再使用平台提供的驗證預覽網址。跨終端保留服務時，將輸出寫入持續可用的日誌檔。

執行 `npm test` 檢查導覽、路由、機率與素材，執行 `python3 tests/preview_server_test.py` 檢查終端日誌管線關閉時的 HTTP 回應。另可在伺服器執行中，以已安裝 Playwright 的 Python 環境執行 `python3 tests/browser_smoke.py --chromium /usr/bin/chromium`，並依環境調整 Chromium 路徑。加上 `--screenshots <資料夾>` 可為首頁和收藏圖鑑各輸出桌面、手機的首屏與完整頁面 PNG。

## 文件
- [完整需求](docs/PRD.md)
- [版本路線圖](docs/ROADMAP.md)
- [設計規範](docs/DESIGN.md)
- [技術架構](docs/ARCHITECTURE.md)
- [V0.1 驗收標準](docs/V0.1_ACCEPTANCE.md)
- [更新紀錄](CHANGELOG.md)

所有資源純虛擬，不涉及真實金錢。尚未指定程式授權；不代表允許任意再利用。
