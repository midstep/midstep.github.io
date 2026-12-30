(() => {
  'use strict'
  const en = document.documentElement.lang.toLowerCase().startsWith('en')
  const text = (english, chinese) => en ? english : chinese
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const ink = '#192e3b', paper = '#f8f5eb', teal = '#126961', orange = '#c84018'
  const width = 2.1, height = 1.3, speed = .61, lifetime = 5.8
  const origin = { x: .85, y: .45 }
  const points = [{ x: 1.25, y: .45 }, { x: .85, y: .85 }]
  const clamp = (v, high) => Math.min(high, Math.max(0, v))

  // A single ink silhouette, sampled in short horizontal strips for the reflection.
  function print(ctx) {
    ctx.fillStyle = '#b6dcd4'
    ctx.fillRect(0, 0, width, height)
    let seed = 17
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
    function stroke(x, y, length, depth, color) {
      ctx.fillStyle = color
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(x + .3 * length, y - .46 * depth)
      ctx.lineTo(x + length, y - .08 * depth)
      ctx.lineTo(x + .47 * length, y + .54 * depth)
      ctx.fill()
    }
    for (let i = 0; i < 900; i++) {
      const y = random() * height
      const colors = y < .17 ? [paper, '#e4e8cf'] : ['#87beb6', '#deecda', '#98cdc5']
      stroke(random() * 2.6 - .5, y, .03 + .6 * random() ** 3, .003 + .022 * random(), colors[i % colors.length])
    }
    const bird = new Path2D('M.45 .21 Q.67 .20 .76 .19 L.91 .12 L.998 .12 L.94 .22 Q1.13 .17 1.4 .27 L1.68 .19 L1.53 .39 Q1.26 .64 1.04 .65 Q.95 .69 .96 .84 Q.95 .99 .81 1 Q.72 1 .69 .91 L.40 .85 L.71 .82 Q.79 .74 .78 .63 Q.60 .55 .54 .37 Z M.75 .89 a.023 .023 0 1 0 .046 0 a.023 .023 0 1 0 -.046 0 Z M.67 .37 Q1 .48 1.35 .33 Q1.13 .56 .67 .37 Z')
    ctx.fillStyle = ink
    for (let row = 0; row < 100; row++) {
      const y = row * .011
      ctx.save()
      ctx.beginPath()
      ctx.rect(0, y, width, .012)
      ctx.clip()
      ctx.translate(.011 * Math.sin(19 * y) + .035 * random(), 0)
      ctx.globalAlpha = 1 - .34 * y
      ctx.fill(bird, 'evenodd')
      ctx.restore()
    }
    for (let i = 0; i < 170; i++) {
      stroke(2.4 * random() - .2, random() * height, .02 + .39 * random() ** 2, .003 + .009 * random(), i % 3 ? '#f8f5ebbe' : '#22636395')
    }
  }

  function mount(host) {
    const root = host.attachShadow({ mode: 'open' })
    root.innerHTML = `
      <style>
        :host { display:block; color:${ink}; background:${paper}; font: 1rem/1.55 system-ui,sans-serif; }
        canvas { width:100%; display:block; aspect-ratio:21/13; cursor:crosshair; touch-action:none; }
        :focus-visible { outline:3px solid ${orange}; outline-offset:3px; }
        p { margin:.5em 0; }
        .controls, label, .results { display:flex; align-items:center; gap:.65em; }
        .controls { flex-wrap:wrap; padding-top:.55em; }
        label { flex:1 1 15em; }
        input { margin:0; accent-color:${teal}; flex:1; min-width:3em; height:2.5em; }
        button { border:0; color:${paper}; background:${ink}; padding:.55em .8em; font:inherit; cursor:pointer; }
        button + button { background:transparent; color:${ink}; text-decoration:underline; text-underline-offset:.25em; }
        output, b { font-variant-numeric:tabular-nums; }
        .results { align-items:baseline; gap:.5em 1.5em; flex-wrap:wrap; margin-top:.7em; }
        .results span { display:flex; align-items:baseline; gap:.45em; }
        b { font-size:1.3em; }
        .a { color:${orange}; }
        .b { color:${teal}; }
        .hint { font-size:.92em; }
      </style>
      <p class="hint">${text('A marker fills when the orange crest reaches it. Tap, drag or use the arrow keys on the water to move the splash. Home resets its position.', '橘色波峰碰到標記時，標記會填色。點一下、拖曳水面或用方向鍵移動落點，按 Home 回到原位。')}</p>
      <canvas tabindex="0" role="group" aria-label="${text('Water surface. Arrow keys move the splash. Home resets its position.', '水面。方向鍵移動落點，Home 回到原位。')}"></canvas>
      <div class="controls">
        <button type="button"></button>
        <button type="button">${text('Replay', '重播')}</button>
        <label>${text('Height ÷ width', '高度 ÷ 寬度')} <input type="range" min=".12" max="1" step=".01" value=".23"><output></output></label>
      </div>
      <label>${text('Time', '時間')} <input type="range" min="0" step=".01"><output></output></label>
      <div class="results" role="status"></div>`
    const canvas = root.querySelector('canvas')
    const ctx = canvas.getContext('2d')
    const background = document.createElement('canvas')
    const [play, replay] = root.querySelectorAll('button')
    const [ratio, clock] = root.querySelectorAll('input')
    const [shape, time] = root.querySelectorAll('output')
    const results = root.querySelector('.results')
    let splash = origin, arrivals, end, scale, frame, previous, running = false
    let elapsed = .4 / speed
    const seconds = t => t.toFixed(2) + (en ? ' s' : ' 秒')

    function measure() {
      const h = Number(ratio.value)
      shape.textContent = h.toFixed(2)
      arrivals = points.map(p => Math.hypot(p.x - splash.x, (p.y - splash.y) / h) / speed)
      end = Math.min(lifetime, Math.ceil(Math.max(...arrivals) * 100 + 25) / 100)
      clock.max = end
      const [a, b] = arrivals
      const order = Math.min(a, b) >= lifetime ? text('Neither reached', '兩點皆未抵達')
        : a.toFixed(2) === b.toFixed(2) && Math.max(a, b) < lifetime ? text('Same time', '同時抵達')
        : a < b ? text('A first', 'A 先到') : text('B first', 'B 先到')
      const label = t => t >= lifetime ? text('Fades first', '波紋先消失') : seconds(t)
      results.innerHTML = `<span class="a">A <b>${label(a)}</b></span><span class="b">B <b>${label(b)}</b></span><strong>${order}</strong>`
    }

    function draw() {
      clock.value = elapsed
      time.textContent = seconds(elapsed)
      ctx.drawImage(background, 0, 0)
      ctx.save()
      ctx.scale(scale, scale)
      const radius = speed * elapsed
      const h = Number(ratio.value)
      if (elapsed < lifetime) {
        for (let i = 3; i >= 0; i--) {
          const r = radius - i * .32 * speed
          if (r <= 0) continue
          ctx.beginPath()
          ctx.ellipse(splash.x, splash.y, r, r * h, 0, 0, Math.PI * 2)
          ctx.strokeStyle = paper
          ctx.lineWidth = (i ? 1.6 : 5) * devicePixelRatio / scale
          ctx.stroke()
          if (!i) {
            ctx.strokeStyle = orange
          ctx.lineWidth = 2 * devicePixelRatio / scale
            ctx.stroke()
          }
        }
      }
      ctx.restore()
      const d = devicePixelRatio
      function mark(p, r, color, filled) {
        ctx.beginPath()
        ctx.arc(p.x * scale, p.y * scale, r * d, 0, Math.PI * 2)
        ctx.fillStyle = filled ? color : paper
        ctx.fill()
        ctx.strokeStyle = filled ? paper : color
        ctx.lineWidth = 2 * d
        ctx.stroke()
      }
      mark(splash, 6, ink, true)
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.font = 'bold ' + 15 * d + 'px system-ui'
      points.forEach((p, i) => {
        const color = i ? teal : orange
        const hit = arrivals[i] < lifetime && elapsed >= arrivals[i]
        mark(p, 13, color, hit)
        ctx.fillStyle = hit ? paper : color
        ctx.fillText(i ? 'B' : 'A', p.x * scale, p.y * scale)
      })
    }
    function resize() {
      scale = canvas.clientWidth * devicePixelRatio / width
      if (!scale) return
      background.width = canvas.width = Math.round(width * scale)
      background.height = canvas.height = Math.round(height * scale)
      const pen = background.getContext('2d')
      pen.scale(scale, scale)
      print(pen)
      draw()
    }
    function tick(now) {
      elapsed = Math.min(end, elapsed + Math.max(0, now - previous) / 1000)
      previous = now
      draw()
      if (elapsed >= end) run(false)
      else frame = requestAnimationFrame(tick)
    }
    function run(active) {
      cancelAnimationFrame(frame)
      running = active
      play.textContent = active ? text('Pause', '暫停') : text('Play', '播放')
      if (active) {
        if (elapsed >= end) elapsed = 0
        previous = performance.now()
        frame = requestAnimationFrame(tick)
      }
      draw()
    }
    function move(x, y) {
      splash = { x: clamp(x, width), y: clamp(y, height) }
      measure()
      elapsed = motion.matches ? Math.min(end, Math.min(...arrivals)) : 0
      run(!motion.matches)
    }
    const place = e => {
      const rect = canvas.getBoundingClientRect()
      move(width * (e.clientX - rect.left) / rect.width, height * (e.clientY - rect.top) / rect.height)
    }
    canvas.onpointerdown = e => {
      if (e.button !== 0 || !e.isPrimary) return
      canvas.setPointerCapture(e.pointerId)
      place(e)
    }
    canvas.onpointermove = e => {
      if (canvas.hasPointerCapture(e.pointerId)) place(e)
    }
    canvas.onkeydown = e => {
      const directions = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }
      const step = directions[e.key]
      if (!step && e.key !== 'Home') return
      e.preventDefault()
      if (step) move(splash.x + .05 * step[0], splash.y + .05 * step[1])
      else move(origin.x, origin.y)
    }
    play.onclick = () => run(!running)
    replay.onclick = () => { elapsed = 0; run(true) }
    ratio.oninput = () => {
      measure()
      elapsed = Math.min(elapsed, end)
      draw()
    }
    clock.oninput = () => { elapsed = Number(clock.value); run(false) }
    motion.addEventListener('change', () => { if (motion.matches) run(false) })
    document.addEventListener('visibilitychange', () => { if (document.hidden) run(false) })
    measure()
    resize()
    run(false)
    new ResizeObserver(resize).observe(canvas)
  }
  document.querySelectorAll('[data-wave]').forEach(mount)
})()
