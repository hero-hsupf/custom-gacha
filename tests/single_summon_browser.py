"""Exercise single summons and IndexedDB transactions in Chromium."""
from argparse import ArgumentParser
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


def verify_summons(page, url, width, height, screenshots):
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(url)
    page.evaluate("""async () => {
        const { saveWorkshopCard } = await import('./src/storage/workshop-cards.js');
        const { saveWorkshopPool } = await import('./src/storage/workshop-pools.js');
        const card = await saveWorkshopCard({ name: '星夜水獺', rarity: 'UR',
            image: { kind: 'sample', path: 'cards/card-ur-otter.png' } });
        const other = await saveWorkshopCard({ name: '月光城堡', rarity: 'SR',
            image: { kind: 'sample', path: 'cards/card-sr-castle.png' } });
        await saveWorkshopPool({ name: '星夜工坊 · 等機率', cardIds: [card.id] });
        await saveWorkshopPool({ name: '星夜工坊 · 稀有度', cardIds: [card.id, other.id],
            probability: { mode: 'rarity', rates: { UR: 10000 } } });
        await saveWorkshopPool({ name: '星夜工坊 · 個別權重', description: '沿著星光，召喚收藏中的魔法卡片。', cardIds: [card.id, other.id],
            probability: { mode: 'weight', weights: { [card.id]: 2, [other.id]: 0 } } });
        await saveWorkshopPool({ name: '空池', cardIds: [] });
        await saveWorkshopPool({ name: '無效池', cardIds: [card.id],
            probability: { mode: 'weight', weights: { [card.id]: 0 } } });
    }""")
    page.reload()
    selector = page.get_by_role("combobox", name="選擇卡池")
    expect(selector.locator("option")).to_have_count(8)
    page.get_by_role("button", name="上一個卡池").click()
    expect(page.get_by_role("heading", name="無效池", level=1)).to_be_visible()
    result = page.locator("#summon-result")
    button = page.get_by_role("button", name="單次召喚")
    for label, reason in [("空池", "沒有卡片"), ("無效池", "總權重為 0")]:
        selector.select_option(label=f"{label} · 自訂")
        expect(button).to_be_disabled()
        expect(page.locator("#draw-note")).to_contain_text(reason)

    for count, mode in enumerate(("等機率", "稀有度", "個別權重"), start=1):
        selector.select_option(label=f"星夜工坊 · {mode} · 自訂")
        expect(button).to_be_enabled()
        button.evaluate("element => { element.click(); element.click(); }")
        page.get_by_role("button", name="跳過動畫").click()
        page.get_by_role("button", name="查看召喚結果").click()
        expect(result).to_contain_text(f"持有 {count} 張")
        expect(result).to_contain_text("星夜水獺")
        expect(button).to_be_disabled()
        page.reload()
        expect(result).to_contain_text(f"持有 {count} 張")
        expect(selector).to_have_value(str(count + 2))

    expect(page.get_by_role("heading", name="星夜工坊 · 個別權重", level=1)).to_be_visible()
    expect(page.locator(".hero-heading p")).to_have_text("沿著星光，召喚收藏中的魔法卡片。")
    expect(page.locator(".hero")).to_have_attribute("data-theme", "starry")
    assert page.evaluate("document.documentElement.scrollWidth") == width
    if screenshots:
        if width < 768:
            page.evaluate("window.scrollTo(0, document.documentElement.scrollHeight)")
        page.screenshot(path=screenshots / f"single-summon-{width}x{height}.png", full_page=width < 768, scale="device")

    page.get_by_role("link", name="抽卡歷史", exact=True).last.click()
    entries = page.get_by_role("region", name="召喚紀錄").locator(".summoned-card")
    expect(entries).to_have_count(3)
    expect(entries.first).to_contain_text("個別權重")
    page.goto(url + "#collection")
    owned = page.get_by_role("region", name="我的收藏")
    expect(owned.get_by_role("heading", name="星夜水獺")).to_be_visible()
    expect(owned).to_contain_text("持有 3 張")
    expect(owned.get_by_role("heading", name="尚無收藏")).to_be_hidden()

    counts = page.evaluate("""async () => {
        const { listOwnedCards, listSummons, saveSingleSummon } = await import('./src/storage/summon-records.js');
        const records = await Promise.all([saveSingleSummon(1, 'retry-id'), saveSingleSummon(1, 'retry-id')]);
        if (records.some(record => record.count !== 4)) throw new Error('Duplicate request changed the count');
        const put = IDBObjectStore.prototype.put;
        IDBObjectStore.prototype.put = function (...args) {
            if (this.name === 'owned-cards') throw new DOMException('Test write failure', 'QuotaExceededError');
            return put.apply(this, args);
        };
        try {
            await saveSingleSummon(1, 'failed-id').then(
                () => { throw new Error('The transaction should fail'); },
                error => { if (error.name !== 'QuotaExceededError') throw error; },
            );
        } finally {
            IDBObjectStore.prototype.put = put;
        }
        return [(await listSummons()).length, (await listOwnedCards())[0].count];
    }""")
    assert counts == [4, 4], counts
    assert not errors, errors
    print(f"{width}×{height} 三種單抽、重整、重複請求與交易回滾通過")


if __name__ == "__main__":
    parser = ArgumentParser()
    parser.add_argument("--url", default="http://127.0.0.1:3000/")
    parser.add_argument("--chromium")
    parser.add_argument("--screenshots", type=Path)
    args = parser.parse_args()
    if args.screenshots:
        args.screenshots.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=args.chromium)
        for width, height, scale in [(1448, 1086, 2), (390, 844, 3)]:
            page = browser.new_page(viewport={"width": width, "height": height}, is_mobile=width < 768,
                                    has_touch=width < 768, device_scale_factor=scale)
            verify_summons(page, args.url, width, height, args.screenshots)
            page.close()
        browser.close()
