# 半步工作室 · Midstep Studio

[看水面](https://midstep.github.io/)　·　[Open the page](https://midstep.github.io/)

在鳥的腳邊點一下。也可以用 Tab 選到畫面，按空白鍵。右上角能暫停，在減少動態效果的裝置上，畫面一開始就會停住。

Tap the water near the bird, or focus the picture with Tab and press Space. The control at the top right pauses the scene. With reduced motion enabled it starts still.

## 倒影 · Reflection

鳥和倒影共用一條向量路徑。岸、山和水面先畫一次。倒影另畫在一小塊透明畫布上，翻轉後壓短到原高的 76%。水波經過時，從這張底圖偏移取樣。每幀都讀同一張底圖，波紋過去後，眼睛和翅膀間的空隙便能回復原樣。

The bird and its reflection share a path. The reflection is flipped and compressed into a small buffer. Each frame samples that same image, so distortion never accumulates. In [estuary.js](docs/estuary.js), try changing the vertical scale `0.23` in both `reflect` and `ripples` to `1`. A circular wave will replace the foreshortened ellipse.

在 [estuary.js](docs/estuary.js) 試著把 `reflect` 和 `ripples` 裡控制波紋高度的 `.23` 都改成 `1`。再點一次，從側面看的橢圓水波就會變成從正上方看的圓。

下載後直接開啟 `docs/index.html`。無須安裝套件。可在根目錄執行 `node check.mjs` 核對檔案和靜態引用。

Open `docs/index.html` offline. There is no build step. Run `node check.mjs` at the repository root to verify the files and static references.
