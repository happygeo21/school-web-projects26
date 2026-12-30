"""Serve repository root on localhost:8123, then run with Python Playwright."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from shutil import which

out = Path(__file__).parent / 'screenshots'
out.mkdir(exist_ok=True)
errors = []
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    for w,h in [(390,844),(1280,800),(1920,1080)]:
        page = browser.new_page(viewport=dict(width=w,height=h))
        page.set_default_timeout(3500)
        page.on('pageerror',lambda e: errors.append(str(e)))
        page.on('console',lambda m: errors.append(m.text) if m.type=='error' else None)
        page.on('response',lambda r: errors.append(r.url) if r.status>=400 else None)

        def check(name):
            assert page.evaluate("""() => ['html','dialog[open]','.grid','.columns'].every(
              s=>[...document.querySelectorAll(s)].every(e=>e.scrollWidth<=e.clientWidth))"""), (w,name)
            if (w,name) in [(390,'ts'),(1280,'wc'),(1920,'detail')]:
                page.screenshot(path=out/f'{name}-{w}.png')

        page.goto('http://127.0.0.1:8123/lesson-roadmap/#ts')
        for key,n in [('ts',9),('hj',18),('wc',36),('dt',12)]:
            page.click(f'a[href="#{key}"]')
            page.wait_for_function("n=>document.querySelectorAll('.card').length===n",arg=n)
            check(key)
        guide=[a.get_attribute('href') for a in page.locator('.guide a').all()]
        assert guide==['../dt-media-guide/#'+x for x in ('atlas','music','cinema')], guide
        page.click('.card[data-id="dt-07"]')
        page.wait_for_selector('dialog[open]')
        assert page.get_attribute('#links a >> nth=0','href')=='../dt-media-guide/#dt-07'
        check('dt-detail')
        page.click('#close')
        page.click('a[href="#ts"]')
        page.wait_for_function("()=>document.querySelectorAll('.slide-card').length===8")
        assert page.inner_text('.slide-shelf h2')=='통합사회 수업 슬라이드'
        slides=[a.get_attribute('href') for a in page.locator('.slide-card').all()]
        assert slides==[f'../lesson-packs/ts-geo-lesson-slides-v2/ts-{i:02d}/slides.html' for i in range(1,9)]
        for href in slides:
            assert page.request.get('http://127.0.0.1:8123/'+href[3:]).status==200, href
        assert page.locator('.case-card > a', has_text='통합사회 수업 슬라이드').count()==6
        page.click('.card[data-id="ts-1-03-01"]')
        page.wait_for_selector('dialog[open]')
        assert page.inner_text('#links a >> nth=0')=='통합사회 수업 슬라이드 ↗'
        assert page.get_attribute('#links a >> nth=0','href')=='../lesson-packs/ts-geo-lesson-slides-v2/ts-02/slides.html'
        page.click('#close')
        page.check('#slides')
        page.wait_for_function("()=>document.querySelectorAll('.card').length===6")
        page.uncheck('#slides')
        page.fill('#search','01차시')
        page.click('.card')
        check('detail')
        page.fill('textarea >> nth=1','내 질문')
        page.check('#checks input >> nth=0')
        page.fill('#url','https://www.notion.so/help')
        page.click('#save')
        page.click('#next')
        page.click('#prev')
        assert page.input_value('textarea >> nth=1')=='내 질문'
        page.click('#close')
        page.check('#linked')
        page.fill('#search','')
        assert page.locator('.card').count()==1
        with page.expect_download() as download:
            page.click('#backup')
        page.evaluate('localStorage.clear()')
        page.reload()
        page.on('dialog',lambda d:d.accept())
        page.set_input_files('#file',dict(name='backup.json',mimeType='application/json',
            buffer=download.value.path().read_bytes()))
        page.wait_for_function("()=>localStorage.getItem('happygeo.roadmap.v1')")
        page.reload()
        page.click('.card >> nth=0')
        assert page.is_checked('#checks input >> nth=0')
        assert page.input_value('textarea >> nth=1')=='내 질문'
        page.click('#close')
        page.click('#dark')
        page.click('a[href="#tools"]')
        page.wait_for_selector('.tools')
        check('tools')
        page.close()
        print(w,'OK')
    browser.close()
assert not errors,errors
