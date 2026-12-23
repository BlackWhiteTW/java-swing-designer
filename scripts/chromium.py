"""Run with Playwright and a local Chromium executable. All Webview resources are intercepted."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,sys,re
m=Path(sys.argv[1]).resolve()/'media'
html=re.sub(r'\{\{file:([a-z.]+)\}\}',r'\1',(m/'index.html').read_text()).replace('{{source}}',"'self'").replace('{{nonce}}','nonce123')
errors=[]
def resource(route):
    name=route.request.url.split('/')[-1]
    if not (route.request.url.startswith('https://webview.invalid/') and re.fullmatch('[a-z.]+',name)):
        errors.append(route.request.url)
        route.abort()
    elif name=='index.html':route.fulfill(content_type='text/html; charset=utf-8',body=html)
    else:route.fulfill(path=m/name)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ['CHROMIUM'])
    p=browser.new_page(viewport={'width':1360,'height':800})
    p.set_default_timeout(3500)
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.route('**/*',resource)
    p.add_init_script("""window.acquireVsCodeApi=()=>({postMessage:m=>{
    if(m.kind==='ready') window.postMessage({kind:'load',design:SwingModel.blank()},'*');
    if(m.kind==='edit')window.last=m.design;
    if(m.kind==='copyJava')window.java=m.text;
    }})""")
    p.goto('https://webview.invalid/index.html')
    def add(t):p.click('#palette [title="'+t+'"]')
    def prop(name,v):p.select_option('#prop-'+name,v)
    add('JPanel');prop('layout','BorderLayout')
    add('JPanel');prop('layout','BoxLayout.Y');prop('parent','panel1')
    add('JLabel');prop('parent','panel2')
    assert p.locator('.border .box .JLabel').count()==1
    add('JTextField')
    p.locator('.JTextField').dblclick()
    p.wait_for_selector('#logic-event')
    assert p.input_value('#logic-event')=='keyReleased'
    p.fill('.toolbox input','如果')
    p.drag_and_drop('[data-kind=branch]','.logic-insert')
    assert p.locator('[data-action=apply]').is_disabled()
    p.fill('.toolbox input','設定文字')
    p.drag_and_drop('[data-kind=output]','[data-path="1"] > .logic-insert')
    p.fill('[data-type=boolean] > [data-arg]','true')
    p.select_option('[data-type=String] select','text')
    p.select_option('[data-type=String] [data-arg]','textField1')
    p.click('.logic-preview summary')
    p.fill('.logic-preview details label:last-of-type input','雲端')
    p.click('[data-action=step]')
    p.click('[data-action=step]')
    assert '雲端' in p.inner_text('#watch') and 'label1' in p.inner_text('#watch')
    p.keyboard.press('Control+z')
    p.keyboard.press('Control+y')
    p.click('[data-action=apply]')
    p.click('#copy-all')
    source=p.evaluate('window.java')
    assert 'label1.setText(textField1.getText());' in source and 'new javax.swing.BoxLayout' in source and 'BorderLayout.CENTER' in source
    p.set_viewport_size({'width':740,'height':680})
    p.click('button[data-mode=design]')
    p.click('#compose')
    assert p.locator('.logic-step').count()==2
    p.keyboard.press('Escape')
    assert not p.locator('#composer').count()
    p.click('#compose')
    p.set_viewport_size({'width':1400,'height':1150})
    p.select_option('#logic-event','action')
    p.click('[data-kind=read]')
    p.click('[data-kind=let]')
    p.select_option('[data-op=let] .slot select','trim')
    p.select_option('[data-op=let] .slot .slot select','varString')
    p.click('[data-op=let] summary')
    p.fill('[placeholder="方法名稱"]','cleanText')
    p.click('[data-action=extract]')
    assert '_fn_cleanText' in p.inner_text('#logic-code')
    p.click('[data-kind=output]')
    src=p.locator('[data-op=let] > .slot > .grip')
    dst=p.locator('[data-op=output] > .slot > .grip')
    dst.evaluate("e=>e.scrollIntoView({block:'center'})")
    src.hover()
    p.mouse.down()
    target=dst.bounding_box()
    p.mouse.move(target['x']+14,target['y']+10,steps=18)
    p.mouse.up()
    assert p.input_value('[data-op=output] .slot select')=='call:cleanText'
    p.set_viewport_size({'width':740,'height':680})
    p.locator('[data-op=let] > .slot > [data-action=copy-slot]').press('Enter')
    p.select_option('[data-op=output] > .slot > label > select','litString')
    p.locator('[data-op=output] > .slot > [data-action=paste-slot]').press('Enter')
    assert p.input_value('[data-op=output] .slot select')=='call:cleanText'
    p.click('[data-action=apply]')
    p.click('#project')
    p.fill('#settings [data-key=name]','stripEdges')
    p.keyboard.press('Tab')
    p.click('#settings .primary')
    assert p.evaluate('window.last.methods[0].name')=='stripEdges'
    p.set_viewport_size({'width':1360,'height':820})
    add('JButton')
    add('JButton')
    p.locator('#tree button').filter(has_text='button1').click(modifiers=['Control'])
    p.get_by_role('button',name='靠左',exact=True).click()
    xs=p.evaluate("window.last.components.filter(c=>c.type==='JButton').map(c=>c.x)")
    assert len(xs)==2 and xs[0]==xs[1]
    print('PASS Chromium · custom method, typed expression drop, rename, multi-select alignment')

    p.click('#compose')
    p.click('.api-hints > summary')
    p.fill('.api-hints input','JButton.setText')
    p.locator('.api-hints details summary').first.click()
    p.locator('[data-action=hint-insert]').first.click()
    assert p.input_value('[data-op=output] [data-field=text]')=='button2'
    p.click('[data-action=cancel]')
    assert not errors,errors
    print('PASS Chromium · contextual API lookup and insertion')
    print('PASS Chromium · nested panels, double-click, toolbox drag, typed slots, step trace, keyboard, preview, narrow layout')
    browser.close()
