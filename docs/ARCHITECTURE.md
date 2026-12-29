# 技術架構（待實作的建議）
首版採用 HTML/CSS/JavaScript ES modules 靜態網站，GitHub Pages，無伺服器及登入。選擇低依賴、易理解方案；未來可視規模改用框架。
## 模組
src/engine：純抽卡函式、機率驗證、保底/庫存/資源規則；隨機來源可注入以便測試。
src/storage：IndexedDB 版本化 schema、交易、資料遷移、匯入匯出；localStorage 僅少量偏好。
src/ui：頁面、表單、卡面、響應式導覽、可及性。
src/reveal：動畫與音效，讀取已確定的結果，不重抽。
src/analytics：歷史統計、隔離的模擬模式。
tests：使用確定性 RNG 測試與統計測試。
## 資料模型
Card(id,name,imageAssetId,imageUrl,rarityId,description,tags,appearance,enabled)
Rarity(id,name,rank,color,stars,effect)
Pool(id,name,description,cover,entries,rarityRates,mode,rules,resource,schedule,enabled)
PoolEntry(cardId,weight,stock,enabled)
DrawBatch(id,poolId,time,configSnapshot,results,resourceDelta)
Collection(cardId,count,firstAt,lastAt); acquisition ledger retains source pool.
PityState(groupId,counters,guaranteeFlags); Wallet(id,balance); Asset(id,blob,mime); Showcase(id,name,layout,background); Settings.

V0.2 第一輪使用 `custom-gacha` IndexedDB v1 的 `workshop-cards` store。工坊卡片保存 `id`、`name`、`rarity` 與 `image`。圖片為示範素材相對路徑或本機 Blob，與卡片在同一筆交易提交。新增時由 IndexedDB 配發 ID，後續儲存沿用原 ID。複驗以固定網站位址重新整理後從工坊清單開啟原卡為準。

基本卡池管理將同一資料庫升級至 v2，保留既有卡片與 Blob，新增 `workshop-pools` store。卡池記錄包含 `id`、`name`、`description` 與 `cardIds`，使用原卡 ID 顯示名稱、稀有度及圖片。儲存時以同一筆交易更新整個卡池記錄，取消選卡只變更該卡池的 `cardIds`，可保存空卡池。

卡池機率設定隨卡池記錄保存於 `probability` 欄位。缺少此欄位的卡池預設等機率。稀有度百分比以基點整數儲存（100% 為 10,000），總和可精確比對。逐卡機率由當前卡池成員即時計算，顯示時才四捨五入。空卡池可先保存設定，選入卡片後再驗證合計和有正機率的稀有度是否有卡。

個別卡片權重儲存在卡池的 `probability.weights`，以卡片 ID 為鍵。未指定的成員權重為 1。預覽以當前成員權重加總並計算比例，有成員且總權重為 0 時禁止儲存。

## 正確性
V0.3 單抽將 IndexedDB 升至 v3。一次 readwrite 交易讀取卡池和工坊卡片，沿用機率預覽的計算結果，按召喚 ID 去重，並同時寫入 `summon-history` 與 `owned-cards`。歷史保存抽到當下的卡面與池名快照。頁面在交易完成後顯示結果，重整只讀回資料。

單抽演出由 `src/reveal` 讀取已保存的卡片快照。開場與待翻牌階段只渲染共用素材，揭曉時才載入正面與徽章。翻牌與跳過共用同一個揭曉流程，重整由首頁直接讀回既有結果。

每次抽卡在同一 IndexedDB readwrite transaction 驗證當前狀態、計算結果、更新資源/庫存/保底/收藏/歷史；以 batch ID 去重，提交成功後才演出。多抽逐張套用規則；保底優先序與特殊衝突需專項規格。禁止空池、負權重、非有限數值、無候選稀有度、超額抽取；失敗不扣資源。歷史快照保留當時資料。模擬不改正式資料。
## 安全及備份
不將本機上傳資料提交公開 GitHub；不存密碼或 token。圖片/音訊驗證格式與大小，使用安全 DOM API，禁止注入 HTML；外部圖像跨域可能影響圖片匯出。備份含 schema 版本、媒體及資料；匯入前驗證、顯示衝突與確認，失敗回滾。處理 quota 與清除資料風險；不保證跨裝置同步。無現金交易。
## 測試
單元：等機率/權重/稀有度、零機率、無效池、保底邊界、資源不足、庫存耗盡、批次一致性。
整合：新增→抽卡→收藏→刷新→備份還原、跳過動畫不重發、改名不改歷史、刪除/重置確認、多分頁競爭。
UI：鍵盤、低動態、手機與桌面、音訊播放限制、儲存失敗。
部署：相對路徑適用 GitHub Pages 專案子路徑；正式網站尚未開通。
