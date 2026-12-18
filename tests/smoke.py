"""Run from repository root with python tests/smoke.py (Playwright + Chromium)."""
import json, threading, tempfile, shutil
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from pathlib import Path
from playwright.sync_api import sync_playwright

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass

server=ThreadingHTTPServer(('127.0.0.1',0),Quiet)
threading.Thread(target=server.serve_forever,daemon=True).start()
base='http://127.0.0.1:%s/'%server.server_port
errors=[]
def open_app(path=''):
    global page, js, loc
    page=ctx.new_page()
    page.set_default_timeout(4000)
    page.on('pageerror',lambda err:(errors.append(str(err)),print(err)))
    def accept(d):
        print('dialog',d.message)
        if d.type=='alert':errors.append(d.message)
        d.accept('Modèle test') if d.type=='prompt' else d.accept()
    page.on('dialog',accept)
    page.goto(base+path)
    js,loc=page.evaluate,page.locator
    js('navigator.serviceWorker.ready.then(()=>true)')
def click(s):loc(s).first.click()
def fill(s,v):loc(s).first.fill(v)
def nav(name):click('[data-go='+name+']')
def session(index):
    js("(i)=>{page='session';activeId=state.events.filter(e=>e.key==='push')[i].id;render()}",index)
def export(name):
    nav('settings')
    with page.expect_download() as event: click('[data-act=export]')
    path=Path(tmp)/name
    event.value.save_as(path)
    data=json.loads(path.read_text())
    assert data['version']==2 and len(data['images'])>0
    return path
def check_photo():
    page.wait_for_function("document.querySelector('img[data-image]')?.naturalWidth>0")
def width():
    assert js('document.documentElement.scrollWidth<=innerWidth'),js('[page,innerWidth,document.documentElement.scrollWidth]')
def restore(path,selector):
    nav('settings')
    loc(selector).set_input_files(path)
    page.wait_for_function("page==='home'")
def run():
    open_app()
    click('[data-act=demo]')
    old=js("""()=>{const {version,templates,exercises,details,models,...old}=state;return old}""")
    old['events'][0]['logs']={'bench':[dict(checked=True,value='30',reps='10',rir='2')]}
    old['events'][0]['note']='Note historique'
    old['events'][0]['polar']={'duration':45}
    old['measurements']=[dict(date=old['profile']['start'],weight=74)]
    oldpath=Path(tmp)/'old.json'
    oldpath.write_text(json.dumps(old))
    restore(oldpath,'#backupFile')
    assert js('state.events[0]')==old['events'][0]
    session(0)
    width()
    click('[data-editor=add]')
    click('dialog .primary')
    fill('dialog [name=name]','Curl test')
    loc('dialog [name=muscle]').select_option(label='Biceps')
    fill('dialog [name=comment]','Banc test')
    loc('dialog [type=file]').first.set_input_files('fitness-192.png')
    click('dialog form .primary')
    click('dialog .stack button:nth-child(3)')
    check_photo()
    assert js("state.events.filter(e=>e.key==='push').every(e=>plan(e).at(-1).id.startsWith('user_'))")
    assert js("state.events.filter(e=>e.key!=='push').every(e=>!e.plans)")
    for field,value in [('value','17.5'),('reps','12'),('rir','2')]:
        fill('[data-log^=user_][data-field='+field+']',value)
    click('[data-act=checkset][data-ex^=user_]')
    click('[data-status=done]')
    session(1)
    assert loc('[data-log^=user_]').first.input_value()=='17.5'
    assert loc('[data-log^=user_][data-field=reps]').first.input_value()==''
    assert js("!Object.keys(getEvent().logs).length")
    assert 'Banc test' in loc('#app').inner_text()
    fill('[data-log^=user_]','19')
    click('[data-editor=remove][data-id^=user_]')
    click('dialog .stack button:first-child')
    assert js("Object.values(getEvent().logs)[0][0].value==='19'")
    session(2)
    click('[data-editor=remove][data-id^=user_]')
    click('dialog .stack button:nth-child(2)')
    assert js("!state.models.push.some(x=>x.id.startsWith('user_'))")
    assert js("plan(state.events.filter(e=>e.key==='push')[3]).at(-1).id.startsWith('user_')")
    nav('library')
    fill('#libSearch','Curl test')
    check_photo()
    width()
    nav('progress')
    assert '30' in loc('#app').inner_text()
    assert js("document.querySelector('#volumeDate').closest('.card').querySelector('tbody tr').cells[1].innerText==='1'")
    width()
    nav('calendar')
    width()
    click('details:has(#routineForm) summary')
    fill('#routineForm [name=from]',js('plus(today(),1)'))
    fill('#routineForm [name=to]',js('plus(today(),14)'))
    click('#routineForm button')
    assert loc('#preview button').count()==1
    nav('models')
    click('[data-plan=new]')
    click('[data-editor=add]')
    fill('dialog input','Curl test')
    click('dialog .stack button')
    click('dialog form button')
    click('[data-plan=schedule]')
    fill('[name=until]',js("plus(today(),14)"))
    click('#addForm .primary')
    assert js("state.events.filter(e=>e.key.startsWith('model_')).length===3")
    train=export('train.json')
    js("""async()=>{
      const before=JSON.stringify(state);
      const invalid=await backupWithImages(state);
      invalid.images={};
      let failed=false;
      try {await restoreImages(readBackup(invalid),invalid.images)}catch(err){failed=err.message.includes('incomplète')}
      if(!failed||JSON.stringify(state)!==before)throw Error('Sauvegarde incomplète non détectée');
      const probe=structuredClone(state),current=probe.events.filter(e=>e.key.startsWith('model_'))[0];
      const future=probe.events.filter(e=>e.key===current.key)[1];
      future.logs.bench=[{value:'42'}];
      const protectedData=JSON.stringify(future);
      const id=plan(current)[0].id;
      applyExercise(probe,current,id,set('bench',3,'10'),3);
      if(JSON.stringify(future)!==protectedData||plan(current)[0].id!=='bench'||probe.models[current.key][0].id!=='bench')throw Error('Propagation');
    }""")
    assert 'data:image' not in js('localStorage.getItem(STORE)')
    page.close()
    open_app()
    nav('library')
    check_photo()
    js('localStorage.clear()')
    page.reload()
    restore(train,'#backupFile')
    nav('library')
    check_photo()
    assert js("state.events[0].note==='Note historique'&&state.events[0].polar.duration===45&&state.measurements[0].weight===74")
    print('Train OK')
    page.close()
    open_app('nutrition.html')
    oldpath.write_text(json.dumps(dict(profile=None,day='lift',favorites=[],theme='auto',servings=3,adjust=0)))
    restore(oldpath,'#restore')
    nav('shopping')
    fill('[name=name]','Lait')
    click('#productForm button')
    click('[data-buy]')
    width()
    nav('mine')
    click('[data-k=recipe]')
    fill('[name=title]','Porridge test')
    fill('[name=name]','Avoine')
    fill('[name=qty]','40')
    fill('[name=unit]','g')
    click('dialog summary')
    fill('[name=protein]','5')
    loc('dialog [type=file]').set_input_files('nutrition-192.png')
    click('#personalForm .primary')
    check_photo()
    fill('[data-portions]','3')
    assert '120 g' in loc('.amounts').inner_text() and '15 g protéines' in loc('.amounts').inner_text() and 'kcal' not in loc('.amounts').inner_text()
    assert js('settings.shopping.length===1')
    click('[data-k=transfer]')
    click('#transferForm button')
    assert js("settings.shopping[1].qty==='120'")
    width()
    fuel=export('fuel.json')
    page.close()
    open_app('nutrition.html')
    nav('shopping')
    assert loc('[data-buy]').first.is_checked()
    js('localStorage.clear()')
    page.reload()
    restore(fuel,'#restore')
    nav('mine')
    check_photo()
    assert js('settings.shopping[0].bought')
    print('Fuel OK')
    ctx.set_offline(True)
    for path in ['index.html','nutrition.html']:
        page.goto(base+path)
        assert loc('#nav button').count()>=5
    ctx.set_offline(False)
    print('Offline OK')
    assert not errors,errors

with sync_playwright() as pw, tempfile.TemporaryDirectory() as tmp:
    browser=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox'])
    for w,h in [(390,844),(1280,900)]:
        ctx=browser.new_context(viewport={'width':w,'height':h})
        run()
        ctx.close()
    browser.close()
