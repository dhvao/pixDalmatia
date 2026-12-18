"""Exercise drafts, avatar rendering and local identity through the playable UI."""
from playwright.sync_api import sync_playwright
from browser_input import ENTRY, PROBE, reached

KEY="pixDalmatia.character.v1"

def exercise(page):
    errors=[]
    page.on("pageerror",lambda error:errors.append(str(error)))
    page.goto(ENTRY)
    page.evaluate(PROBE)
    page.wait_for_function("()=>!!window.hero")
    editor=page.locator("#wardrobe")
    button=page.get_by_role("button",name="Edit character")
    def open_editor():
        button.click()
        assert editor.is_visible()
    def tab(name):
        editor.get_by_role("tab",name=name,exact=True).click()
    def choose(label):
        editor.locator(f'.choice-grid label[title="{label}"]').first.click()
    def pixels(selector):
        return page.locator(selector).evaluate("c=>c.toDataURL()")

    button.focus()
    page.keyboard.press("Space")
    assert editor.is_visible()
    preview=pixels("#wardrobe-preview")
    tab("Colours")
    choose("Coral")
    assert pixels("#wardrobe-preview")!=preview
    editor.get_by_role("button",name="Turn preview right").click()
    editor.get_by_label("Name",exact=True).fill("Draft")
    page.keyboard.press("Escape")
    assert not editor.is_visible()
    assert page.locator("#hero-name").inner_text()=="Wayfarer"
    open_editor()
    assert editor.locator("input[name=figure][value=wandererM]").is_checked()
    assert editor.get_by_label("Name",exact=True).input_value()=="Wayfarer"
    name=editor.get_by_label("Name",exact=True)
    name.fill("   ")
    editor.get_by_role("button",name="Save character").click()
    assert editor.is_visible() and not name.evaluate("i=>i.validity.valid")
    name.fill("")
    name.press_sequentially("Eve Q West")
    assert name.input_value()=="Eve Q West" and page.locator("#timer-beam").inner_text()=="Energy"
    name.fill("  Šimun od Splita  ")
    tab("Colours")
    choose("Honey")
    choose("Madder")
    changed=pixels("#wardrobe-preview")
    editor.get_by_role("button",name="Turn preview left").click()
    assert pixels("#wardrobe-preview")!=changed
    assert editor.evaluate("e=>e.scrollWidth===e.clientWidth")
    thumb=pixels("#hud-portrait")
    editor.get_by_role("button",name="Save character").click()
    assert not editor.is_visible() and pixels("#hud-portrait")!=thumb
    for element in ["#hero-name","#player-label"]:
        assert page.locator(element).text_content()=="Šimun od Splita"
    saved=page.evaluate("key=>JSON.parse(localStorage.getItem(key))",KEY)
    expected=page.evaluate("()=>({...World.looksDefaults,name:'Šimun od Splita',cloak:'madder',light:'honey'})")
    assert saved==expected,saved
    # A ready-made look is put on whole and keeps the name; the close button drops it.
    open_editor()
    tab("Looks")
    editor.get_by_role("button",name="Veil Wanderer").first.click()
    assert editor.locator('input[name=figure][value=wandererF]').is_checked()
    assert editor.get_by_label("Name",exact=True).input_value()==saved["name"]
    editor.get_by_role("button",name="Close character editor").click()
    assert page.evaluate("key=>JSON.parse(localStorage.getItem(key))",KEY)==saved
    page.reload()
    assert page.locator("#hero-name").inner_text()==saved["name"]
    page.evaluate(PROBE)
    page.wait_for_function("()=>!!window.hero")
    assert page.evaluate("()=>hero.appearance.cloak==='madder'")
    page.evaluate("resetTestRun()")
    reached(page,18.5,24.5)
    assert page.locator("#player-label").text_content()==saved["name"]
    open_editor()
    name.fill("Discard this")
    editor.get_by_role("button",name="Cancel").click()
    assert page.locator("#hero-name").inner_text()==saved["name"]
    assert not errors,errors

if __name__=="__main__":
    with sync_playwright() as p:
        browser=p.firefox.launch()
        for w,h in [(1440,900),(390,844)]:
            page=browser.new_page(viewport={"width":w,"height":h})
            exercise(page)
            print(f"Firefox {w}×{h}: character editor, persistence and Split restart passed",flush=True)
            page.close()
        page=browser.new_page()
        page.goto(ENTRY)
        for broken in ['{"figure":"__proto__","cloak":99,"light":null,"name":" "}',"not json"]:
            page.evaluate("([k,v])=>localStorage.setItem(k,v)",[KEY,broken])
            page.reload()
            assert page.locator("#hero-name").inner_text()=="Wayfarer"
            page.locator("#edit-character").click()
            assert page.locator("input[name=figure][value=wandererM]").is_checked()
            page.keyboard.press("Escape")
        page.add_init_script("""Object.defineProperty(window,'localStorage',{get(){throw Error('unavailable')}})""")
        page.reload()
        page.locator("#edit-character").click()
        page.locator("#wardrobe-name").fill("Nera")
        page.locator("#wardrobe-save").click()
        assert page.locator("#hero-name").inner_text()=="Nera"
        assert page.locator("#storage-note").is_visible()
        print("Damaged and unavailable browser storage passed",flush=True)
        browser.close()
