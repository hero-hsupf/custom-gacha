"""Exercise the static prototype with Playwright and optionally capture both viewports."""
from argparse import ArgumentParser
from hashlib import sha256
from pathlib import Path
import re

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


def verify_mobile_summon_alignment(page, width, height, screenshots):
    themes = (
        ("starry", "星夜祈願卡池"),
        ("moon", "月光密語卡池"),
        ("dawn", "晨曦星語卡池"),
    )
    hero = page.locator(".hero")
    next_pool = page.get_by_role("button", name="下一個卡池")
    for theme, name in themes:
        expect(hero).to_have_attribute("data-theme", theme)
        expect(hero.get_by_role("heading", name=name, exact=True)).to_be_visible()
        assert page.evaluate("document.documentElement.scrollWidth") == width
        frame = hero.bounding_box()
        board = hero.locator(".hero-board").bounding_box()
        for selector in (".pool-modes", ".rate-preview", ".draw-buttons", "#draw-note"):
            box = hero.locator(selector).bounding_box()
            left = box["x"] - frame["x"]
            right = frame["x"] + frame["width"] - box["x"] - box["width"]
            assert min(left, right) > 0 and abs(left - right) < 1, (width, theme, selector, left, right)
            if selector != "#draw-note":
                assert abs(box["width"] - board["width"]) < 1, (width, theme, selector)
        draw_buttons = hero.locator(".draw-buttons button").all()
        for button in draw_buttons:
            expect(button).to_be_disabled()
        left_button, right_button = [button.bounding_box() for button in draw_buttons]
        assert abs(left_button["width"] - right_button["width"]) < 1
        expect(hero.locator("#draw-note")).to_be_visible()
        verify_rate_panel(page)
        if screenshots and theme == "moon":
            page.evaluate("document.activeElement.blur(); window.scrollTo(0, 0)")
            page.screenshot(path=screenshots / f"summon-moon-{width}x{height}.png", scale="device")
        next_pool.click()
    expect(hero).to_have_attribute("data-theme", "starry")
    page.evaluate("document.activeElement.blur(); window.scrollTo(0, 0)")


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


def verify_collection(page, nav, width, height, mobile, screenshots):
    link = nav.get_by_role("link", name="收藏" if mobile else "收藏圖鑑", exact=True)
    link.click()
    expect(page.get_by_role("heading", name="收藏圖鑑", level=1)).to_be_focused()
    expect(link).to_have_attribute("aria-current", "page")
    expect(page.get_by_text("示範資料 · 7 張")).to_be_visible()
    expect(page.get_by_role("heading", name="尚無收藏")).to_be_visible()
    progress = page.get_by_role("progressbar", name="示範收藏進度")
    expect(progress).to_have_attribute("value", "5")
    expect(progress).to_have_attribute("max", "7")
    expect(page.get_by_text("5 / 7 · 71.4%")).to_be_visible()

    grid = page.get_by_role("list", name="示範卡片")
    cards = grid.get_by_role("listitem")
    expect(cards).to_have_count(7)
    for rarity in ("N", "R", "SR", "SSR", "UR"):
        expect(grid.get_by_role("img", name=rarity, exact=True)).to_be_visible()
    page.wait_for_function("""() => [...document.querySelectorAll('.collection-grid img')]
        .every(img => img.complete && img.naturalWidth > 0)""")
    assert grid.locator("img").evaluate_all("""images => images.every(img => {
        const bounds = img.getBoundingClientRect();
        const card = img.closest('li').getBoundingClientRect();
        return getComputedStyle(img).objectFit === 'contain' && bounds.width >= 40 &&
            bounds.left >= card.left && bounds.right <= card.right &&
            bounds.top >= card.top - 6 && bounds.bottom <= card.bottom;
    })""")
    assert grid.locator(".collection-card-art").evaluate_all("""images => images.every(img =>
        Math.abs(img.getBoundingClientRect().width / img.getBoundingClientRect().height - 2 / 3) < 0.01)""")
    assert grid.locator(".collection-card-rarity").evaluate_all("""(badges, mobile) => badges.every(badge => {
        const box = badge.getBoundingClientRect();
        const card = badge.closest('button');
        const art = card.querySelector('.collection-card-art').getBoundingClientRect();
        const name = card.querySelector('.collection-card-name').getBoundingClientRect();
        return mobile
            ? box.top >= art.bottom - 6 && box.bottom <= name.top
            : Math.abs(box.left + box.width / 2 - (art.left + art.width / 2)) < 1 &&
                box.top < art.top && box.bottom < art.bottom;
    })""", mobile)
    assert grid.locator(".collection-card-name").evaluate_all("""names => names.every(name =>
        name.scrollWidth <= name.clientWidth && name.scrollHeight <= name.clientHeight)""")
    assert page.evaluate("document.documentElement.scrollWidth") == width

    if screenshots and width in (1448, 390):
        name = f"collection-{width}x{height}"
        page.screenshot(path=screenshots / f"{name}.png", scale="device")
    if mobile:
        page.evaluate("window.scrollTo(0, document.documentElement.scrollHeight)")
        last_card = cards.last.bounding_box()
        nav_top = nav.bounding_box()["y"]
        assert last_card["y"] + last_card["height"] <= nav_top - 12
        empty = page.locator(".collection-ownership").bounding_box()
        assert empty["y"] + empty["height"] <= nav_top - 16
    if screenshots and width in (1448, 390):
        page.screenshot(path=screenshots / f"{name}-full.png", full_page=True, scale="device")

    if width in (1448, 390):
        verify_collection_controls(page, grid, mobile, screenshots, width, height)
    page.get_by_role("link", name="返回召喚首頁").click()
    page.wait_for_url("**/#summon")
    expect(page.locator(".hero h1")).to_be_focused()


def verify_collection_controls(page, grid, mobile, screenshots, width, height):
    cards = grid.get_by_role("listitem")
    search = page.get_by_role("searchbox", name="搜尋卡名")
    search.fill("  魔法書  ")
    expect(cards).to_have_count(1)
    expect(cards.first).to_contain_text("星夜魔法書")
    expect(search).to_be_focused()
    search.fill("不存在的卡名")
    expect(cards).to_have_count(0)
    expect(page.get_by_text("找不到符合條件的示範卡片。")).to_be_visible()
    expect(page.get_by_role("heading", name="尚無收藏")).to_be_visible()
    search.fill("")

    rarity = page.locator('select[name="rarity"]')
    status = page.locator('select[name="status"]')
    order = page.locator('select[name="order"]')
    rarity.select_option("SR")
    expect(cards).to_have_count(2)
    status.select_option("unowned")
    expect(cards).to_have_count(1)
    expect(cards.first).to_have_attribute("data-rarity", "SR")
    expect(cards.first).to_have_attribute("data-owned", "false")
    expect(cards.first).to_contain_text("???")
    expect(cards.first.locator(".collection-card-art img")).to_have_attribute("src", re.compile(r"/cards/card-back\.png$"))
    expect(cards.first.locator(".collection-card-lock")).to_be_visible()
    expect(cards.first.locator(".rarity-badge")).to_have_count(0)
    rarity.select_option("")
    expect(cards).to_have_count(2)
    status.select_option("owned")
    expect(cards).to_have_count(5)
    order.select_option("asc")
    assert cards.evaluate_all("cards => cards.map(card => card.dataset.rarity)") == ["N", "R", "SR", "SSR", "UR"]
    order.select_option("desc")
    assert cards.evaluate_all("cards => cards.map(card => card.dataset.rarity)") == ["UR", "SSR", "SR", "R", "N"]
    expect(page.get_by_text("5 / 7 · 71.4%")).to_be_visible()
    status.select_option("")

    book = grid.get_by_role("button", name=re.compile("星夜魔法書"))
    book.click()
    details = page.get_by_role("dialog", name="卡片詳情") if mobile else page.get_by_role("region", name="卡片詳情")
    expect(details.get_by_role("heading", name="星夜魔法書")).to_be_visible()
    expect(details).to_contain_text("SSR")
    expect(details).to_contain_text("已收藏 · 示範資料")
    if screenshots:
        details.locator("img").evaluate("(img) => img.decode()")
        page.screenshot(path=screenshots / f"collection-{width}x{height}-detail.png", scale="device")
    if mobile:
        expect(details.get_by_role("button", name="關閉詳情")).to_be_focused()
        page.keyboard.press("Escape")
        expect(details).to_be_hidden()
        expect(book).to_be_focused()

    mystery = grid.get_by_role("button", name="???，未收藏的示範卡").first
    mystery.click()
    expect(details.get_by_role("heading", name="???", exact=True)).to_be_visible()
    expect(details).to_contain_text("未收藏 · 示範資料")
    expect(details.locator(".collection-detail-art img")).to_have_attribute("src", re.compile(r"/cards/card-back\.png$"))
    expect(details.locator(".collection-card-lock")).to_be_visible()
    if mobile:
        details.get_by_role("button", name="關閉詳情").click()
        expect(details).to_be_hidden()
        expect(mystery).to_be_focused()


def verify_workshop_card(preview, rarity, name="星夜城堡"):
    art = preview.locator(".workshop-card-art")
    illustration = art.locator(".workshop-card-illustration")
    image = preview.get_by_role("img", name="預覽卡面")
    image.evaluate("img => img.decode()")
    assert image.evaluate("img => getComputedStyle(img).objectFit") == "cover"
    assert illustration.evaluate("el => getComputedStyle(el).overflow") == "hidden"
    assert art.evaluate("el => getComputedStyle(el).backgroundImage") == "none"
    assert art.evaluate("el => getComputedStyle(el).backgroundColor") == "rgba(0, 0, 0, 0)"
    assert art.evaluate("el => getComputedStyle(el).borderTopWidth") == "0px"
    assert "panel-frame-gold.png" in art.evaluate("el => getComputedStyle(el, '::after').borderImageSource")
    art_box = art.bounding_box()
    assert abs(art_box["height"] - art_box["width"] * 1.5) < 1
    for layer in (illustration, preview.get_by_role("heading", name=name), preview.get_by_role("img", name=rarity, exact=True)):
        expect(layer).to_be_visible()
        box = layer.bounding_box()
        assert art_box["x"] < box["x"] and box["x"] + box["width"] < art_box["x"] + art_box["width"]
        assert art_box["y"] < box["y"] and box["y"] + box["height"] < art_box["y"] + art_box["height"]
    return art.evaluate("""el => {
        const { x, y, width, height } = el.getBoundingClientRect();
        return [x + window.scrollX, y + window.scrollY, width, height];
    }""")


def image_sha256(image):
    return image.evaluate("""async img => {
        const bytes = await (await fetch(img.src)).arrayBuffer();
        const digest = await crypto.subtle.digest('SHA-256', bytes);
        return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
    }""")


def verify_workshop_storage(page, nav, width, height, mobile, screenshots):
    library = page.get_by_role("region", name="已儲存卡片")
    entry = library.get_by_role("listitem")
    editor = page.get_by_role("region", name="卡片編輯器")
    preview = page.get_by_role("region", name="即時卡片預覽")
    name = editor.get_by_role("textbox", name="卡片名稱")
    save = editor.get_by_role("button", name="儲存卡片")
    save_status = page.locator("#workshop-save-status")
    image = preview.get_by_role("img", name="預覽卡面")
    sample = editor.get_by_label("示範圖片")
    file = editor.get_by_label("選擇本機圖片")
    image_status = page.locator("#workshop-image-status")
    fixture = Path(__file__).resolve().parents[1] / "assets/backgrounds/summon-mobile.png"
    original, edited = "星夜旅人", "星夜旅人・月光版"
    digest = sha256(fixture.read_bytes()).hexdigest()

    def check_local_image():
        expect(image).to_have_attribute("src", re.compile(r"^blob:"))
        image.evaluate("img => img.decode()")
        assert image_sha256(image) == digest

    library.get_by_role("button", name="新增卡片").click()
    expect(name).to_be_focused()
    expect(name).to_have_value("")
    save.click()
    expect(entry).to_have_count(0)
    name.fill(original)
    editor.get_by_role("radio", name="SSR", exact=True).press("Space")
    file.set_input_files(fixture)
    expect(image_status).to_have_text("本機圖片已載入預覽。")
    check_local_image()
    save.click()
    expect(save_status).to_contain_text("已儲存卡片")
    expect(entry).to_have_count(1)
    saved_id = entry.get_by_role("button").get_attribute("data-card-id")
    assert saved_id

    page.reload()
    expect(entry).to_have_count(1)
    entry.get_by_role("button", name=re.compile(original)).click()
    expect(name).to_have_value(original)
    expect(editor.get_by_role("radio", name="SSR", exact=True)).to_be_checked()
    expect(image_status).to_have_text("已載入儲存的本機圖片。")
    check_local_image()
    verify_workshop_card(preview, "SSR", original)

    name.fill(edited)
    editor.get_by_role("radio", name="UR", exact=True).press("Space")
    verify_workshop_card(preview, "UR", edited)
    page.evaluate("""() => {
        window.originalPut = IDBObjectStore.prototype.put;
        IDBObjectStore.prototype.put = () => { throw new DOMException('Test quota failure', 'QuotaExceededError'); };
    }""")
    save.click()
    expect(save_status).to_contain_text("儲存空間不足")
    expect(name).to_have_value(edited)
    expect(entry.get_by_role("button")).to_contain_text(original)
    expect(entry.get_by_role("button")).not_to_contain_text(edited)
    page.evaluate("() => { IDBObjectStore.prototype.put = window.originalPut; delete window.originalPut; }")

    editor.locator("form").evaluate("form => { form.requestSubmit(); form.requestSubmit(); }")
    expect(save_status).to_have_text("已更新這張卡片。")
    expect(entry).to_have_count(1)
    expect(entry.get_by_role("button")).to_have_attribute("data-card-id", saved_id)
    page.reload()
    expect(entry).to_have_count(1)
    entry.get_by_role("button", name=re.compile(edited)).click()
    expect(name).to_have_value(edited)
    expect(editor.get_by_role("radio", name="UR", exact=True)).to_be_checked()
    expect(entry.get_by_role("button")).to_have_attribute("data-card-id", saved_id)
    check_local_image()
    verify_workshop_card(preview, "UR", edited)
    assert page.evaluate("document.documentElement.scrollWidth") == width
    if mobile:
        page.evaluate("window.scrollTo(0, document.documentElement.scrollHeight)")
        box = preview.bounding_box()
        assert box["y"] + box["height"] <= nav.bounding_box()["y"] - 16
    if screenshots:
        page.evaluate("document.activeElement.blur()")
        if not mobile:
            page.evaluate("window.scrollTo(0, 0)")
        page.screenshot(path=screenshots / f"workshop-{width}x{height}-saved.png", full_page=mobile, scale="device")

    sample_art = "cards/card-ssr-spellbook.png"
    sample.select_option(sample_art)
    save.click()
    expect(save_status).to_have_text("已更新這張卡片。")
    page.reload()
    expect(entry).to_have_count(1)
    entry.get_by_role("button", name=re.compile(edited)).click()
    expect(entry.get_by_role("button")).to_have_attribute("data-card-id", saved_id)
    expect(sample).to_have_value(sample_art)
    expect(image).to_have_attribute("src", re.compile(re.escape(sample_art) + "$"))
    verify_workshop_card(preview, "UR", edited)


def verify_workshop(page, nav, width, height, mobile, screenshots):
    workshop = nav.get_by_role("link", name="工坊" if mobile else "創作工坊", exact=True)
    workshop.click()
    expect(page.get_by_role("heading", name="創作工坊", level=1)).to_be_focused()
    expect(workshop).to_have_attribute("aria-current", "page")
    banner = page.get_by_role("region", name="創作工坊", exact=True)
    background = "summon-mobile.png" if width < 480 else "summon-desktop.png"
    assert background in banner.evaluate("el => getComputedStyle(el).backgroundImage")
    assert "cover" in banner.evaluate("el => getComputedStyle(el).backgroundSize")
    expect(banner.locator("img")).to_have_count(1)
    expect(banner.locator("img")).to_have_attribute("src", re.compile(r"/otter-summoner\.png$"))
    expect(page.get_by_text("尚未儲存", exact=True)).to_be_visible()
    expect(page.get_by_text("目前沒有已儲存的卡片。")).to_be_visible()
    save = page.get_by_role("button", name="儲存卡片")
    expect(save).to_be_enabled()
    editor = page.get_by_role("region", name="卡片編輯器")
    preview = page.get_by_role("region", name="即時卡片預覽")
    form_box, preview_box = editor.bounding_box(), preview.bounding_box()
    if mobile:
        assert preview_box["y"] >= form_box["y"] + form_box["height"]
    else:
        assert preview_box["x"] >= form_box["x"] + form_box["width"]
        assert abs(preview_box["y"] - form_box["y"]) < 1
    assert page.evaluate("document.documentElement.scrollWidth") == width

    name = editor.get_by_role("textbox", name="卡片名稱")
    for control in (name, editor.get_by_label("示範圖片"), editor.get_by_label("選擇本機圖片"), save):
        assert control.bounding_box()["height"] >= 44
    assert all(option.bounding_box()["width"] >= 44 for option in editor.locator(".workshop-rarity-options label").all())
    if width in (1448, 390):
        name.fill("<測試卡>")
        expect(preview.get_by_role("heading", name="<測試卡>", exact=True)).to_be_visible()
        name.fill(" ")
        expect(preview.get_by_role("heading", name="未命名卡片")).to_be_visible()
        name.fill("星夜城堡")
        ssr = editor.get_by_role("radio", name="SSR")
        ssr.focus()
        page.keyboard.press("Space")
        expect(ssr).to_be_checked()
        expect(preview.get_by_role("img", name="SSR", exact=True)).to_be_visible()

        image = preview.get_by_role("img", name="預覽卡面")
        image_status = page.locator("#workshop-image-status")
        sample = editor.get_by_label("示範圖片")
        frame = verify_workshop_card(preview, "SSR")
        for choice in sample.locator("option:enabled").all():
            path = choice.get_attribute("value")
            sample.select_option(path)
            expect(image).to_have_attribute("src", re.compile(re.escape(path) + "$"))
            expect(image).to_have_attribute("data-source", "sample")
            assert image.evaluate("img => getComputedStyle(img).transform") != "none"
            assert verify_workshop_card(preview, "SSR") == frame

        file = editor.get_by_label("選擇本機圖片")
        backgrounds = Path(__file__).resolve().parents[1] / "assets/backgrounds"
        orientations = ("desktop", "mobile") if mobile else ("mobile", "desktop")
        first_image, final_image = (backgrounds / f"summon-{size}.png" for size in orientations)
        file.set_input_files(first_image)
        expect(image).to_have_attribute("src", re.compile(r"^blob:"))
        expect(image).to_have_attribute("data-source", "local")
        assert verify_workshop_card(preview, "SSR") == frame
        assert image.evaluate("img => img.naturalWidth > img.naturalHeight") == mobile
        assert image.evaluate("img => getComputedStyle(img).transform") == "none"
        expect(image_status).to_have_text("本機圖片已載入預覽。")

        first_url = image.get_attribute("src")
        file.set_input_files(final_image)
        expect(image).not_to_have_attribute("src", first_url)
        assert verify_workshop_card(preview, "SSR") == frame
        assert image.evaluate("img => img.naturalWidth > img.naturalHeight") != mobile
        valid_url = image.get_attribute("src")
        ur = editor.get_by_role("radio", name="UR", exact=True)
        ur.focus()
        page.keyboard.press("Space")
        expect(ur).to_be_checked()
        expect(image).to_have_attribute("src", valid_url)
        assert verify_workshop_card(preview, "UR") == frame

        file.set_input_files({"name": "invalid.png", "mimeType": "image/png", "buffer": b"invalid"})
        expect(image_status).to_have_text("這個檔案無法顯示，請選擇可讀取的圖片。")
        expect(image).to_have_attribute("src", valid_url)
        verify_workshop_card(preview, "UR")
        sample.select_option("cards/card-sr-castle.png")
        expect(image).to_have_attribute("src", re.compile(r"/cards/card-sr-castle\.png$"))
        expect(image_status).to_be_empty()
        assert verify_workshop_card(preview, "UR") == frame
        if screenshots and not mobile:
            page.evaluate("window.scrollTo(0, 0)")
            page.screenshot(path=screenshots / f"workshop-{width}x{height}-sample.png", scale="device")

        file.set_input_files(backgrounds / "summon-mobile.png")
        expect(image).to_have_attribute("src", re.compile(r"^blob:"))
        assert verify_workshop_card(preview, "UR") == frame
        expect(image_status).to_have_text("本機圖片已載入預覽。")

    if screenshots and width in (1448, 390):
        page.evaluate("window.scrollTo(0, 0)")
        page.screenshot(path=screenshots / f"workshop-{width}x{height}.png", scale="device")
    if mobile:
        page.evaluate("window.scrollTo(0, document.documentElement.scrollHeight)")
        box = preview.bounding_box()
        assert box["y"] + box["height"] <= nav.bounding_box()["y"] - 16
    if screenshots and width in (1448, 390):
        page.screenshot(path=screenshots / f"workshop-{width}x{height}-full.png", full_page=True, scale="device")

    if width in (1448, 390):
        nav.get_by_role("link", name="召喚" if mobile else "召喚首頁", exact=True).click()
        expect(page.locator(".hero h1")).to_be_focused()
        workshop.click()
        expect(name).to_have_value("")
        expect(editor.get_by_role("radio", name="SR", exact=True)).to_be_checked()
        verify_workshop_storage(page, nav, width, height, mobile, screenshots)


def verify_pool_management(page, nav, width, height, mobile, screenshots):
    shared_name = "月光魔法師"
    other_name = "星夜旅人・月光版"
    fixture = Path(__file__).resolve().parents[1] / "assets/backgrounds/summon-mobile.png"
    full_flow = width in (1448, 390)
    if full_flow:
        page.get_by_role("button", name="新增卡片").click()
        page.get_by_role("textbox", name="卡片名稱").fill(shared_name)
        page.get_by_label("選擇本機圖片").set_input_files(fixture)
        expect(page.locator("#workshop-image-status")).to_have_text("本機圖片已載入預覽。")
        page.get_by_role("button", name="儲存卡片").click()
        expect(page.locator("#workshop-save-status")).to_contain_text("已儲存卡片")

    link = page.get_by_role("link", name="管理卡池") if mobile else nav.get_by_role("link", name="卡池列表", exact=True)
    link.click()
    expect(page.get_by_role("heading", name="卡池列表", level=1)).to_be_focused()
    nav_item = nav.get_by_role("link", name="工坊" if mobile else "卡池列表", exact=True)
    expect(nav_item).to_have_attribute("aria-current", "page")
    library = page.get_by_role("region", name="我的卡池")
    editor = page.get_by_role("region", name="卡池編輯器")
    examples = page.get_by_role("region", name="示範卡池")
    expect(examples.get_by_role("link", name=re.compile("查看卡池"))).to_have_count(3)
    expect(library.get_by_text("目前沒有卡池。可先新增一個卡池。")).to_be_visible()
    assert page.evaluate("document.documentElement.scrollWidth") == width
    library_box, editor_box = library.bounding_box(), editor.bounding_box()
    if width >= 980:
        assert editor_box["x"] >= library_box["x"] + library_box["width"]
    else:
        assert editor_box["y"] >= library_box["y"] + library_box["height"]
    if not full_flow:
        expect(editor.get_by_text("目前沒有已儲存的卡片。")).to_be_visible()
        return

    new_pool = library.get_by_role("button", name="新增卡池")
    pool_name = editor.get_by_role("textbox", name="卡池名稱")
    introduction = editor.get_by_role("textbox", name="卡池介紹")
    shared = editor.get_by_role("checkbox", name=re.compile(shared_name))
    other = editor.get_by_role("checkbox", name=re.compile(other_name))
    save = editor.get_by_role("button", name="儲存卡池")
    feedback = editor.locator("#pool-save-status")
    pool_entries = library.get_by_role("listitem")
    first_name, second_name = "星夜圖書館", "月光觀測站"
    first_intro, second_intro = "收藏夜色與雲海。", "在月亮升起時觀察星光。"
    first_changed = "星夜圖書館・新編"
    changed_intro = "保留星夜旅人，整理下一份星圖。"

    new_pool.click()
    expect(pool_name).to_be_focused()
    save.click()
    expect(pool_entries).to_have_count(0)
    pool_name.fill(first_name)
    introduction.fill(first_intro)
    shared.press("Space")
    other.check()
    expect(editor.get_by_text("已選 2 張")).to_be_visible()
    save.click()
    expect(feedback).to_contain_text("已儲存卡池")
    expect(pool_entries).to_have_count(1)
    first_id = pool_entries.get_by_role("button").get_attribute("data-pool-id")
    assert first_id

    new_pool.click()
    expect(pool_name).to_have_value("")
    expect(shared).not_to_be_checked()
    expect(other).not_to_be_checked()
    pool_name.fill(second_name)
    introduction.fill(second_intro)
    shared.check()
    save.click()
    expect(feedback).to_contain_text("已儲存卡池")
    expect(pool_entries).to_have_count(2)
    second = library.get_by_role("button", name=re.compile(second_name))
    assert second.get_attribute("data-pool-id") != first_id

    page.reload()
    expect(pool_entries).to_have_count(2)
    first = library.get_by_role("button", name=re.compile(first_name))
    first.click()
    expect(pool_name).to_have_value(first_name)
    expect(introduction).to_have_value(first_intro)
    expect(shared).to_be_checked()
    expect(other).to_be_checked()
    second.click()
    expect(pool_name).to_have_value(second_name)
    expect(introduction).to_have_value(second_intro)
    expect(shared).to_be_checked()
    expect(other).not_to_be_checked()
    shared_id = shared.get_attribute("value")
    shared_thumbnail = editor.locator(".pool-card-choice").filter(has_text=shared_name).locator("img")
    expect(shared_thumbnail).to_have_attribute("src", re.compile("^blob:"))
    digest = sha256(fixture.read_bytes()).hexdigest()
    assert image_sha256(shared_thumbnail) == digest

    first.click()
    pool_name.fill(first_changed)
    introduction.fill(changed_intro)
    shared.uncheck()
    save.click()
    expect(feedback).to_have_text("已更新這個卡池。")
    expect(pool_entries).to_have_count(2)
    expect(first).to_have_attribute("data-pool-id", first_id)
    page.reload()
    first.click()
    expect(pool_name).to_have_value(first_changed)
    expect(introduction).to_have_value(changed_intro)
    expect(shared).not_to_be_checked()
    expect(other).to_be_checked()
    second.click()
    expect(pool_name).to_have_value(second_name)
    expect(introduction).to_have_value(second_intro)
    expect(shared).to_be_checked()
    expect(other).not_to_be_checked()
    expect(editor.get_by_text("已選 1 張")).to_be_visible()
    expect(shared).to_have_attribute("value", shared_id)
    assert shared_thumbnail.evaluate("async img => { await img.decode(); return img.naturalWidth; }") > 0
    assert image_sha256(shared_thumbnail) == digest
    assert page.evaluate("document.documentElement.scrollWidth") == width
    if mobile:
        page.evaluate("window.scrollTo(0, document.documentElement.scrollHeight)")
        assert examples.bounding_box()["y"] + examples.bounding_box()["height"] <= nav.bounding_box()["y"] - 16
    if screenshots:
        page.evaluate("document.activeElement.blur()")
        if not mobile:
            page.evaluate("window.scrollTo(0, 0)")
        page.screenshot(path=screenshots / f"pool-management-{width}x{height}.png", full_page=mobile, scale="device")

    editor.get_by_role("link", name="前往創作工坊").click()
    cards = page.get_by_role("region", name="已儲存卡片").get_by_role("listitem")
    expect(cards).to_have_count(2)
    shared_card = cards.get_by_role("button", name=re.compile(shared_name))
    expect(shared_card).to_have_attribute("data-card-id", shared_id)
    shared_card.click()
    expect(page.get_by_role("textbox", name="卡片名稱")).to_have_value(shared_name)
    original_art = page.get_by_role("img", name="預覽卡面")
    expect(original_art).to_have_attribute("src", re.compile("^blob:"))
    assert original_art.evaluate("async img => { await img.decode(); return img.naturalWidth; }") > 0
    assert image_sha256(original_art) == digest


def verify_v1_upgrade(browser, url):
    page = browser.new_page()
    page.goto(url + "#profile", wait_until="networkidle")
    version = page.evaluate("""async () => {
        const blob = await (await fetch('./assets/backgrounds/summon-mobile.png')).blob();
        return new Promise((resolve, reject) => {
            const request = indexedDB.open('custom-gacha', 1);
            request.onupgradeneeded = () => {
                request.result.createObjectStore('workshop-cards', { keyPath: 'id', autoIncrement: true });
            };
            request.onerror = () => reject(request.error);
            request.onsuccess = () => {
                const db = request.result;
                const tx = db.transaction('workshop-cards', 'readwrite');
                tx.objectStore('workshop-cards').add({
                    name: '舊版工坊卡', rarity: 'SR', image: { kind: 'local', blob },
                });
                tx.oncomplete = () => { db.close(); resolve(db.version); };
                tx.onabort = () => { db.close(); reject(tx.error); };
            };
        });
    }""")
    assert version == 1
    page.get_by_role("link", name="卡池列表", exact=True).click()
    card = page.get_by_role("checkbox", name=re.compile("舊版工坊卡"))
    expect(card).to_be_enabled()
    expect(card).to_have_attribute("value", "1")
    page.get_by_role("textbox", name="卡池名稱").fill("資料庫升級驗證")
    card.check()
    page.get_by_role("button", name="儲存卡池").click()
    expect(page.locator("#pool-save-status")).to_contain_text("已儲存卡池")
    page.reload()
    page.get_by_role("button", name=re.compile("資料庫升級驗證")).click()
    expect(card).to_be_checked()
    page.get_by_role("link", name="前往創作工坊").click()
    page.get_by_role("button", name=re.compile("舊版工坊卡")).click()
    expect(page.locator("#workshop-image-status")).to_have_text("已載入儲存的本機圖片。")
    image = page.get_by_role("img", name="預覽卡面")
    fixture = Path(__file__).resolve().parents[1] / "assets/backgrounds/summon-mobile.png"
    assert image_sha256(image) == sha256(fixture.read_bytes()).hexdigest()
    page.close()
    print("IndexedDB v1 → v3 保留工坊卡片 ID 與本機圖片")


def verify_pool_probability_settings(browser, url, width, height, mobile, scale, screenshots):
    page = browser.new_page(
        viewport={"width": width, "height": height},
        device_scale_factor=scale, is_mobile=mobile, has_touch=mobile, reduced_motion="reduce",
    )
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(url + "#profile", wait_until="networkidle")
    page.evaluate("""async () => {
        const art = await (await fetch('./assets/backgrounds/summon-mobile.png')).blob();
        await new Promise((resolve, reject) => {
            const request = indexedDB.open('custom-gacha', 2);
            request.onupgradeneeded = () => {
                request.result.createObjectStore('workshop-cards', { keyPath: 'id', autoIncrement: true });
                request.result.createObjectStore('workshop-pools', { keyPath: 'id', autoIncrement: true });
            };
            request.onerror = () => reject(request.error);
            request.onsuccess = () => {
                const db = request.result;
                const tx = db.transaction(['workshop-cards', 'workshop-pools'], 'readwrite');
                const cards = tx.objectStore('workshop-cards');
                cards.add({ id: 7, name: '星河旅人', rarity: 'SR', image: { kind: 'local', blob: art } });
                cards.add({ id: 8, name: '月光城堡', rarity: 'SR', image: { kind: 'sample', path: 'cards/card-sr-castle.png' } });
                cards.add({ id: 9, name: '星夜水獺', rarity: 'UR', image: { kind: 'sample', path: 'cards/card-ur-otter.png' } });
                tx.objectStore('workshop-pools').add({
                    id: 4, name: '星月典藏', description: '保留先前收藏的三張卡。', cardIds: [7, 8, 9],
                });
                tx.oncomplete = () => { db.close(); resolve(); };
                tx.onabort = () => { db.close(); reject(tx.error); };
            };
        });
    }""")
    page.goto(url + "#pools")
    library = page.get_by_role("region", name="我的卡池")
    editor = page.get_by_role("region", name="卡池編輯器")
    saved_pool = library.get_by_role("button", name=re.compile("星月典藏"))
    pool_name = editor.get_by_role("textbox", name="卡池名稱")
    mode = editor.get_by_role("combobox", name="分配模式")
    save = editor.get_by_role("button", name="儲存卡池")
    status = page.locator("#pool-probability-status")
    preview = editor.get_by_role("table", name="每張卡片機率")
    saved_pool.click()
    expect(saved_pool).to_have_attribute("data-pool-id", "4")
    expect(pool_name).to_have_value("星月典藏")
    expect(editor.get_by_role("textbox", name="卡池介紹")).to_have_value("保留先前收藏的三張卡。")
    expect(mode).to_have_value("equal")
    expect(preview.get_by_role("cell", name="33.3333%", exact=True)).to_have_count(3)
    expect(editor.get_by_role("checkbox", checked=True)).to_have_count(3)
    card = editor.get_by_role("checkbox", name=re.compile("星河旅人"))
    expect(card).to_have_attribute("value", "7")
    save.click()
    expect(page.locator("#pool-save-status")).to_have_text("已更新這個卡池。")
    page.reload()
    saved_pool.click()
    expect(mode).to_have_value("equal")
    expect(preview.get_by_role("cell", name="33.3333%", exact=True)).to_have_count(3)

    mode.select_option("rarity")
    sr = editor.get_by_role("spinbutton", name="SR 機率（%）", exact=True)
    ur = editor.get_by_role("spinbutton", name="UR 機率（%）", exact=True)
    r = editor.get_by_role("spinbutton", name="R 機率（%）", exact=True)
    sr.fill("60")
    ur.fill("35")
    expect(editor.get_by_text("合計 95.00%", exact=True)).to_be_visible()
    expect(status).to_contain_text("合計須為 100%")
    expect(save).to_be_disabled()
    expect(preview).to_be_hidden()
    r.fill("5")
    expect(editor.get_by_text("合計 100.00%", exact=True)).to_be_visible()
    expect(status).to_contain_text("沒有卡片：R")
    expect(save).to_be_disabled()
    r.fill("0")
    sr.fill("65.001")
    expect(status).to_contain_text("最多輸入兩位小數")
    expect(save).to_be_disabled()
    sr.fill("65")
    expect(save).to_be_enabled()
    expect(preview.get_by_role("cell", name="32.50%", exact=True)).to_have_count(2)
    expect(preview.get_by_role("row", name=re.compile("星夜水獺")).get_by_role("cell", name="35.00%")).to_be_visible()
    card.uncheck()
    expect(preview.get_by_role("cell", name="65.00%", exact=True)).to_have_count(1)
    card.check()
    save.click()
    expect(page.locator("#pool-save-status")).to_have_text("已更新這個卡池。")
    page.reload()
    saved_pool.click()
    expect(saved_pool).to_have_attribute("data-pool-id", "4")
    expect(mode).to_have_value("rarity")
    expect(sr).to_have_value("65")
    expect(ur).to_have_value("35")
    expect(editor.get_by_role("checkbox", checked=True)).to_have_count(3)
    expect(preview.get_by_role("cell", name="32.50%", exact=True)).to_have_count(2)
    expect(preview.get_by_role("cell", name="35.00%", exact=True)).to_have_count(1)
    local_image = editor.locator(".pool-card-choice").filter(has_text="星河旅人").locator("img")
    expect(local_image).to_have_attribute("src", re.compile("^blob:"))
    fixture = Path(__file__).resolve().parents[1] / "assets/backgrounds/summon-mobile.png"
    assert image_sha256(local_image) == sha256(fixture.read_bytes()).hexdigest()
    assert page.evaluate("document.documentElement.scrollWidth") == width

    if screenshots:
        page.evaluate("document.activeElement.blur()")
        page.evaluate("window.scrollTo(0, document.documentElement.scrollHeight)" if mobile else "window.scrollTo(0, 0)")
        page.screenshot(path=screenshots / f"pool-probability-{width}x{height}.png", full_page=mobile, scale="device")

    mode.select_option("weight")
    weights = [editor.get_by_role("spinbutton", name=f"{name} 權重", exact=True)
               for name in ("星河旅人", "月光城堡", "星夜水獺")]
    for weight in weights:
        expect(weight).to_have_value("1")
        weight.fill("0")
    expect(status).to_contain_text("總權重為 0")
    expect(save).to_be_disabled()
    expect(preview).to_be_hidden()
    weights[0].fill("0.5")
    expect(status).to_contain_text("的整數")
    expect(save).to_be_disabled()
    weights[0].fill("1")
    expect(preview.get_by_role("cell", name="0.00%", exact=True)).to_have_count(2)
    for weight, value in zip(weights, ("1", "2", "7")):
        weight.fill(value)
    for value in ("10.00%", "20.00%", "70.00%"):
        expect(preview.get_by_role("cell", name=value, exact=True)).to_be_visible()
    save.click()
    expect(page.locator("#pool-save-status")).to_have_text("已更新這個卡池。")

    new_pool = library.get_by_role("button", name="新增卡池")
    new_pool.click()
    pool_name.fill("星河測試池")
    card.check()
    mode.select_option("weight")
    expect(weights[0]).to_have_value("1")
    weights[0].fill("9")
    save.click()
    expect(page.locator("#pool-save-status")).to_contain_text("已儲存卡池")
    page.reload()
    library.get_by_role("button", name=re.compile("星河測試池")).click()
    expect(mode).to_have_value("weight")
    expect(weights[0]).to_have_value("9")
    saved_pool.click()
    expect(mode).to_have_value("weight")
    expect(saved_pool).to_have_attribute("data-pool-id", "4")
    for weight, value in zip(weights, ("1", "2", "7")):
        expect(weight).to_have_value(value)
    for value in ("10.00%", "20.00%", "70.00%"):
        expect(preview.get_by_role("cell", name=value, exact=True)).to_be_visible()
    assert page.evaluate("document.documentElement.scrollWidth") == width
    if screenshots:
        page.evaluate("document.activeElement.blur()")
        page.evaluate("window.scrollTo(0, document.documentElement.scrollHeight)" if mobile else "window.scrollTo(0, 0)")
        page.screenshot(path=screenshots / f"pool-weights-{width}x{height}.png", full_page=mobile, scale="device")

    new_pool.click()
    pool_name.fill("空權重卡池")
    mode.select_option("weight")
    expect(status).to_have_text("目前沒有可計算的機率。")
    expect(save).to_be_enabled()
    save.click()
    expect(page.locator("#pool-save-status")).to_contain_text("已儲存卡池")
    page.reload()
    library.get_by_role("button", name=re.compile("空權重卡池")).click()
    expect(mode).to_have_value("weight")
    expect(status).to_have_text("目前沒有可計算的機率。")
    expect(preview).to_be_hidden()

    new_pool.click()
    pool_name.fill("空卡池草稿")
    mode.select_option("rarity")
    sr.fill("15")
    expect(status).to_have_text("目前沒有可計算的機率。")
    expect(preview).to_be_hidden()
    expect(save).to_be_enabled()
    save.click()
    expect(page.locator("#pool-save-status")).to_contain_text("已儲存卡池")
    page.reload()
    library.get_by_role("button", name=re.compile("空卡池草稿")).click()
    expect(mode).to_have_value("rarity")
    expect(sr).to_have_value("15")
    expect(status).to_have_text("目前沒有可計算的機率。")
    card.check()
    expect(status).to_contain_text("合計須為 100%")
    expect(save).to_be_disabled()
    assert not errors, errors
    page.close()
    print(f"{width}×{height} 三種機率、逐池權重、重整與空池保存通過")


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
        verify_v1_upgrade(browser, args.url)
        for width, height in [(1448, 1086), (390, 844), (1280, 800), (360, 800), (320, 700), (767, 800), (768, 800)]:
            mobile = width < 768
            scale = {1448: 2, 390: 3, 360: 3}.get(width, 1)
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
            if width in (360, 390):
                verify_mobile_summon_alignment(page, width, height, args.screenshots)
            verify_collection(page, nav, width, height, mobile, args.screenshots)
            verify_workshop(page, nav, width, height, mobile, args.screenshots)
            verify_pool_management(page, nav, width, height, mobile, args.screenshots)
            assert not errors, errors
            print(f"{width}×{height} 通過")
            page.close()
            if width in (1448, 390):
                verify_pool_probability_settings(browser, args.url, width, height, mobile, scale, args.screenshots)
        browser.close()


if __name__ == "__main__":
    run()
