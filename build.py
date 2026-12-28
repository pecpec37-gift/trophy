p=open('src/page.html',encoding='utf-8').read()
q=open('test/node_modules/qrcode-generator/dist/qrcode.js',encoding='utf-8').read()
g=open('src/game.js',encoding='utf-8').read()
open('index.html','w',encoding='utf-8').write(p.replace('/*QR*/',q).replace('/*GAME*/',g))
