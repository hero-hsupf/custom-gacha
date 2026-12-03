"""Exercise the static prototype with Playwright and optionally capture both viewports."""
from argparse import ArgumentParser
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


def verify_rate_panel(page):
    panel = page.locator(".rate-preview").bounding_box()
    heading = page.locator(".rate-preview h2").bounding_box()
    assert heading["y"] - panel["y"] >= 28
    badges = page.locator(".rate-list .rarity-badge")
    assert badges.evaluate_all("(images) => images.every(img => getComputedStyle(img).objectFit === 'contain')")
    for selector in ("img", "span"):
        boxes = [element.bounding_box() for element in page.locator(f".rate-list li > {selector}").all()]
        assert len(boxes) == 5
        for first, second in zip(boxes, boxes[1:]):
            assert second["x"] - (first["x"] + first["width"]) >= 6
        for content in boxes:
            assert content["x"] - panel["x"] >= 12
            assert panel["x"] + panel["width"] - content["x"] - content["width"] >= 12
            assert panel["y"] + panel["height"] - content["y"] - content["height"] >= 16


def verify_layout(page, width, height, mobile):
    assert page.evaluate("document.documentElement.scrollWidth") == width
    verify_rate_panel(page)
    nav = page.get_by_role("navigation", name="手機導覽" if mobile else "桌面導覽")
    expect(nav).to_be_visible()
    inactive_nav = page.get_by_role("navigation", name="桌面導覽" if mobile else "手機導覽")
    expect(inactive_nav).to_be_hidden()
    for link in nav.get_by_role("link").all():
        assert link.bounding_box()["height"] >= 44
    if mobile:
        box = nav.bounding_box()
        assert abs(box["y"] + box["height"] - height) < 1
        assert [text.strip() for text in nav.get_by_role("link").all_text_contents()] == ["召喚", "收藏", "工坊", "我的"]
        heading = page.locator(".hero-heading").bounding_box()
        art = page.locator(".hero-scene").bounding_box()
        assert heading["y"] + heading["height"] <= art["y"]
        page.evaluate("window.scrollTo(0, document.documentElement.scrollHeight)")
        details = page.locator(".pool-details").bounding_box()
        assert details["y"] + details["height"] <= box["y"] - 16
        page.evaluate("window.scrollTo(0, 0)")
    missing = page.locator("img:visible").evaluate_all(
        "(images) => images.filter(img => !img.complete || !img.naturalWidth).map(img => img.src)"
    )
    assert not missing, missing
    return nav


def verify_interactions(page, nav, mobile):
    page.keyboard.press("Tab")
    expect(page.get_by_role("link", name="跳至主要內容")).to_be_focused()
    page.keyboard.press("Enter")
    expect(page.get_by_role("main")).to_be_focused()
    next_pool = page.get_by_role("button", name="下一個卡池")
    next_pool.focus()
    page.keyboard.press("Enter")
    expect(next_pool).to_be_focused()
    expect(page.get_by_role("heading", name="月光密語卡池", level=1)).to_be_visible()
    assert "summon-mobile.png" not in page.locator(".hero").evaluate("(el) => getComputedStyle(el).backgroundImage")
    assert "summon-desktop.png" not in page.locator(".hero").evaluate("(el) => getComputedStyle(el).backgroundImage")
    rates_button = page.get_by_role("button", name="機率詳情")
    rates_button.focus()
    page.keyboard.press("Enter")
    dialog = page.get_by_role("dialog", name="機率詳情")
    expect(dialog).to_be_visible()
    expect(dialog.get_by_role("cell", name="55.00%")).to_be_visible()
    expect(dialog.get_by_role("cell", name="100.00%")).to_be_visible()
    expect(dialog.get_by_role("button", name="關閉")).to_be_focused()
    page.keyboard.press("Escape")
    expect(dialog).to_be_hidden()
    expect(rates_button).to_be_focused()
    page.get_by_role("button", name="晨曦星語卡池").click()
    expect(page.get_by_role("heading", name="晨曦星語卡池", level=1)).to_be_visible()
    expect(page.get_by_role("button", name="晨曦星語卡池")).to_have_attribute("aria-pressed", "true")
    next_pool.click()
    expect(page.get_by_role("heading", name="星夜祈願卡池", level=1)).to_be_visible()
    expect(page.get_by_role("button", name="十連召喚")).to_be_disabled()
    expect(page.get_by_role("button", name="單次召喚")).to_be_disabled()
    for name, image in (("單次召喚", "button-secondary.png"), ("十連召喚", "button-primary.png")):
        button = page.get_by_role("button", name=name)
        assert image in button.evaluate("(el) => getComputedStyle(el).backgroundImage")
    page.get_by_role("button", name="可獲得內容").click()
    expect(page.get_by_role("dialog").get_by_text("星夜魔法書")).to_be_visible()
    page.get_by_role("button", name="關閉").click()

    destinations = (
        [("收藏", "收藏圖鑑"), ("工坊", "創作工坊"), ("我的", "個人中心")]
        if mobile
        else [(name, name) for name in ("卡池列表", "收藏圖鑑", "創作工坊", "抽卡歷史", "數據分析", "系統設定")]
    )
    for label, heading in destinations:
        link = nav.get_by_role("link", name=label, exact=True)
        link.click()
        expect(page.get_by_role("heading", name=heading, level=1)).to_be_focused()
        expect(link).to_have_attribute("aria-current", "page")
        assert page.evaluate("document.documentElement.scrollWidth === innerWidth")

    if not mobile:
        page.get_by_role("link", name="個人中心", exact=True).click()
        expect(page.get_by_role("heading", name="個人中心", level=1)).to_be_visible()
        page.go_back()
        expect(page.get_by_role("heading", name="系統設定", level=1)).to_be_visible()
        nav.get_by_role("link", name="卡池列表").click()
        page.get_by_role("link", name="查看卡池 月光密語卡池").click()
        expect(page.get_by_role("heading", name="月光密語卡池", level=1)).to_be_visible()
        page.go_back()
        expect(page.get_by_role("heading", name="卡池列表", level=1)).to_be_visible()
        page.go_forward()
        expect(page.get_by_role("heading", name="月光密語卡池", level=1)).to_be_visible()
    else:
        page.get_by_role("navigation", name="個人中心導覽").get_by_role("link", name="抽卡歷史").click()
        expect(page.get_by_role("heading", name="抽卡歷史", level=1)).to_be_visible()
        page.go_back()
        expect(page.get_by_role("heading", name="個人中心", level=1)).to_be_visible()
    home = nav.get_by_role("link", name="召喚" if mobile else "召喚首頁", exact=True)
    home.click()
    page.wait_for_url("**/#summon")
    expect(page.locator(".hero h1")).to_be_focused()
    expect(home).to_have_attribute("aria-current", "page")


def run():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--url", default="http://127.0.0.1:3000/")
    parser.add_argument("--chromium", help="Path to a system Chromium executable")
    parser.add_argument("--screenshots", type=Path)
    args = parser.parse_args()
    if args.screenshots:
        args.screenshots.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=args.chromium)
        for width, height in [(1448, 1086), (390, 844), (1280, 800), (360, 800), (320, 700), (767, 800), (768, 800)]:
            mobile = width < 768
            scale = {1448: 2, 390: 3}.get(width, 1)
            page = browser.new_page(
                viewport={"width": width, "height": height},
                device_scale_factor=scale, is_mobile=mobile, has_touch=mobile,
                reduced_motion="reduce",
            )
            errors = []
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.on("console", lambda message: errors.append(message.text) if message.type == "error" else None)
            page.on("response", lambda response: errors.append(f"{response.status} {response.url}") if response.status >= 400 else None)
            page.on("requestfailed", lambda request: errors.append(f"{request.failure} {request.url}"))
            page.goto(args.url, wait_until="networkidle")
            expect(page.get_by_role("heading", name="星夜祈願卡池", level=1)).to_be_visible()
            expected_background = "summon-mobile.png" if mobile else "summon-desktop.png"
            assert expected_background in page.locator(".hero").evaluate("(el) => getComputedStyle(el).backgroundImage")
            assert len(page.locator(".collection-preview .card-art").all()) == 5
            nav = verify_layout(page, width, height, mobile)
            if width in (1448, 390):
                if args.screenshots:
                    name = f"summon-{width}x{height}"
                    page.screenshot(path=args.screenshots / f"{name}.png", scale="device")
                    if mobile:
                        page.evaluate("window.scrollTo(0, document.documentElement.scrollHeight)")
                    page.screenshot(path=args.screenshots / f"{name}-full.png", full_page=True, scale="device")
                    page.evaluate("window.scrollTo(0, 0)")
                verify_interactions(page, nav, mobile)
                page.wait_for_load_state("networkidle")
                verify_layout(page, width, height, mobile)
            assert not errors, errors
            print(f"{width}×{height} 通過")
            page.close()
        browser.close()


if __name__ == "__main__":
    run()
