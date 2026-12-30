# 半步工作室 · Midstep Studio

[官網](https://midstep.tw/) · [English](https://midstep.tw/en/) · [作品](https://midstep.tw/works/) · [研究](https://midstep.tw/lab/) · [手記](https://midstep.tw/journal/)

這個儲存庫包含半步的雙語網站、作品與實驗。想看網站怎麼組成，可以從 [目錄](catalog.json) 和 [建置程式](build.mjs) 開始。想讀一段有畫面的程式，可以從 [wave.js](docs/wave.js) 追到波峰抵達兩個點的時間。

This repository contains the studio site, selected projects and experiments. Follow the [catalogue](catalog.json) through the [site generator](build.mjs), or read [wave.js](docs/wave.js) to see why a ripple might reach two seemingly equidistant points at different times.

| 看作品或實驗 · Try it | 找實作 · Read the code |
| --- | --- |
| [水岸](https://midstep.tw/shore/) · [Shore](https://midstep.tw/en/shore/) | [倒影取樣 · Reflection sampling](docs/shore/estuary.js) |
| [波峰先碰到哪裡？](https://midstep.tw/lab/waves/) · [Ripple timing](https://midstep.tw/en/lab/waves/) | [計算與試演 · Interactive diagram](docs/wave.js) |
| [開一下](https://midstep.tw/door/) · [Can You Get That?](https://midstep.tw/en/door/) | [角色與時序](docs/door/scene.js) · [English scene](docs/en/door/scene.js) · [Dual windows](docs/door/pair.js) · [Web Audio](docs/door/foley.js) |

## 本機試看 · Run locally

Use Node.js 20 or later. No packages or keys are required. From the repository root run the following commands, then open the local address printed in your terminal.

```sh
node build.mjs --check
node serve.mjs
```

兩個人合演時，使用同一台電腦並允許本站開啟第二扇視窗。想在手機單獨試試，可以選一個角色，也能只看固定剪輯。對白用字幕呈現，聲音由瀏覽器合成。

For two players, allow a second window on the same computer. Solo play and a fixed cut are available too. Dialogue is written on screen and the browser synthesizes the sound effects.

## 編輯 · Edit

- [catalog.json](catalog.json) holds the studio description and three independent lists, `works`, `lab` and `journal`. Each entry has a slug and six strings per language (title, type, summary, instructions, link label, medium). Leave instructions and medium empty when they do not apply.
- Each entry can use a pair of templates under [pages](pages/) with a `<!--locale-->` marker, or name a bilingual article file like [article.json](article.json). List media in `art` and other assets in `assets`. The optional `related` link appears only while its target is published. The four lowest positive `featured` numbers appear on the home page.
- 在目錄裡各自增減作品、研究與手記。沒有內容的欄目會自動收起。沒有圖片或延伸閱讀也能刊出。移除項目時先備份，再清掉不再使用的頁面與素材。建置程式會攔下多餘的發行檔，不會代為刪除。另核對本站及組織介紹裡的相關連結。
- Edit the catalogue, templates or [generator](build.mjs), then run `node build.mjs` and `node build.mjs --check`. Check the generated HTML in `docs/` alongside its sources. The illustrations, JavaScript and CSS in that directory are served directly.
- 兩語入口共用目錄，語言連結回到同一頁。改作品需同時核對兩側的演出與聲音。網站從 main 分支的 docs 目錄發布。新增或撤回作品時，也要檢查舊連結和仍在發行的檔案。
- The illustrations and story were created with generative AI assistance. The studio name, artwork and story are distinct from the implementation. Please ask before reusing them.

[技術問題與建議 · Report a problem](https://github.com/midstep/midstep.github.io/issues)　請提供頁面、裝置和重現步驟。Please omit personal information and private files.
