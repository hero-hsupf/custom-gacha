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

## STEP 3.3.2-C／D Design Kit V1.1 增量

來源為使用者提供的 `custom-gacha-design-kit-v1.1-delta.zip`。58 張增量 PNG 均依 ZIP 校驗表與[增量清單](../asset-manifest-v1.1.json)核對 SHA-256、大小、原始尺寸、PNG 色彩類型與 Alpha 像素分佈，按原相對路徑入庫。逐檔用途與來源可查增量清單。[V1.0 清單](../asset-manifest.json)及兩張唯一首頁母版供追溯與視覺比對。

| 處置 | 素材與使用位置 |
| --- | --- |
| 接入 | `backgrounds/summon-desktop.png` 和 `summon-mobile.png` 依斷點用於星夜卡池，`sidebar-background.png` 用於桌面側欄。背景等比填滿，裁切依視窗調整。 |
| 接入 | `brand/logo-primary.png` 用於桌面側欄、桌面迎賓徽圖與手機頁首，`mascot/otter-summoner.png` 用於主視覺。 |
| 接入 | `assets/nav/` 八款依路由綁定，桌面選取樣式採用 `nav-selected.png`。手機底導使用寬版 `mobile-nav-background.png`，另保留 CSS 安全區、文字與焦點。 |
| 接入 | `assets/cards/card-*.png` 五張示範卡正面等比容納，沿用獨立稀有度徽章。 |
| 接入 | 主次召喚按鈕、輪播箭頭、紫金徽條、金色分隔、奶油白機率面板；其他裝飾變體隨包收錄供後續使用。 |
| 保留 | `design/` 母版、品牌稿與角色三視圖、純魔法陣卡背、召喚魔法陣、五款稀有度徽章、App 圖示及 favicon。 |
| 封存於原路徑 | `logo-emblem.png`、`logo-horizontal.png`、`logo-simple.png` 和 `otter.png` 為歷史候選，`decorations-sheet.png` 為備用圖集。 |
| 原型備援 | 月光與晨曦卡池保留 CSS／SVG 主題與原型月亮，通知鈴沿用線條圖示。 |

缺少符合母版比例的寬版透明主視覺金框、四個可獨立放置的角飾、透明中心的純金手機底導框、正式通知鈴及另外兩個卡池的獨立背景。主視覺寬框與其他缺件沿用原型，手機底導使用已交付的星夜金框。桌面選取項目前使用新版紫金底及淺色文字，與 V1.0 母版的奶油金底及深字有差異。卡片名稱維持原定名稱，SR「月光雲海」新圖為城堡，R「祈願水晶球」為藥水，N「微光星石」為水晶，待確認圖名是否對齊。

## 工坊預覽的無框插畫

工坊使用 `assets/ui/panel-frame-gold.png` 作為唯一的透明中心金框。兩批交付素材均未包含下列卡片的無框原圖。現有示範卡已將舊框與插畫合成，框飾遮住的畫面無法還原。工坊暫時等比裁取中心的乾淨插畫區，畫面四周會縮減，原始素材保留供首頁和收藏圖鑑使用。

| 稀有度 | 卡片 | 已交付的合成圖 |
| --- | --- | --- |
| N | 微光星石 | `assets/cards/card-n-crystal.png` |
| R | 祈願水晶球 | `assets/cards/card-r-potion.png` |
| SR | 月光雲海 | `assets/cards/card-sr-castle.png` |
| SSR | 星夜魔法書 | `assets/cards/card-ssr-spellbook.png` |
| UR | 水獺召喚師 | `assets/cards/card-ur-otter.png` |
