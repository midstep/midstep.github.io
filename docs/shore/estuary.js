// Midstep Studio · Shore. The cut-outs in the bird and its reflection let the water show through.
(() => {
  'use strict'
  const canvas = document.querySelector('canvas')
  const control = document.querySelector('button')
  const still = matchMedia('(prefers-reduced-motion: reduce)')
  const english = document.documentElement.lang === 'en'
  if (english) {
    document.documentElement.lang = 'en'
    document.title = 'Shore · Midstep Studio'
    const home = document.querySelector('header a')
    home.href = '../'
    home.setAttribute('aria-label', 'Back to Midstep Studio')
    document.querySelector('small').textContent = 'By Midstep Studio with AI assistance'
    canvas.setAttribute('aria-label', 'A bird stands in the shallows, one foot raised. Tap the water or press Space to ripple its reflection.')
    document.querySelector('nav').setAttribute('aria-label', 'Animation controls')
  }
  const ink = '#222a3b'
  const bird = new Path2D(
    'M54 79H63L50 100H62V106H37Z M76 77L93 95L107 89L110 95L91 103L69 82Z ' +
    'M29 23L66 14C77 -4 105 0 104 23L102 44Q100 83 63 86C49 87 38 82 31 74L0 79L34 49Q45 40 70 39L77 29Z' +
    'M28 65Q44 45 81 46Q56 64 28 65ZM76 18a5 5 0 1 0 10 0a5 5 0 1 0 -10 0Z')
  const TAU = Math.PI * 2
  const layer = () => document.createElement('canvas')
  const painting = layer(), mirror = layer()
  const ctx = canvas.getContext('2d', {alpha:false})
  const g = painting.getContext('2d', {alpha:false})
  let W,H,u,dpr,horizon,x,y,size,light,portrait
  let shores, seed, flecks, waves = [], elapsed = 0, previous, nextDrop, frame
  let paused = still.matches
  function rnd() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const range = (a,b) => a+(b-a)*rnd()
  function fade(top,bottom,colors) {
    const grad = g.createLinearGradient(0,top,0,bottom)
    colors.forEach((c,i) => grad.addColorStop(i/(colors.length-1),c))
    return grad
  }
  function dot(c,xx,yy,r,h,color) {
    c.fillStyle=color
    c.beginPath()
    c.ellipse(xx,yy,r,h,0,0,TAU)
    c.fill()
  }
  // Ragged tapers, a little drier at the far end.
  function stroke(xx,yy,length,depth,colour,tilt=0) {
    g.fillStyle=colour
    g.beginPath()
    g.moveTo(xx,yy)
    g.lineTo(xx+.18*length,yy-.48*depth+.18*tilt)
    g.lineTo(xx+.77*length,yy-.17*depth+.77*tilt)
    g.lineTo(xx+length,yy+tilt)
    g.lineTo(xx+.64*length,yy+.46*depth+.64*tilt)
    g.lineTo(xx+.21*length,yy+.21*depth+.21*tilt)
    g.fill()
  }
  // Piecewise silhouettes with ridges at several scales.
  function ridge(profile,colour,roughness,base) {
    g.fillStyle=colour
    g.beginPath()
    g.moveTo(0,base)
    let prev=profile[0], noise=0
    for (const end of profile.slice(1)) {
      for(let i=prev[0]*W; i<end[0]*W; i+=1.2){
        const p=(i/W-prev[0])/(end[0]-prev[0])
        noise=noise*.83+range(-1,1)
        const z=Math.sin(i*.038)+.55*Math.sin(i*.093)+.22*noise
        g.lineTo(i,Math.min(base,(prev[1]+(end[1]-prev[1])*p)*H+z*roughness))
      }
      prev=end
    }
    g.lineTo(W,base)
    g.fill()
  }
  function sky() {
    g.fillStyle=fade(0,horizon,['#c7d8df','#f7eee0','#ffddb5'])
    g.fillRect(0,0,W,H)
    const r=.052*u, cy=horizon-.099*H
    const haze=g.createRadialGradient(light,cy,0,light,cy,u*.46)
    haze.addColorStop(0,'#fff7d8')
    haze.addColorStop(.28,'#ffe6cc9c')
    haze.addColorStop(1,'#fff0d100')
    g.fillStyle=haze
    g.fillRect(0,0,W,horizon)
    dot(g,light,cy,r,r,'#ff835b')
    for(let k=0;k<120;k++) {
      const l=range(-.3,1)*W, top=range(.15,.34)*H
      stroke(l,top,rnd()**2*.39*W+6,range(.4,4),k%3?'#fffaf15f':'#fff5e990',-rnd()*2)
    }
    ridge([[0,.227],[.054,.245],[.145,.293],[.216,.305],[.322,.345],[.46,.36],
      [.58,.316],[.61,.318],[.673,.282],[.718,.279],[.75,.29],[.85,.24],[.92,.235],[1,.2]],
      fade(.2*H,horizon,['#92acc2','#ecd7c5']),.0017*u,horizon)
    ridge([[0,.263],[.076,.282],[.097,.279],[.168,.32],[.22,.324],[.4,.363],
      [.49,.367],[.61,.335],[.666,.306],[.7,.309],[.79,.282],[.853,.29],[.952,.24],[1,.235]],
      fade(.25*H,horizon,['#668ba2','#becbd0']),.0013*u,horizon)
    ridge([[0,.304],[.06,.317],[.093,.337],[.158,.349],[.28,.36],[.56,.365],[.69,.345],
      [.76,.337],[.83,.316],[.925,.293],[.962,.286],[1,.262]],'#53778b',.0014*u,horizon)
    for(let i=0;i<82;i++) {
      const j=range(-.2,1)*W
      stroke(j,horizon-range(-.001,.026)*H,rnd()**2*.23*W,range(.38,2.9),'#ffedce88')
    }
  }
  function water() {
    g.fillStyle=fade(horizon,H,['#ffebc6','#fbd5b8','#e8dad0','#a1c6cb','#5595a4','#225975'])
    g.fillRect(0,horizon,W,H-horizon)
    const wash=g.createLinearGradient(0,0,W,0)
    for(const [p,c] of [[0,'#23708ba6'],[.24,'#99bbb022'],[light/W,'#fff6cf50'],[.69,'#deddd200'],[1,'#408198ab']])
      wash.addColorStop(p,c)
    g.fillStyle=wash
    g.fillRect(0,horizon,W,H)
    for(let i=0;i<2250;i++){
      const d=rnd()**1.3, j=range(-.25,1)*W, k=horizon+d*(H-horizon)
      const length=(.004+.16*rnd()**3)*W*(.3+1.3*d)
      stroke(j,k,length,(.6+6*d**2)*range(.1,1.6),
        i%5===0?'#fffcd687':i%3===0?'#fffff940':i%7===0?'#31557550':'#45788326',range(-1,1)*d*3)
    }
    flecks=[]
    for(let i=0;i<480;i++){
      const d=rnd()**1.5, k=horizon+d*(H-horizon)
      const j=light+(rnd()+rnd()+rnd()-1.5)*(.068+.22*d)*u
      const length=(.001+.057*rnd()**3)*u
      if(i%5===1) flecks.push([j,k,length*.42,range(.45,1.4),rnd()*TAU])
      else stroke(j-length/2,k,length,range(.5,2.8)+d*1.9,
        i%6===0?'#fc8b62bf':i%4?'#fff9d9e0':'#ffb578be')
    }
  }
  function banks() {
    shores=[]
    g.save()
    g.scale(W/1440,H/900)
    function sweep(colour,path) {
      g.fillStyle=colour
      const edge=new Path2D(path)
      g.fill(edge)
      if (colour!=='#f7b08d' && colour!=='#e38d74') {
        const bank=new Path2D()
        bank.addPath(edge,new DOMMatrix().scale(W/1440,H/900))
        shores.push(bank)
      }
    }
    sweep('#618796','M0 321Q40 322 72 328L296 330L211 333Q255 337 401 338Q192 349 0 348Z')
    sweep('#32637b','M1440 315Q1340 330 1100 331L948 337L1148 337L1105 340Q1219 344 1440 336Z')
    sweep('#3c7486','M0 374C310 414 519 382 575 432C501 417 338 444 208 451Q403 443 406 459C273 449 137 498 0 491Z')
    sweep('#23536c','M0 365C109 403 444 385 524 420C453 403 257 432 106 425L228 432Q116 448 0 439Z')
    sweep('#f1a177','M0 434Q121 442 240 428Q145 446 0 440Z')
    sweep('#6494a0','M1440 374C1378 395 1071 374 897 417Q948 414 1017 415C1135 416 1395 456 1440 428Z')
    sweep('#254c64','M1440 370C1352 394 1100 373 955 411C1106 388 1326 432 1440 409Z')
    sweep('#487c8a','M1440 419Q1355 444 1166 440C1230 450 1366 466 1440 457Z')
    sweep('#f7b08d','M0 638C154 563 390 581 503 520C441 578 130 593 0 664Z')
    sweep('#2e6680','M0 544Q105 528 200 530C42 560 331 554 468 541C318 582 135 562 0 650Z')
    sweep('#193c56','M0 549Q51 554 160 559Q268 559 351 555C205 590 127 580 0 639Z')
    sweep('#215371','M1440 688Q1342 766 860 816C1064 806 1213 814 1314 798C1195 854 738 833 593 900L1440 900Z')
    sweep('#152f47','M1440 722C1333 773 1202 791 994 807Q1203 798 1277 809C1168 856 871 838 757 900L1440 900Z')
    sweep('#16344b','M0 743C115 741 269 777 320 772C162 781 43 762 0 794Z')
    sweep('#e38d74','M935 803C1067 783 1216 785 1297 748C1232 783 1085 784 935 803Z')
    for(let i=0;i<380;i++){
      const a=range(0,1439), b=range(319,900)
      stroke(a,b,range(2,76),range(.3,2.5),i%2?'#faf4de70':'#19435a40')
    }
    g.restore()
  }
  function reeds() {
    // Lean the blades differently on each bank.
    const tuft=(xx,yy,height,count,color)=>{
      g.save()
      g.translate(xx,yy)
      g.fillStyle=color
      for(let i=0;i<count;i++) {
        const dx=range(-.3,.28)*height
        const h=range(.22,1)*height
        const bend=range(-.8,.35)*h
        const weight=range(.01,.05)*height
        g.beginPath()
        g.moveTo(dx,2)
        g.quadraticCurveTo(dx+.33*bend,-.73*h,dx+bend,-h)
        g.quadraticCurveTo(dx+.29*bend+weight,-.7*h,dx+weight,1)
        g.fill()
        if(i%8===0) {
          g.save()
          g.translate(dx+bend,-h)
          g.rotate(Math.atan2(bend*.66,h*.27))
          dot(g,0,-h*.065,weight*.45,h*.085,color)
          g.restore()
        }
      }
      g.restore()
    }
    for(let i=0;i<54;i++){
      const j=rnd()**2*.106
      tuft(j*W,(.62+j*.115)*H,(.013+.077*rnd()**2)*u*(1-4.5*j),13,'#193d54')
    }
    for(let i=0;i<85;i++){
      const j=rnd()**2*.18, k=(.911+.089*rnd()+j*.3)*H
      tuft((1-j)*W,k,(.012+.22*rnd()**2)*u*(1-4.55*j),12,i%5?'#152f47':'#335872')
    }
  }
  function printGrain() {
    const tile=layer()
    tile.width=tile.height=256
    const t=tile.getContext('2d'), mask=t.createImageData(256,256)
    for(let i=0;i<mask.data.length;i+=4){
      const n=rnd()>.49?255:0
      mask.data[i]=mask.data[i+1]=mask.data[i+2]=n
      mask.data[i+3]=Math.floor(rnd()**2*18)
    }
    t.putImageData(mask,0,0)
    g.save()
    g.resetTransform()
    g.fillStyle=g.createPattern(tile,'repeat')
    g.fillRect(0,0,painting.width,painting.height)
    g.restore()
  }
  function print() {
    W=canvas.clientWidth
    H=canvas.clientHeight
    if(!W || !H)return
    dpr=Math.min(devicePixelRatio||1,2,Math.sqrt(4200000/(W*H)))
    painting.width=canvas.width=Math.round(W*dpr)
    painting.height=canvas.height=Math.round(H*dpr)
    g.setTransform(dpr,0,0,dpr,0,0)
    ctx.setTransform(dpr,0,0,dpr,0,0)
    u=Math.min(W*1.35,H)
    portrait=W/H<.91
    horizon=.356*H
    light=(portrait?.34:.396)*W
    x=(portrait?.648:.693)*W
    y=(portrait?.619:.64)*H
    size=u*(portrait?.219:.165)
    seed=1187
    sky()
    water()
    banks()
    reeds()
    for(let i=0;i<160;i++){
      const r=range(-1.4,1.4), z=rnd()
      stroke(x+size*r,y+size*z*.028,range(.01,.38)*size,
        range(.3,1.55),i%3?'#fff9e1ca':'#35516e91')
    }
    dot(g,x-size*.046,y,size*.34,size*.009,ink)
    g.save()
    g.translate(x-size/2,y-106*size/110)
    g.scale(size/110,size/110)
    g.fillStyle=ink
    g.fill(bird,'evenodd')
    g.restore()
    printGrain()
    mirror.width=Math.min(232,Math.ceil(size*dpr))
    mirror.height=Math.ceil(mirror.width*.76)
    const m=mirror.getContext('2d')
    m.setTransform(mirror.width/110,0,0,-mirror.height/106,0,mirror.height)
    m.fillStyle='#1b354d'
    m.fill(bird,'evenodd')
    prepareMirror(m)
    waves=[]
    nextDrop=elapsed+6
    waves.push({a:x-.84*size,b:y+.18*size,start:elapsed-1.08})
    paint()
  }
  // Cache the distance to a splash in the water plane. A projected
  // circle travels more slowly up the screen than across it.
  const stamp = layer()
  const stampPen = stamp.getContext('2d')
  let opacity, wet
  function prepareMirror(m) {
    stamp.width=mirror.width
    stamp.height=mirror.height
    wet=stampPen.createImageData(stamp.width,stamp.height)
    opacity=m.getImageData(0,0,stamp.width,stamp.height).data
    for(let k=0;k<wet.data.length;k+=4){
      wet.data[k]=27
      wet.data[k+1]=53
      wet.data[k+2]=77
    }
  }
  function reflect() {
    const width=stamp.width, height=stamp.height
    const pattern=new Float32Array(160)
    const radii=[]
    for(const w of waves){
      if(!w.distance){
        w.distance=new Uint16Array(width*height)
        for(let row=0;row<height;row++) {
          const b=((y-w.b)/size+.76*row/height)/.23
          for(let col=0;col<width;col++) {
            const a=(x-w.a)/size+col/width-.5
            w.distance[row*width+col]=Math.min(60000,Math.round(Math.sqrt(a*a+b*b)*160))
          }
        }
      }
      radii.push(Math.round((elapsed-w.start)*.61*160))
    }
    for(let k=0;k<160;k++){
      const phase=(k-80)/160
      pattern[k]=Math.cos(phase*31)*Math.exp(-21*phase*phase)
    }
    for(let row=0;row<height;row++){
      const f=row/height
      const shift=(.003+.014*f)*(Math.sin(f*31-elapsed*1.3)+.57*Math.cos(f*89+elapsed)+.34*Math.sin(f*259-elapsed*2))
      const fade=.83-.59*f-.117*Math.sin(f*43+elapsed)
      for(let col=0;col<width;col++){
        const k=row*width+col
        let offset=shift, lift=0
        for(let i=0;i<waves.length;i++){
          const j=waves[i].distance[k]-radii[i]+80
          if(j>=0 && j<152) {
            const amplitude=.081/(1+radii[i]*.003)
            offset+=pattern[j]*amplitude
            lift+=pattern[j+8]*amplitude
          }
        }
        const a=Math.round(col+offset*width)
        const b=Math.round(row+lift*height)
        wet.data[k*4+3]=a<0||a>=width||b<0||b>=height?0:opacity[(b*width+a)*4+3]*fade
      }
    }
    stampPen.putImageData(wet,0,0)
    ctx.drawImage(stamp,x-size*.5,y,size,size*.76)
  }
  function ripples() {
    for(const w of waves){
      const age=elapsed-w.start
      for(let i=0;i<4;i++){
        const t=age-i*.32
        if(t<=0)continue
        const r=t*size*.61
        ctx.lineWidth=u*.0016/(i*.38+1)
        ctx.globalAlpha=.96*(1-age/5.8)**2/(1+i*.42)
        for(const side of [-1,1]) {
          ctx.strokeStyle=side===1?'#fff7dc':'#285a73'
          ctx.beginPath()
          ctx.ellipse(w.a,w.b,r,r*.23,0,side===1?.12:Math.PI+.19,side===1?Math.PI-.18:TAU-.11)
          ctx.stroke()
        }
      }
      if(age<.46){
        const t=age/.46, rad=2.1*u/900
        ctx.globalAlpha=1-t*t
        dot(ctx,w.a,w.b-size*.27*t*(1-t),rad,rad*1.2,'#fffce6')
      }
      ctx.globalAlpha=1
    }
  }
  function paint(){
    ctx.drawImage(painting,0,0,W,H)
    for(const [xx,yy,r,h,p] of flecks){
      ctx.globalAlpha=.54+.46*Math.cos(p+elapsed*2.4)
      dot(ctx,xx+Math.sin(elapsed+p)*4,yy,r,h,'#fffde5')
    }
    ctx.globalAlpha=1
    reflect()
    ctx.save()
    ctx.beginPath()
    ctx.rect(0,horizon,W,H-horizon)
    ctx.clip()
    for(const bank of shores) {
      const waterline=new Path2D(bank)
      waterline.rect(0,0,W,H)
      ctx.clip(waterline,'evenodd')
    }
    ripples()
    ctx.restore()
  }
  function tick(now){
    frame=requestAnimationFrame(tick)
    if(now-previous<39)return
    elapsed+=Math.min(.1,(now-previous)/1000)
    previous=now
    waves=waves.filter(w=>elapsed-w.start<5.8)
    if(elapsed>=nextDrop)drop(x-size*.84,y+size*.18)
    paint()
  }
  function drop(a,b){
    waves=waves.slice(-5)
    waves.push({a,b,start:elapsed-(paused?1.8:0)})
    nextDrop=elapsed+8.5
    if(paused){waves=waves.slice(-1);paint()}
  }
  function run(){
    cancelAnimationFrame(frame)
    const names=english?['Pause animation','Play animation']:['暫停動畫','播放動畫']
    control.setAttribute('aria-label',names[+paused])
    control.title=names[+paused]
    control.classList.toggle('paused',paused)
    previous=performance.now()
    if(!paused&&!document.hidden)frame=requestAnimationFrame(tick)
  }
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0 || e.clientY<=horizon)return
    if(!shores.some(path=>ctx.isPointInPath(path,e.clientX*dpr,e.clientY*dpr)))drop(e.clientX,e.clientY)
  })
  canvas.addEventListener('keydown',e=>{
    if(!e.repeat && (e.code==='Space'||e.key==='Enter')){
      e.preventDefault()
      drop(x-size*.84,y+size*.18)
    }
  })
  control.onclick=()=>{paused=!paused;run()}
  still.addEventListener('change',()=>{paused=still.matches;run()})
  document.addEventListener('visibilitychange',run)
  let resize
  window.addEventListener('resize',()=>{
    cancelAnimationFrame(resize)
    resize=requestAnimationFrame(print)
  })
  print()
  control.hidden=false
  run()
})()
