# 美術資產清單與使用規範
本次僅使用使用者提供的原始素材，不引入外部素材或重設角色。素材包已提供，但 ZIP 超過執行環境的 32 MiB 附件傳輸上限。交接分支目前缺少 `assets/`、`design/` 與 `asset-manifest.json`，下列路徑與規格為交接清單，素材包實際內容尚待查驗。

取得可讀取的素材包後，保留原始圖片、尺寸、檔名與目錄結構，依 `asset-manifest.json` 驗證 SHA256、尺寸、圖片模式及 alpha 範圍，並目視檢查透明邊緣、Logo、水獺與三視圖的一致性、純魔法陣卡背及 N／R／SR／SSR／UR 五張徽章。驗證結果與缺件更新至既有設計交接分支及 PR #1。
|路徑|狀態|
|---|---|
|design/desktop/home.png、design/mobile/home.png|唯一 UI 母版原圖|
|design/desktop/collection.png、design/mobile/collection.png|改版參考；卡面比例等依 DESIGN_SYSTEM|
|design/desktop/workshop.png、design/mobile/workshop.png|改版參考|
|design/desktop/results-reference.png、design/mobile/results-reference.png|內容參考，外觀待統一|
|design/desktop/profile-reference.png、design/mobile/profile-reference.png|內容參考，外觀待統一|
|design/components/desktop-reference.png、design/components/mobile-reference.png|元件參考，非正式深色主題|
|design/brand/concept-b.png、asset-board.png、mascot-turnaround.png（同資料夾）|品牌、整體美術及角色母版|
|assets/brand/logo-emblem.png、logo-horizontal.png、logo-simple.png、app-icon.png|獨立生成候選；RGBA|
|assets/brand/favicon.png、favicon.ico|簡化 Logo 衍生，64px 及多尺寸 ICO|
|assets/mascot/otter.png|獨立角色候選，須與三視圖確認|
|assets/cards/card-back.png|最新版純魔法陣，不含水獺；1024×1536 RGB|
|assets/effects/summon-circle.png|獨立魔法陣，1536×1024 RGBA|
|assets/rarity/sheet.png、n.png、r.png、sr.png、ssr.png、ur.png|原圖集及按透明間隙切割的五張徽章|
|assets/ui/decorations-sheet.png|透明圖集候選；未全部拆分|
背景、導覽專用圖示、獨立示範卡正面、單獨按鈕飾件尚未取得正式獨立版本。可使用母版局部裁切（需標明來源且不可帶不相關文字）或 CSS/SVG 自製基礎幾何與圖示，不能重新生成吉祥物或取用外部圖片。不得把整張 UI 當網站背景或熱點假介面。素材透明邊緣、縮小後辨識、Logo 一致性仍須目視驗收；卡背 RGB 不假稱透明。未核准素材以可辨識 placeholder 代替；V0.1 可先使用 CSS 星夜橫幅與文字示範卡。圖片/音訊使用權須確認，不將私人資料提交。
