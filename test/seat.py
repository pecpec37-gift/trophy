import asyncio,os
from playwright.async_api import async_playwright
H=os.path.dirname(os.path.abspath(__file__));U='http://127.0.0.1:5056/'
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch()
    async def phone():
      c=await b.new_context(viewport={'width':375,'height':667})
      async def sdk(r): await r.fulfill(path=f"{H}/node_modules/firebase/{r.request.url.split('/')[-1]}",content_type='text/javascript')
      await c.route('**/*gstatic.com/firebasejs/**',sdk); await c.route('**/fonts.googleapis.com/**',lambda r:r.abort())
      q=await c.new_page(); q.on('pageerror',lambda e:print('ERR',e)); return q
    async def join(q,code,name): await q.goto(U+'?room='+code); await q.fill('#name',name); await q.click('form button')
    h=await phone(); await h.goto(U); await h.click('text=ルームを作る'); await h.fill('#name','とみー'); await h.click('form button'); await h.wait_for_selector('.invite')
    code=await h.evaluate('code'); a=await phone(); await join(a,code,'たろう'); await a.wait_for_selector('.people')
    x=await phone(); await join(x,'111111','だれ'); await x.wait_for_selector('.toast'); print('無いコード:',await x.inner_text('.toast'))
    for i in range(2): await h.click('text=コンピューターを1人足す'); await asyncio.sleep(.5)
    await h.click('[data-a=start]'); await a.wait_for_selector('.turn')
    z=await phone(); await join(z,code,'たろう'); await z.click('.names >> text=たろう'); await z.wait_for_selector('.turn')
    await asyncio.sleep(1); print('席の引きつぎ',await z.evaluate('S.hands[me].length'),'旧端末:',await a.inner_text('#tip'))
    l=await phone(); await join(l,code,'おくれ'); await l.click('text=初めて参加する'); await l.wait_for_selector('text=いまは見学です'); print('見学OK')
    for _ in range(9):
      if await z.query_selector('#over [data-a=ok]'):
        try: await z.click('#over [data-a=ok]',timeout=1500)
        except Exception: pass
      else: break
    # ホストが抜ける → ホスト交代・代打
    await h.evaluate("A.quit()"); await asyncio.sleep(1.5)
    print('ホスト交代',await z.evaluate("[S.host===me,S.players.map(p=>[p.name,!!p.sub])]"))
    await join(h,code,'とみー'); await h.wait_for_selector('.turn'); await h.evaluate('A.back()'); await asyncio.sleep(1); print('復帰',await h.evaluate('!P(S,me).sub'))
    # 止まっている人を代わりに進める
    for q in (z,l,h): await q.evaluate("queue=[];show=null;changed=Date.now()-99999;draw();0")
    n=0
    while await l.evaluate("S.phase")=='play' and n<200:
      n+=1; await l.evaluate("(()=>{const w=waiting(S);if(w.length&&!busy){const v=w[0];A.auto(v)}})()"); await asyncio.sleep(.15)
      for q in (z,l,h): await q.evaluate("queue=[];show=null;draw();0")
    print('終了',await z.evaluate("[S.phase,S.result.win]")); await l.evaluate("A.again()"); await asyncio.sleep(1); print('次の回の人数',await l.evaluate("[S.order.length,S.hands[me].length]"))
    await b.close()
asyncio.run(main())
