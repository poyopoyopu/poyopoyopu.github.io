# 一覧づくり: python3 list.py 判定.json F.json 写真フォルダ 出力.html  (判定.json = 写真を見て決めた「ひどさ・場所・症状」)
import json,sys,base64,io,html
from PIL import Image
J=json.load(open(sys.argv[1]));F={f['id']:f for f in json.load(open(sys.argv[2]))};S,O=sys.argv[3:5]
N={3:'大',2:'中',1:'小'};e=html.escape
def im(p):
    b=io.BytesIO();Image.open(p).convert('RGB').resize((720,450)).save(b,'JPEG',quality=72);return base64.b64encode(b.getvalue()).decode()
def era(j):
    y=sorted({int(v) for i in j['ids'] for v in F[i]['y']});return '全部の年代' if len(y)==6 else '・'.join(map(str,y))+'年'
c={k:sum(j['r']==k for j in J) for k in N};h=''
for n,j in enumerate(J,1):
    if n==1 or J[n-2]['r']!=j['r']:h+=f'<h2>ひどさ {N[j["r"]]}({c[j["r"]]}件)</h2>'
    h+=f'<article class="r{j["r"]}"><h3><b>{n}</b>{e(j["t"])}</h3><dl><dt>場所</dt><dd>{e(j["p"])}</dd><dt>症状</dt><dd>{e(j["m"])}</dd><dt>ひどさ</dt><dd>{N[j["r"]]}</dd><dt>年代</dt><dd>{era(j)}</dd></dl><div class="p">'+''.join(f'<img alt="{e(j["t"])}" src="data:image/jpeg;base64,{im(f"{S}/s{j["ids"][0]}_{k}.jpg")}">' for k in (0,1))+'</div></article>'
open(O,'w').write('''<!DOCTYPE html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ゆりかもめ試運転テストの結果</title><style>
body{margin:0 auto;max-width:900px;padding:16px;font:16px/1.7 "Hiragino Sans","Noto Sans JP",sans-serif;background:#f3f5f6;color:#1c262b}h1{font-size:22px;margin:8px 0}h2{font-size:19px;margin:32px 0 10px}
article{background:#fff;border-radius:10px;padding:14px;margin:0 0 16px;border:1px solid #d5dcdf}h3{margin:0 0 8px;font-size:17px}h3 b{display:inline-block;min-width:28px;text-align:center;border-radius:6px;color:#fff;margin-right:8px;background:#5d6d75}.r3 h3 b{background:#c2261f}.r2 h3 b{background:#b06a00}
dl{display:grid;grid-template-columns:4em 1fr;margin:0 0 10px;gap:2px 8px}dt{color:#5a686f}dd{margin:0}.p{display:grid;grid-template-columns:1fr 1fr;gap:6px}.p img{width:100%;border-radius:6px;display:block}@media(max-width:600px){.p{grid-template-columns:1fr}}</style>
<h1>ゆりかもめ試運転テストの結果</h1><p>新橋〜豊洲の上下線を、1996・2003・2010・2021・2026・2035年で走らせました。赤い印が問題の場所です。写真は1枚目が横や斜めから、2枚目が電車の前からか真上からです。番号で「これを直して」と言ってください。</p>'''+h+'<h2>問題がなかった所</h2><p>線路の急な折れはありません。いちばん急な坂は約5.2%、いちばんきついカーブは半径46mです。どの年代も、その時にある駅の全部に止まれました(ずれは最大4cm)。</p><p>道の穴と段差を調べたのは、線路から見える近くの範囲だけです。描き直した道は2022年秋より後にしかないので、道の問題は2026年と2035年で出ます。</p><h2>確かめられていないこと</h2><p>1996年の汐留〜竹芝(汐留駅から300〜440m)で「ビルに当たる」と測定が出ましたが、写真ではビルが見えません。理由はまだ分からないので、一覧には入れていません。柱が足りない区間も、測り方が当てにならないので載せていません。iPhoneの実機では試していません。</p></html>')
print(c)
