<p align="center"><img src="docs/images/icon.png" width="112" alt="Ted HUD"></p>
<h1 align="center">Ted HUD</h1>
<p align="center">將 CarPlay 歌詞與行車資訊顯示在 BMW iDrive 7 抬頭顯示器<br>
CarPlay lyrics and car data on the BMW iDrive 7 head-up display</p>
<p align="center"><a href="#english">English</a> · <a href="CHANGELOG.md">更新紀錄</a> · <a href="THIRD_PARTY_NOTICES.md">第三方授權</a></p>

![中控主畫面](docs/images/home.png)

## 功能

- **歌詞**：目前播放的歌詞即時顯示在 HUD，支援繁體中文、簡體中文、日文、韓文與英文。
- **行車資訊頁**：胎壓、水溫與油溫、本次行程，或留白。行程可手動歸零，或停車一段時間後自動歸零。可在中控切換，或連按兩下方向盤選單鍵。
- **版面調整**：設定位置、大小（60–150%）與圖層，HUD 同步預覽。
- **提醒**：胎壓偏低或溫度偏高時顯示提示。
- **不需網路**：歌詞來自手機傳給車機的播放資訊，不查詢任何歌詞資料庫。

![版面與圖層](docs/images/layout.png)

## 歌詞如何運作

部分音樂 app 提供「車載歌詞」或「鎖屏歌詞」功能，會把目前唱到的歌詞放進 CarPlay 的歌名欄位。Ted HUD 讀取該欄位並顯示在 HUD。

因此**音樂 app 必須支援並開啟這項功能**。網易雲音樂已確認可用；不支援的 app 只會顯示歌名。

## 系統需求

| 項目 | 需求 |
|---|---|
| 車機 | BMW iDrive 7（MGU），配備原廠 HUD |
| 必要軟體 | 已安裝 [mgu-store](https://github.com/robertnisipeanu/mgu-store) |
| 必要元件 | Store 內的 **Cluster renderer**（來源 `robertnisipeanu/idrive-apps`） |

## 安裝

請在停車狀態下操作。

**從 GitHub**

1. 開啟 Store → **Sources** → **Add source**，輸入 `<擁有者>/<本專案名稱>`，選擇 **Branch** → `main`。
2. 安裝 **Ted HUD**，然後重新啟動車機。

若專案為私有，需先在 Store 的 Settings → **Accounts** 加入 GitHub 帳號或唯讀權杖，步驟見 [mgu-store 說明](https://github.com/robertnisipeanu/mgu-store#private-repositories)。

**從 USB**

將整個專案資料夾放在 USB 根目錄的 `mgu-repo/` 內，插入車上，再從 Store 安裝。

**從 0.3.x 升級**：舊版「Lyric HUD」（`zh_hudlyrics`）是另一個 app，請先解除安裝，避免兩者同時顯示。

## 設定

中控畫面右下角有「版面與圖層」與「設定」。

| 圖層 | 行為 |
|---|---|
| 一般（預設） | 來電、媒體清單等 BMW 視窗出現時，先讓開 |
| 置頂 | 蓋過其他 app 的 HUD 內容；BMW 視窗出現時也繼續顯示，可能互相重疊 |
| 置底 | 排在其他 app 的 HUD 內容下面 |

![設定](docs/images/settings.png)

## 已知限制

- 車速、速限與警示由 BMW 儀表自行繪製，**app 無法控制它們的前後順序**。若有重疊，請調整位置或大小。
- 版面以 2020 年 X3 的 HUD 量測值為基準，其他車型可能需要調整。
- 胎壓與溫度提醒僅供參考，請以原廠警示為準。

## 驗證狀態

| 項目 | 狀態 |
|---|---|
| 中控畫面、讀取歌詞、胎壓、溫度 | 0.3.x 已於 2024 年 X3（G01）實車確認 |
| 版面、圖層、設定頁、新字型（0.4.0） | 僅通過模擬測試，尚未實車確認 |
| 行程歸零、離車後停止運作（0.4.1） | 僅通過模擬測試，尚未實車確認 |

## 隱私與安全

- 只讀取車輛資料，不寫入或修改車輛設定。
- 熄火、車機關閉或鎖車離開後，自動停止 HUD 顯示與資料讀取，避免影響車輛休眠。
- 不使用診斷連線，也不註冊遠端喚醒。
- 不連線網路，紀錄檔不包含歌詞或歌名。
- 請勿在行駛中操作設定，並確保 HUD 內容不影響視線。

## 開發

```sh
node test/run.js <圖片輸出資料夾>                          # 模擬測試，車機使用 Node 8
python3 tools/bake_hanzi.py apps/ted_hud/data/hanzi.pack # 重新產生歌詞字型
python3 tools/bake_kit_fonts.py .                          # 重新產生介面字型
```

| 路徑 | 內容 |
|---|---|
| `apps/ted_hud/car/` | 讀取播放資訊與車輛資料 |
| `apps/ted_hud/hud/` | HUD 與中控畫面 |
| `kit/` | MGU App Kit |

## 授權

程式碼採 [MIT](LICENSE) 授權，並包含其他 MIT 專案的程式碼。所有字型皆由 Noto Sans CJK TC 產生，採 SIL Open Font License 1.1。完整清單見 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。

本專案與 BMW、Apple、網易雲音樂無關，亦未獲其認可。使用風險由使用者自行承擔。

---

## English

Ted HUD shows the current lyric line, tyre pressures, temperatures and trip data on the BMW iDrive 7 head-up display.

**How lyrics work.** Some music apps can put the current lyric line in the CarPlay title field (often called "car lyrics" or "lock-screen lyrics"). Ted HUD reads that field. It needs no internet and no lyrics database, but the music app must support the feature and have it switched on. NetEase Cloud Music is confirmed; other apps show the song title only.

**Requirements.** iDrive 7 (MGU) with a factory HUD, [mgu-store](https://github.com/robertnisipeanu/mgu-store), and the **Cluster renderer** tool from `robertnisipeanu/idrive-apps`.

**Install.** While parked, open Store → Sources → Add source, enter `<owner>/<this repository>`, choose Branch `main`, install **Ted HUD** and restart the head unit. A private repository also needs a GitHub account or read-only token in the Store's settings.

**Layout.** Position, size (60–150%) and layer are set on the centre screen, with a live preview on the HUD. BMW draws its own speed, speed limit and warnings, and no app can change their order: move or resize the box to keep clear of them.

**Status.** The centre screen, lyrics, tyre and temperature readings were confirmed on a 2024 X3 (G01) with 0.3.x. The layout, layer and settings pages in 0.4.0 have only been tested in simulation.

**Licence.** MIT. Fonts are made from Noto Sans CJK TC under the SIL OFL 1.1. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). Not affiliated with BMW, Apple or NetEase. Use at your own risk.
