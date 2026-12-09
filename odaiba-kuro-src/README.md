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
# 年代別航空写真・z17 も同様（aerial-1947.jpg.b64.part* 等）
cat archives/tokyo-dt-ortho-z17.jpg.b64.part* | base64 -d > tokyo-dt-ortho-z17.jpg
cat archives/tokyo-dt-ortho-z17-2x.jpg.b64.part* | base64 -d > tokyo-dt-ortho-z17-2x.jpg
cat archives/tokyo-dt-ortho-z16.jpg.b64.part* | base64 -d > tokyo-dt-ortho-z16.jpg
cat archives/tokyo-dt-ortho-z17s.jpg.b64.part* | base64 -d > tokyo-dt-ortho-z17s.jpg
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
| plateau2020-bldg.zip（約242MB、2026-12-09追加） | PLATEAU 2020年度版（東京都23区）建物 bldg 14メッシュ＋appearanceテクスチャ（TIFF）。閉館・解体済み建物の復元用。下記「PLATEAU 2020年度版」参照 |
| rinkai-line.geojson（2026-12-09追加） | りんかい線（大崎〜新木場）の線形＋全8駅ポイント（OSM由来、緯度経度） |
| shuto-expressway.geojson（2026-12-09追加） | 首都高 台場線（11号）＋湾岸線（B）の線形（OSM路線リレーション由来、緯度経度。湾岸線は東京湾北岸の範囲で切り取り） |
| unicorn-gundam.geojson（2026-12-09追加） | 実物大ユニコーンガンダム立像の輪郭ポリゴン＋中心点（OSM由来） |
| city-circuit.geojson（2026-12-09追加） | シティサーキット東京ベイの敷地・屋外コース・ガレージ棟（OSM由来）。開業日等の出典は下記参照 |
| arena-buildings.geojson（2026-12-09追加） | シティサーキット東京ベイの retail 棟2棟と船の科学館「宗谷」の輪郭（OSM由来）。トヨタアリーナ敷地内の建物と船の科学館本館はOSMに未登録（下記参照） |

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

### 年代別航空写真（aerial-YYYY.jpg、2026-12-08追加）
- すべて地理院タイルの過去空中写真を、gsi-aerial-z16.jpg と**同じ範囲・同じズーム16・同じ四隅**（北西 35.657296, 139.740601／南東 35.603719, 139.817505、3584×3072px）で結合したもの
- ファイル名の年は代表年。実際の撮影年範囲は出典サービスごとに下記の通り

| ファイル | 出典サービス | 撮影年 |
|---|---|---|
| aerial-1947.jpg | ort_USA10（米軍撮影） | 1945〜1950年ごろ |
| aerial-1965.jpg | ort_old10 | 1961〜1969年ごろ |
| aerial-1976.jpg | gazo1（国土画像） | 1974〜1978年ごろ |
| aerial-1981.jpg | gazo2（国土画像） | 1979〜1983年ごろ |
| aerial-1985.jpg | gazo3（国土画像） | 1984〜1986年ごろ |
| aerial-1988.jpg | gazo4（国土画像） | 1987〜1990年ごろ |
| aerial-2007.jpg | ort（電子国土基本図オルソ画像） | 2007年以降 |

- 欠け：1947年のみ 168タイル中46タイル欠落（海上の未撮影範囲で黒埋め）。他は欠けなし
- 出典：国土地理院「地理院タイル」 https://maps.gsi.go.jp/development/ichiran.html

### 現在の航空写真ズーム17（aerial-z17.jpg、2026-12-08追加）
- 出典：地理院「全国最新写真（シームレス）」z17結合、3584×3072px、欠けなし
- 画像の四隅：北西 **35.641673, 139.762573**／南東 **35.614884, 139.801025**
- 依頼範囲（北緯35.615〜35.640、東経139.765〜139.800）をタイル境界に合わせて少し広げたもの

### PLATEAU 2020年度版（plateau2020-bldg.zip、2026-12-09追加）
- 出典：国土交通省 Project PLATEAU「3D都市モデル（CityGML）東京都23区 2020年度」 https://www.geospatial.jp/ckan/dataset/plateau-tokyo23ku-citygml-2020 （第2次メッシュ533936の配布7zから、対象14メッシュ分だけ抽出）
- **建物データは2016年調査**（2020年度版の仕様）。2025年度版で消えた閉館・解体済み建物の復元用
- 範囲：2025年度版と同じ第3次メッシュ14個（53393632, 33, 41, 42, 43, 50, 51, 52, 53, 60, 61, 62, 63, 64）
- 座標系：EPSG:6697（2025年度版と同じ）。ファイル名は `<メッシュ>_bldg_6697_op2.gml`
- テクスチャ：appearance 一式あり（あるメッシュのみ）。**画像形式はTIFF**（2025年度版のJPGとは違う）なので、Web利用時は変換が必要
- 復元：`cat archives/plateau2020-bldg.zip.b64.part* | base64 -d > plateau2020-bldg.zip` して unzip
- 分割：`plateau2020-bldg.zip.b64.part00` 〜 `plateau2020-bldg.zip.b64.part73` の **全74パート**（zip本体は 242,281,647 バイト）
- ムーちゃんの確認結果（2026-12-09）：
  - **建物名の属性は無い**（対象全メッシュで名称つき建物ゼロ。施設の同定は位置から行う必要がある）
  - **大江戸温泉物語**：メッシュ **53393632** に収録あり。北緯35.6154・東経139.7775から33mの位置に主棟とみられる建物（高さ14.5m、LOD2＋テクスチャあり、GML id `BLD_5b3e8e5f-ba43-4be5-9a65-14ef7f87f0f2`）。周辺の小棟も含め一帯がLOD2＋テクスチャで入っている
  - **パレットタウン（ヴィーナスフォート／MEGA WEB／Zepp Tokyo）**：メッシュ **53393652** に複合施設の建物群がLOD2＋テクスチャで収録あり。ただし名称属性が無いため、どの棟がどの施設かは位置・形状からの推定になる
  - LOD2（lod2Solid）は対象メッシュの多くの建物にあり。テクスチャの無いメッシュ：53393633, 43, 50, 60, 61（元データにappearance自体が無い）

### りんかい線・首都高・ガンダム（geojson、2026-12-09追加）
- 出典はいずれも OpenStreetMap（ODbL）。座標は緯度経度
- rinkai-line.geojson：東京臨海高速鉄道りんかい線の way 31本（大崎〜新木場、トンネル区間は properties の tunnel/layer に保持）＋全8駅（大崎・大井町・品川シーサイド・天王洲アイル・東京テレポート・国際展示場・東雲・新木場）のポイント
- shuto-expressway.geojson：路線リレーション「首都高速11号台場線」（id 4257564）と「首都高速湾岸線」（id 4256202）の member way。湾岸線は全線だと千葉〜横浜になるため、東京湾北岸（東経139.70〜139.86・北緯35.55〜35.68）に掛かる way だけに切り取った
- unicorn-gundam.geojson：OSM way 328166155 の輪郭ポリゴンと中心点。中心点は **北緯35.6244414・東経139.7754890**、高さ **19.7m**（OSM heightタグ）、設置 2017-09-24

### 東京都デジタルツイン オルソ画像（tokyo-dt-ortho-z17.jpg／tokyo-dt-ortho-z17-2x.jpg、2026-12-09追加）
- 出典データ：東京都デジタルツイン実現プロジェクト「区部点群データ」のうち「航空レーザ用数値写真データ（簡易オルソ画像）」（GeoTIFF、地上画素寸法0.20m、座標系は日本測地系2011／平面直角座標系第9系＝EPSG:6677）
- **撮影（計測）年月：2023年3月〜2023年4月**（データセット登録情報「計測年月日」より。図郭ごとの撮影日は公開されていない）
- 範囲・寸法：aerial-z17.jpg と同一（北西 35.641673,139.762573／南東 35.614884,139.801025、Webメルカトル・北上）。3584×3072px版と、その2倍の7168×6144px版
- 使用図郭：86図郭（09LD3823〜09LD4921。港区・江東区にまたがる）。元ファイルは図郭ごとにZIP配布で、入手元URLの形式は `https://gic-tokyo.s3.ap-northeast-1.amazonaws.com/2024/dig/ortho/<図郭番号>.zip`（例：…/09LD3867.zip）。データセット本体はG空間情報センター「東京都デジタルツイン実現プロジェクト 区部点群データ」 https://www.geospatial.jp/ckan/dataset/tokyopc-23ku-2024 （2026-12-09時点、G空間側のオルソ画像リソースページは404・東京都オープンデータカタログに「メンテナンス中」の注記あり。上記S3の直リンクは東京都デジタルツイン3Dビューアの索引タイル経由で取得）
- ライセンス：**CC BY 4.0**（クリエイティブ・コモンズ 表示 4.0 国際）。出典表記は「出典：東京都デジタルツイン実現プロジェクト 区部点群データ（東京都）」の形で記載すること
- 注意：水域は元データ側が白で記録されている範囲と、図郭の無い海上（黒）の範囲がある。陸地は全域カバー済み
- 広域版 tokyo-dt-ortho-z16.jpg（2026-12-09追加）：四隅は地理院の広域版と同じ（北西 35.657296,139.740601／南東 35.603719,139.817505）、ズーム16相当 3584×3072px、使用図郭332。元データ（0.2m/px）を約1.9m/pxに縮小して作成
- 南拡張版 tokyo-dt-ortho-z17s.jpg（2026-12-09追加）：北西 35.641673,139.762573／南東 **35.610392**,139.801025（z17版の南端35.614884から約500m南へ拡張）、3584×3587px、使用図郭106。大江戸温泉跡地の南端まで入っている

### シティサーキット東京ベイ（city-circuit.geojson、2026-12-09追加）
- 形状の出典：OpenStreetMap（ODbL）。敷地＝way 1259595829（leisure=sports_centre）、屋外コース中心線＝way 1263368461（highway=raceway、104点）、ガレージ棟＝way 1263368460（building=garage）。屋内コースはガレージ棟内で、OSMに独立した形状なし
- 所在地：東京都江東区青海1-3（パレットタウン跡地、MEGA WEB跡地の一部）。運営はトムス
- 開業：**プレオープン 2023-10-28／グランドオープン 2023-12-17**。出典：森ビル プレスリリース（2023-10-05、当初予定はグランドオープン11月23日と発表）https://www.mori.co.jp/press/release/ev/ 、実際のグランドオープン日は Wikipedia「CITY CIRCUIT TOKYO BAY」およびファッションプレス（2023-12-17）
- 暫定利用の終了：**公式発表に終了日の明示なし**。森ビルの発表は「暫定的に賃貸」とのみ。運営側の説明として「5年間の期間限定営業」と報じられている（キッズイベント他）。2023年開業＋5年なら2028年ごろが目安だが、確定日ではない

### arena-buildings.geojson（2026-12-09追加）
- 出典：OpenStreetMap（ODbL）。各フィーチャの properties にOSMのway番号とタグ一式を収録
- 収録できたもの：シティサーキット東京ベイの retail 棟2棟（way 1263368462／1263368463。ガレージ棟以外の建物はこの2棟のみ）、船の科学館の南極観測船「宗谷」（way 173762751、building=yes／historic=ship）
- **無かったもの（2026-12-09時点のOSMで確認）**：
  - TOYOTA ARENA TOKYO の敷地（way 328162164）内には building タグのwayが1件も無い。メインアリーナ・西の三角の棟・南の低い棟はいずれもOSM未登録で、Google写真から写した形の置き換え先はOSM側に存在しない
  - 船の科学館の本館（船型の建物）もOSMに building 輪郭が無い。本館の輪郭はPLATEAU 2025年度版にある（gml-bldg-brid.zip 内 53393641_bldg、建物ID bldg_6bdbf69f-c2b6-46fc-94ba-3091e3e5160e、高さ70.6m）

### 緑ポリゴン（parks.geojson / parks_ll.json）
- 出典：東京都「緑のオープンデータ」（都立＋区市町村立＋海上公園・開園区域）
- 座標は緯度経度（WGS84相当）のまま
