# 半步工作室 · Midstep Studio

[官網](https://midstep.github.io/) · [English](https://midstep.github.io/en/) · [作品](https://midstep.github.io/works/) · [研究](https://midstep.github.io/lab/) · [手記](https://midstep.github.io/journal/)

這裡放半步的網站、可在瀏覽器演出的作品，以及從作品拆出來的實驗。想先讀一小段程式，可以從 [wave.js](docs/wave.js) 開始。它把畫面上的兩個點換算成水面距離，讓你預測哪一點會先碰到波峰。

This repository contains the bilingual studio site, browser pieces and interactive studies. Start with [wave.js](docs/wave.js) to see how two equally distant points on screen can meet a ripple at different times.

| 看作品或實驗 · Try it | 找實作 · Read the code |
| --- | --- |
| [水岸](https://midstep.github.io/shore/) · [Shore](https://midstep.github.io/en/shore/) | [倒影取樣 · Reflection sampling](docs/shore/estuary.js) |
| [波峰先碰到哪裡？](https://midstep.github.io/lab/waves/) · [Ripple timing](https://midstep.github.io/en/lab/waves/) | [計算與試演 · Interactive diagram](docs/wave.js) |
| [開一下](https://midstep.github.io/door/) · [Can You Get That?](https://midstep.github.io/en/door/) | [角色與時序](docs/door/scene.js) · [English scene](docs/en/door/scene.js) · [Dual windows](docs/door/pair.js) · [Web Audio](docs/door/foley.js) |

## 本機試看 · Run locally

Use Node.js 20 or later. No packages or keys are required. From the repository root run the following commands, then open the local address printed in your terminal.

```sh
node build.mjs --check
node serve.mjs
```

兩個人合演時，使用同一台電腦並允許本站開啟第二扇視窗。想在手機單獨試試，可以選一個角色，也能只看固定剪輯。對白用字幕呈現，聲音由瀏覽器合成。

For two players, allow a second window on the same computer. Solo play and a fixed cut are available too. Dialogue is written on screen and the browser synthesizes the sound effects.

## 編輯 · Edit

- [catalog.json](catalog.json) holds the studio text and bilingual catalogue. [article.json](article.json) contains the essay in both languages. Each work has its own files and a pair of entry templates in [pages](pages/).
- Edit the catalogue, templates or [generator](build.mjs), then run `node build.mjs` and `node build.mjs --check`. Check the generated HTML in `docs/` alongside its sources. The illustrations, JavaScript and CSS in that directory are served directly.
- 兩語入口共用目錄，語言連結回到同一頁。改作品需同時核對兩側的演出與聲音。網站從 main 分支的 docs 目錄發布。新增或撤回作品時，也要檢查舊連結和仍在發行的檔案。
- The illustrations and story were created with generative AI assistance. The studio name, artwork and story are distinct from the implementation. Please ask before reusing them.

[技術問題與建議 · Report a problem](https://github.com/midstep/midstep.github.io/issues)　請提供頁面、裝置和重現步驟。Please omit personal information and private files.
