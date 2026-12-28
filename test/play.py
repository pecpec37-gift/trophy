import asyncio,random,sys,os
from playwright.async_api import async_playwright
H=os.path.dirname(os.path.abspath(__file__));N=int(sys.argv[1]);BOTS=int(sys.argv[2]);SEED=int(sys.argv[3]);random.seed(SEED)
errs=[]
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch()
    pg=[]
    for i in range(N):
      c=await b.new_context(viewport={'width':375,'height':667},device_scale_factor=2,has_touch=True)
      async def sdk(r): await r.fulfill(path=f"{H}/node_modules/firebase/{r.request.url.split('/')[-1]}",content_type='text/javascript')
      await c.route('**/*gstatic.com/firebasejs/**',sdk); await c.route('**/fonts.googleapis.com/**',lambda r:r.abort())
      q=await c.new_page(); q.on('pageerror',lambda e,i=i:errs.append((i,str(e)))); pg.append(q)
    h=pg[0]; await h.goto('http://127.0.0.1:5056/'); await h.click('text=ルームを作る'); await h.fill('#name','とみー'); await h.click('form button')
    await h.wait_for_selector('.invite'); code=(await h.inner_text('.invite b')).replace(' ','')
    async def join(i):
      await pg[i].goto(f'http://127.0.0.1:5056/?room={code}'); await pg[i].fill('#name',f'参加者{i}'); await pg[i].click('form button'); await pg[i].wait_for_selector('.people')
    await asyncio.gather(*[join(i) for i in range(1,N)])   # 同時入室
    for i in range(BOTS): await h.click('text=コンピューターを1人足す'); await h.wait_for_function(f"document.querySelectorAll('.people li').length>={N+i+1}")
    await h.wait_for_function(f"document.querySelectorAll('.people li').length=={N+BOTS}")
    await h.screenshot(path=H+'/s_lobby.png',full_page=True)
    shots=set()
    for rd in range(2):
      await h.click('[data-a=start]' if rd==0 else '[data-a=again]')
      if rd: await asyncio.sleep(1)
      t0=asyncio.get_event_loop().time(); reload=False
      while True:
        if asyncio.get_event_loop().time()-t0>420: raise Exception('timeout '+str([await q.evaluate("JSON.stringify({p:S.phase,w:waiting(S),seq:S.seq,show,sheet,busy,me})") for q in pg]))
        done=0
        for i,q in enumerate(pg):
          st=await q.evaluate("({ov:document.querySelector('#over .pop')?.className||'',end:!!document.querySelector('.verdict'),w:S&&waiting(S).includes(me),pend:!!S?.pend,sheet:sheet&&sheet.k,wide:document.documentElement.scrollWidth})")
          if st['wide']>375: errs.append(('wide',st))
          if st['end']: done+=1; continue
          tag=await q.evaluate("show?(show.k+(show.card||show.title.slice(0,4))+(show.ask?'2':'')):sheet?sheet.k:S.pend?'pend':waiting(S).includes(me)?'turn':'wait'")
          if tag not in shots and rd==0:
            shots.add(tag)
            if tag.endswith('2'): await asyncio.sleep(2.4)
            await q.screenshot(path=f'{H}/s_{tag}.png')
          try:
            if st['ov'].startswith('pop ev') or 'secret' in st['ov']: await q.click('#over [data-a=ok]',timeout=1500)
            elif st['w'] and not st['ov']:
              if st['pend']:
                cs=await q.query_selector_all('.cards [data-a=pick]')
                await random.choice(cs).click(timeout=1500); await q.click('[data-a=pickgo]',timeout=1500)
              else:
                cs=[c for c in await q.query_selector_all('.cards [data-a=card]') if 'no' not in (await c.get_attribute('class')).split()]
                await random.choice(cs).click(timeout=1500)
                if await q.query_selector('[data-a=to]'): await random.choice(await q.query_selector_all('[data-a=to]')).click(timeout=1500)
                if await q.query_selector('[data-a=at]'): await random.choice(await q.query_selector_all('[data-a=at]')).click(timeout=1500)
                if 'cardx' not in shots and await q.query_selector('[data-a=to]'): shots.add('cardx'); await q.screenshot(path=H+'/s_cardx.png')
                await q.click('[data-a=play]',timeout=1500)
          except Exception as e:
            if 'Timeout' not in str(e) and 'attached' not in str(e) and 'empty' not in str(e): errs.append((i,str(e)[:200]))
        if rd==1 and not reload and i==N-1: # 途中で閉じて戻る
          reload=True; await pg[-1].reload(); await pg[-1].wait_for_selector('.turn,.verdict',timeout=15000)
        if done==N: break
      ss=[await q.evaluate("JSON.stringify([S.seq,S.result,S.players])") for q in pg]
      assert len(set(ss))==1,ss; print('回',rd+1,ss[0][:230])
      await h.screenshot(path=f'{H}/s_end{rd}.png',full_page=True)
    print('エラー',errs); await b.close()
asyncio.run(main())
