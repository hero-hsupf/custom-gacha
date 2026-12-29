"""Verify the reveal flow and optionally record desktop and mobile walkthroughs."""
from argparse import ArgumentParser
from pathlib import Path
from time import monotonic

from playwright.sync_api import expect, sync_playwright


def counts(page):
    return page.evaluate("""async () => {
        const { listOwnedCards, listSummons } = await import('./src/storage/summon-records.js');
        return [(await listSummons()).length, (await listOwnedCards()).map(({ count }) => count)];
    }""")


def verify_reveal(page, url, mobile):
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(url)
    page.evaluate("""async () => {
        const { saveWorkshopCard } = await import('./src/storage/workshop-cards.js');
        const { saveWorkshopPool } = await import('./src/storage/workshop-pools.js');
        const common = await saveWorkshopCard({ name: '微光石', rarity: 'N',
            image: { kind: 'sample', path: 'cards/card-n-crystal.png' } });
        const ultra = await saveWorkshopCard({ name: '星夜水獺', rarity: 'UR',
            image: { kind: 'sample', path: 'cards/card-ur-otter.png' } });
        await saveWorkshopPool({ name: '星夜試煉 N', cardIds: [common.id] });
        await saveWorkshopPool({ name: '星夜試煉 UR', cardIds: [ultra.id] });
    }""")
    page.reload()
    pool = page.get_by_role("combobox", name="選擇卡池")
    summon = page.locator("#start-summon")
    dialog = page.get_by_role("dialog")
    status = dialog.get_by_role("status")
    flip = dialog.get_by_role("button", name="點擊翻牌")
    opening = None
    waiting = None
    for count, (rarity, name) in enumerate([("N", "微光石"), ("UR", "星夜水獺")], 1):
        pool.select_option(label=f"星夜試煉 {rarity} · 自訂")
        started = monotonic()
        summon.evaluate("button => { button.click(); button.click(); }")
        expect(dialog).to_have_attribute("data-phase", "opening")
        expect(status).to_have_text("星光正在聚集")
        expect(flip).to_be_disabled()
        assert counts(page)[0] == count
        assert dialog.get_attribute("data-rarity") is None
        content = dialog.inner_html()
        if opening is None:
            opening = content
        else:
            assert content == opening
        expect(dialog).to_have_attribute("data-phase", "waiting")
        assert monotonic() - started >= 2.8
        expect(status).to_have_text("點擊翻牌")
        content = dialog.inner_html()
        if waiting is None:
            waiting = content
        else:
            assert content == waiting
        page.wait_for_timeout(450)
        if mobile:
            flip.tap()
        else:
            flip.press("Enter")
        expect(dialog.get_by_role("heading", name=name)).to_be_visible()
        expect(dialog.get_by_role("img", name=rarity, exact=True)).to_be_visible()
        expect(dialog).to_have_attribute("data-rarity", rarity.lower())
        glow = dialog.locator(".reveal-glow").evaluate("el => getComputedStyle(el).animationName")
        assert glow == ("reveal-ur" if rarity == "UR" else "reveal-halo")
        orbit = dialog.locator(".reveal-orbit").evaluate("el => getComputedStyle(el).animationName")
        assert orbit == ("reveal-orbit" if rarity == "UR" else "none")
        page.wait_for_timeout(1450)
        dialog.get_by_role("button", name="查看召喚結果").click()
        expect(page.locator("#summon-result")).to_contain_text(name)
        assert counts(page) == [count, [1] * count]

    # Skip and refresh each rarity after the record has already been committed.
    for index, (rarity, name) in enumerate([("N", "微光石"), ("UR", "星夜水獺")]):
        pool.select_option(label=f"星夜試煉 {rarity} · 自訂")
        summon.click()
        expect(dialog).to_have_attribute("data-phase", "opening")
        dialog.get_by_role("button", name="跳過動畫").click()
        expect(dialog.get_by_role("heading", name=name)).to_be_visible()
        expect(dialog).not_to_have_class("summon-reveal reveal-effects")
        dialog.get_by_role("button", name="查看召喚結果").click()

        page.get_by_role("button", name="準備下一次召喚").click()
        summon.click()
        expect(dialog).to_have_attribute("data-phase", "opening")
        page.reload()
        expect(page.locator("#summon-result")).to_contain_text(name)
        expect(dialog).to_have_count(0)
        assert counts(page) == ([4, [3, 1]] if index == 0 else [6, [3, 3]])

    page.emulate_media(reduced_motion="reduce")
    summon.click()
    expect(dialog).to_have_attribute("data-phase", "waiting")
    assert dialog.locator(".reveal-circle").evaluate("el => getComputedStyle(el).animationName") == "none"
    page.keyboard.press("Escape")
    expect(dialog.get_by_role("heading", name="星夜水獺")).to_be_visible()
    assert counts(page) == [7, [3, 4]]
    assert not errors, errors


if __name__ == "__main__":
    parser = ArgumentParser()
    parser.add_argument("--url", default="http://127.0.0.1:3000/")
    parser.add_argument("--chromium")
    parser.add_argument("--videos", type=Path)
    args = parser.parse_args()
    if args.videos:
        args.videos.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=args.chromium)
        for name, width, height in [("desktop", 1448, 1086), ("mobile", 390, 844)]:
            options = {"record_video_dir": str(args.videos), "record_video_size": {"width": width, "height": height}} if args.videos else {}
            context = browser.new_context(viewport={"width": width, "height": height}, is_mobile=name == "mobile",
                                          has_touch=name == "mobile", **options)
            page = context.new_page()
            try:
                verify_reveal(page, args.url, name == "mobile")
                print(f"{width}×{height} N／UR 開場一致、翻牌、跳過、重整、連點及低動態通過")
            finally:
                context.close()
            if args.videos:
                page.video.save_as(args.videos / f"summon-reveal-{name}.webm")
        browser.close()
