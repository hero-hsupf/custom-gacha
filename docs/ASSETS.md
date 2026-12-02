# 美術資產清單與使用規範
本次使用使用者提供的原始素材。`assets/` 的 16 個檔案、`design/` 的 15 張圖及原始 `asset-manifest.json` 已完整入庫，保留原始位元組、尺寸、檔名與相對路徑。原始清單的 31 個項目均已核對，無缺件。

31 個圖檔的位元組數與 SHA256 符合清單，30 張 PNG 的尺寸、色彩模式及 alpha 範圍符合清單。ICO 可解碼為 16、32、48、64 px，清單僅提供檔案大小與 SHA256。已在奶油白與藍紫背景預覽 Logo、水獺、卡背與徽章，確認純魔法陣卡背沒有水獺，五種徽章的文字可辨。

與 Concept B、品牌總覽及角色三視圖比對後，Logo 候選保留魔法徽章與水獺召喚師的辨識特徵；各版本字標與裝飾細節有差異，橫式 Logo 在深底的字標對比偏弱。獨立水獺保留藍紫金帽、披風及手持卡片，披風扣件與服裝配件細節與三視圖有差異。Logo 與角色保留候選狀態，正式選用及實際顯示尺寸仍待審查。
|路徑|狀態|
|---|---|
|design/desktop/home.png、design/mobile/home.png|已入庫並核對的唯一 UI 母版，分別為 1448×1086、941×1672，均為全不透明 RGBA|
|design/desktop/collection.png、design/mobile/collection.png|改版參考；卡面比例等依 DESIGN_SYSTEM|
|design/desktop/workshop.png、design/mobile/workshop.png|改版參考|
|design/desktop/results-reference.png、design/mobile/results-reference.png|內容參考，外觀待統一|
|design/desktop/profile-reference.png、design/mobile/profile-reference.png|內容參考，外觀待統一|
|design/components/desktop-reference.png、design/components/mobile-reference.png|元件參考，非正式深色主題|
|design/brand/concept-b.png、asset-board.png、mascot-turnaround.png（同資料夾）|品牌、整體美術及角色母版|
|assets/brand/logo-emblem.png、logo-horizontal.png、logo-simple.png、app-icon.png|獨立生成候選；RGBA|
|assets/brand/favicon.png、favicon.ico|簡化 Logo 衍生，64px 及多尺寸 ICO|
|assets/mascot/otter.png|已與三視圖比對的獨立角色候選，服裝細節待審查|
|assets/cards/card-back.png|最新版純魔法陣，不含水獺；1024×1536 RGB|
|assets/effects/summon-circle.png|獨立魔法陣，1536×1024 RGBA|
|assets/rarity/sheet.png、n.png、r.png、sr.png、ssr.png、ur.png|原圖集及按透明間隙切割的五張徽章|
|assets/ui/decorations-sheet.png|透明圖集候選；未全部拆分|
背景、導覽專用圖示、獨立示範卡正面、單獨按鈕飾件尚未取得正式獨立版本。可使用母版局部裁切（需標明來源且不可帶不相關文字）或 CSS/SVG 自製基礎幾何與圖示，不能重新生成吉祥物或取用外部圖片。不得把整張 UI 當網站背景或熱點假介面。素材透明邊緣、縮小後辨識、Logo 一致性仍須目視驗收；卡背 RGB 不假稱透明。未核准素材以可辨識 placeholder 代替；V0.1 可先使用 CSS 星夜橫幅與文字示範卡。圖片/音訊使用權須確認，不將私人資料提交。

## STEP 3.3.1–3.3.2 原型用圖

召喚首頁沿用徽章 Logo、簡化 Logo、水獺候選、魔法陣、卡背和稀有度徽章。原型使用 CSS 漸層及基礎 SVG 幾何呈現星空、雲層、城堡剪影、導覽圖示與按鈕裝飾。示範卡片使用文字、基礎線條圖示與已有的水獺素材。獨立背景、正式導覽圖示、示範卡正面、按鈕飾件及裝飾圖集拆分仍待補齊。原型使用的 Logo 與水獺圖檔保留候選狀態。
