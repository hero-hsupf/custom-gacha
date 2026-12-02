# 美術資產清單與使用規範
本次僅使用對話內已生成或使用者提供的圖片；不引入外部素材，不重設角色。素材包為獨立交付，GitHub 此次文字提交不包含 PNG/ICO（連接介面無法直接將本地大型二進位檔傳入）。下列是素材包相對路徑，不表示已在 repo。解壓至 repo 根目錄後由 Codex 驗證並提交獨立 PR。asset-manifest.json 記錄尺寸、模式、alpha 範圍、SHA256；不得假稱透明品質已全面驗收。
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