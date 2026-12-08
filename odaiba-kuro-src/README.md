# odaiba-kuro-src（お台場ページ odaiba-kuro 用ソースデータ置き場）

ムーちゃんが集めた未加工データ一式。軽量化・変換はクロちゃん側で。
置き場所：Google Drive フォルダ「odaiba-kuro-src」と、GitHub リポジトリ **poyopoyopu/poyopoyopu.github.io のブランチ `odaiba-src`**（フォルダ `odaiba-kuro-src/`）
（GitHubの新規リポジトリ作成とリリース作成はムーちゃん側のGitHub連携の権限で不可だったため、ブランチ方式にした）

## GitHubブランチ側の復元方法

`archives/` 内の `*.zip.b64.part00` 〜 は、zipファイルを Base64 化して約4.5MBずつに分割したもの（GitHub連携の送信上限対策）。

```sh
cat archives/gml-bldg-brid.zip.b64.part* | base64 -d > gml-bldg-brid.zip
unzip gml-bldg-brid.zip
# tran-luse.zip / wtr.zip / textures.zip も同様
cat archives/gsi-aerial-z16.jpg.b64.part* | base64 -d > gsi-aerial-z16.jpg
```

`geojson/`（parks.geojson・parks_ll.json・wtr.geojson）と README はそのまま読める。

## 中身

| ファイル | 内容 |
|---|---|
| gml-bldg-brid.zip（約30MB） | PLATEAU 2025年度版 CityGML 建物14メッシュ＋橋梁7メッシュ（未加工の元ファイル） |
| tran-luse.zip（約12MB） | 同・道路 tran 14メッシュ＋土地利用 luse（533936、第2次メッシュ単位1ファイル） |
| wtr.zip（約1.3MB） | 同・水部 wtr（533936、第2次メッシュ単位1ファイル） |
| textures.zip | 建物LOD2テクスチャ画像（中心3メッシュ 53393641／51／52 の appearance 一式、原寸のまま） |
| parks.geojson | 東京都「緑のオープンデータ」ポリゴン111件（緯度経度のまま） |
| parks_ll.json | 同ポリゴンの元データ（[緯度, 経度] 配列形式、変換前） |
| wtr.geojson | 水部ポリゴンのGeoJSON変換版（緯度経度） |
| gsi-aerial-z16.jpg | 地理院タイル（全国最新写真・シームレス）z16結合画像 3584×3072px |

## 座標メモ

### CityGML（PLATEAU 2025年度版・港区／江東区）
- 座標系：**EPSG:6697**（JGD2011、緯度・経度・標高）、単位は **メートル**（標高）
- 出典：
  - 江東区 https://www.geospatial.jp/ckan/dataset/plateau-13108-koto-ku-2025
  - 港区 https://www.geospatial.jp/ckan/dataset/plateau-13103-minato-ku-2025
- 範囲：第3次メッシュ 53393632, 33, 41, 42, 43, 50, 51, 52, 53, 60, 61, 62, 63, 64（luse・wtr は第2次メッシュ 533936 単位）
- テクスチャは GML 内の appearance 参照（ファイル名）で対応。textures.zip 内はメッシュ別フォルダなしのフラット配置なので、参照名の末尾ファイル名で引くこと

### ムーちゃんの変換モデル（odaiba-2025.glb 等）を使う場合の原点・軸
- 原点：**北緯 35.6300°・東経 139.7760°**、地表面 z=0
- OBJ段階の軸：**x=東、y=北、z=上**、単位メートル
- glTF（Blender経由）では Y-up に変換される（北は -Z 方向）
- ※ 3D映像プロジェクト（plateau-odaiba）の規約（X=北・Y=東・原点 35.6166/139.7495）とは別物なので混同注意

### 航空写真（gsi-aerial-z16.jpg）
- 出典：国土地理院「全国最新写真（シームレス）」https://cyberjapandata.gsi.go.jp/xyz/seamlessphoto/
- 画像の四隅：北西 **35.657296, 139.740601**／南東 **35.603719, 139.817505**（この範囲を z16 タイルで結合）

### 緑ポリゴン（parks.geojson / parks_ll.json）
- 出典：東京都「緑のオープンデータ」（都立＋区市町村立＋海上公園・開園区域）
- 座標は緯度経度（WGS84相当）のまま
