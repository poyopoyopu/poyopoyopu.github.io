# odaiba-kuro LOD2テクスチャ建物の変換手順（クロちゃん、2026-12-08）

## シーン座標と緯度経度の換算（city.binの建物89棟で誤差約5cmを確認）
- x = (経度 - 139.776) × 111320 × cos(35.63°) ÷ 10
- z = -(緯度 - 35.63) × 111320 ÷ 10
- y = 標高(m) ÷ 10
- つまり 1単位 = 10m、x=東、z=南、原点は北緯35.63・東経139.776

## 手順
1. archives を復元して gml/ と tex-raw/ を展開
2. python3 decode_city.py（city.bin の建物の重心を出す。建物ごとの出現年の対応付けに使う）
3. python3 convert.py 53393641,53393651,53393652（LOD2ポリゴンとUVを抜く）
4. python3 build.py 2048 13e6（三角形分割、テクスチャを2048のアトラスに詰める。13e6は総ピクセル数の予算）
5. gltf-transform weld → meshopt で圧縮（WebPはJPEGより大きくなったので使わない）

- trees.py: 公園(parks.geojson)と第六台場の中で、航空写真が木の茂みに見える場所に木を置き trees.bin を作る。使い方: python3 trees.py <odaiba-kuroフォルダ> geojson/parks.geojson 0.5 999999
