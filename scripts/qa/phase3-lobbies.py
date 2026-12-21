"""Local-only before/after visual and functional lobby smoke for Framework Phase 3."""
import os
from pathlib import Path
from tempfile import mkdtemp

from playwright.sync_api import sync_playwright, expect
routes = {
    'abyss': ('/rooms', 6, True),
    'spl': ('/games/salt-pepper-lime/online', 6, True),
    'rail': ('/games/rail-and-ticket/online', 5, False),
    'mosaic': ('/games/mosaic/online', 4, False),
}
out = Path(mkdtemp(prefix="boardgame-phase3-shots-"))
print(f"Screenshots: {out}", flush=True)
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH") or None,args=['--no-sandbox','--disable-dev-shm-usage','--no-proxy-server'])
 for phase,port in [('before',4174),('after',4173)]:
  for width in (390,1440):
   for game,(route,limit,has_kick) in routes.items():
    origin=f'http://localhost:{port}'
    ctx=browser.new_context(viewport={'width':width,'height':850})
    guest=browser.new_context(viewport={'width':width,'height':850})
    ctx.add_init_script("""Object.defineProperty(navigator,'clipboard',{configurable:true,value:{async writeText(s){if(window.denyCopy)throw new Error('Denied');window.copiedInvite=s;}}});""")
    page=ctx.new_page(); friend=guest.new_page()
    page.on('dialog',lambda d:d.accept())
    try:
     page.goto(origin+'/#'+route)
     page.get_by_label('Nickname').fill('QA Host')
     page.get_by_role('button',name='Create room',exact=True).click(timeout=8000)
     lobby=page.locator('.bgh-room-waiting')
     expect(lobby.get_by_role('heading',name=f'Players · 1/{limit}')).to_be_visible()
     room=lobby.locator('h2').inner_text()
     expect(lobby.get_by_role('button',name='Start match')).to_be_disabled()
     lobby.get_by_role('button',name='Copy invite').click()
     expect(lobby.get_by_role('status')).to_have_text('Invite copied')
     invite=page.evaluate('window.copiedInvite')
     assert invite == origin+'/#'+route+'/'+room, invite
     if phase=='after':
      page.evaluate('window.denyCopy=true')
      lobby.get_by_role('button',name='Copy invite').click()
      expect(lobby.get_by_role('status')).to_have_text('Share room code: '+room)
      page.evaluate('window.denyCopy=false')
      lobby.get_by_role('button',name='Copy invite').click()
     friend.goto(invite)
     expect(friend.get_by_label('Room code')).to_have_value(room)
     friend.get_by_label('Nickname').fill('QA Guest')
     friend.get_by_role('button',name='Join room',exact=True).click(timeout=8000)
     expect(lobby.get_by_role('heading',name=f'Players · 2/{limit}')).to_be_visible()
     row=lobby.locator('.bgh-room-member').filter(has_text='QA Guest')
     expect(row.locator('.bgh-member-status')).to_have_text('Not ready')
     expect(row.get_by_role('button',name='Kick')).to_have_count(int(has_kick))
     friend.locator('.bgh-room-waiting').get_by_role('button',name='Ready',exact=True).click()
     expect(row.locator('.bgh-member-status')).to_have_text('Ready')
     if game=='abyss': lobby.get_by_role('button',name='Ready',exact=True).click()
     expect(lobby.get_by_role('button',name='Start match')).to_be_enabled()
     lobby.get_by_role('button',name='Add bot').click()
     expect(lobby.get_by_role('heading',name=f'Players · 3/{limit}')).to_be_visible()
     lobby.get_by_role('button',name='Remove',exact=True).click()
     expect(lobby.get_by_role('heading',name=f'Players · 2/{limit}')).to_be_visible()
     page.evaluate("document.querySelector('.bgh-room-waiting h2').textContent='ROOMCODE'.slice(0,document.querySelector('.bgh-room-waiting h2').textContent.length)")
     lobby.screenshot(path=str(out/f'{phase}-{width}-{game}.png'),animations='disabled')
     if phase=='after':
      lobby.get_by_role('button',name='Start match').click()
      expect(lobby).to_have_count(0,timeout=8000)
     print(f'PASS {phase} {width} {game}',flush=True)
    except Exception as e:
     print(f'FAIL {phase} {width} {game}: {e}',flush=True)
     print(page.locator('body').inner_text()[:1500],flush=True)
     raise
    finally:
     ctx.close();guest.close()
 browser.close()
from PIL import Image, ImageChops
for width in (390,1440):
 for game in routes:
  a=Image.open(out/f'before-{width}-{game}.png').convert('RGB');b=Image.open(out/f'after-{width}-{game}.png').convert('RGB')
  assert a.size==b.size,(width,game,a.size,b.size)
  # Ignore one/two-level edge antialiasing variance across browser processes.
  diff = ImageChops.difference(a,b).point(lambda value: 255 if value > 2 else 0)
  assert diff.getbbox() is None, (width,game,'material pixel difference',diff.getbbox())
  print(f'PIXEL MATCH {width} {game}',flush=True)
