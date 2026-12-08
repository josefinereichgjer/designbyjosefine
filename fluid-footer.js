/*
  Fluid wordmark footer.
  A big inflated "Josefine" at the bottom of every page. Hovering it (or tapping
  on a phone) grows a ball of navy ink from the entry point until the whole
  name is filled, with the same wobbly edge as the page transition.

  Include once per page, just before </body>:
    <script src="./fluid-footer.js" defer></script>
  If the page has a .site-footer it is enhanced in place; otherwise a standard
  footer is created. WebGL is required for the effect; without it (or if
  anything fails) the wordmark is drawn as plain, static, light-grey text.
*/
(function () {
  'use strict';

  var WORD = 'Josefine';
  var INK = [0.22, 0.30, 0.58];          // ink colour: a muted, greyish blue
  var FONT_FAMILY = 'FW Averia';
  var FONT_WEIGHT = (window.FW_WEIGHT || 400);
  var FONT_STACK = FONT_WEIGHT + ' {S}px "FW Averia", "Averia Serif Libre", Georgia, serif';
  var TRACK = -0.05;                       // letter spacing in em (negative = tighter)
  var CHUB = 0.04;                        // extra stroke around each glyph in em (fattens the letters)
  var METAL = 0.4;                        // 0 = soft gel, 1 = full chrome
  var SIM_W = 448;                        // simulation width in cells
  var DYE_FADE = 0.993;                   // per frame
  var VEL_FADE = 0.975;                   // per frame
  var STEP = 3.5;                         // max advection distance in cells per frame

  var EMAIL = 'josefinegjertsen@gmail.com';
  function icon(paths) { return '<svg class="fw-ico" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + paths + '</svg>'; }
  var ICO_LI = icon('<rect x="2" y="2" width="20" height="20" rx="4"/><path d="M7 10v7M7 7v.01M12 10v7m0-5a3 3 0 0 1 6 0v5"/>');
  var ICO_FB = icon('<path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/>');
  var ICO_MAIL = icon('<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m2 7 10 7 10-7"/>');
  var FOOTER_HTML =
    '<div class="fw-top"><div class="fw-slot"></div></div>' +
    '<div class="fw-cols">' +
      '<div class="fw-col"><p class="fw-label">Følg</p>' +
        '<a href="https://www.linkedin.com/in/josefine-reichelt-gjertsen-34ab8926b/" target="_blank" rel="noopener">' + ICO_LI + 'LinkedIn</a>' +
        '<a href="https://www.facebook.com/josefine.gjertsen" target="_blank" rel="noopener">' + ICO_FB + 'Facebook</a>' +
        '<a href="mailto:' + EMAIL + '">' + ICO_MAIL + 'E-post</a></div>' +
      '<div class="fw-col fw-col--right"><p class="fw-label">Utforsk</p>' +
        '<a href="./index.html">Arbeider</a>' +
        '<a href="./about.html">Om meg</a></div>' +
    '</div>' +
    '<p class="fw-copy">&copy; 2026 Josefine Reichelt Gjertsen</p>';

  var BASE = (function () { var c = document.currentScript; return c ? c.src.replace(/fluid-footer\.js.*$/, '') : './'; })();
  var CSS =
    '@font-face{font-family:"FW Averia";font-style:normal;font-weight:400;font-display:swap;src:url("' + BASE + 'assets/fonts/averia-roman-regular.woff2") format("woff2")}' +
    '.site-footer.fw-footer{flex-direction:column;align-items:stretch;justify-content:flex-start;gap:clamp(14px,2vw,26px);padding-top:56px;padding-bottom:22px}' +
    '.site-footer.fw-footer>*{width:100%;max-width:820px;margin-left:auto;margin-right:auto}' +
    '.site-footer.fw-footer .site-footer__links{order:1;justify-content:flex-start;gap:8px;flex-wrap:wrap}' +
    '.site-footer.fw-footer .site-footer__link{display:inline-flex;align-items:center;justify-content:center;gap:8px;width:44px;height:44px;padding:0;border:1px solid rgba(0,0,0,.13);border-radius:999px;color:#222;text-decoration:none;font-family:var(--font-ui,inherit);font-size:15px;line-height:1;transition:background .2s,border-color .2s}' +
    '.site-footer.fw-footer .site-footer__link.fw-pill--label{width:auto;padding:0 18px 0 16px}' +
    '.site-footer.fw-footer .site-footer__link:hover{outline:none;background:rgba(0,0,0,.04);border-color:rgba(0,0,0,.28);color:#111}' +
    '.site-footer.fw-footer .site-footer__link:focus-visible{outline:2px solid #111;outline-offset:3px}' +
    '.site-footer.fw-footer .fw-wordmark{order:2}' +
    '.site-footer.fw-footer .site-footer__copy{order:3;text-align:center;font-size:12px;opacity:.75}' +
    '.fw-wordmark{position:relative;width:100%;line-height:0;user-select:none;-webkit-user-select:none}' +
    '.site-footer.fw-full{display:block;background:transparent;border-top:0;margin-top:0;padding:clamp(48px,6vw,96px) clamp(20px,3.3vw,80px) 28px}' +
    '.fw-full .fw-top{display:flex;align-items:center;justify-content:space-between;gap:24px;padding-bottom:clamp(24px,3vw,44px);border-bottom:1px solid rgba(0,0,0,.2)}' +
    '.fw-full .fw-slot{width:min(62%,760px)}' +
    '.fw-full .fw-wordmark{transform:translateX(-3.5%)}' +
    '.fw-full .fw-cols{display:flex;justify-content:space-between;gap:40px;padding-top:clamp(28px,3vw,48px)}' +
    '.fw-full .fw-label{margin:0 0 20px;font-family:var(--font-ui,sans-serif);font-size:13px;line-height:1;color:#666}' +
    '.fw-full .fw-col a{display:block;width:fit-content;margin:0 0 14px;font-family:var(--font-ui,sans-serif);font-size:clamp(20px,1.9vw,30px);line-height:1.15;color:#1a1a1a;text-decoration:none;transition:opacity .2s}' +
    '.fw-full .fw-col a:hover{opacity:.55}' +
    '.fw-full .fw-col a{display:flex;align-items:center;gap:.5em}.fw-full .fw-ico{width:.85em;height:.85em;flex:none}' +
    '.fw-full .fw-col a:focus-visible{outline:2px solid #111;outline-offset:3px}' +
    '.fw-full .fw-col--right{min-width:140px}' +
    '.fw-full .fw-copy{margin:clamp(40px,6vw,90px) 0 0;font-family:var(--font-ui,sans-serif);font-size:12px;color:#777}' +
    '.site-footer.fw-full{overflow-x:clip}' +
    '@media (max-width:640px){.fw-full .fw-slot{width:100%}.fw-full .fw-wordmark{width:107%}.fw-full .fw-cols{gap:24px}}' +
    '.fw-wordmark canvas{display:block;width:100%;height:auto;touch-action:pan-y;-webkit-tap-highlight-color:transparent}' +
    '.fw-wordmark--static canvas{opacity:.9}';

  function ready(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
  }

  ready(function () {
    try { init(); } catch (e) { if (window.console) console.warn('fluid-footer:', e); }
  });

  function init() {
    var style = document.createElement('style');
    style.textContent = CSS;
    document.head.appendChild(style);

    var footer = document.querySelector('footer.site-footer'), slot;
    if (!footer) {
      footer = document.createElement('footer');
      footer.className = 'site-footer fw-full';
      footer.innerHTML = FOOTER_HTML;
      var anchor = document.querySelector('body > script');
      document.body.insertBefore(footer, anchor || null);
      slot = footer.querySelector('.fw-slot');
    } else {
      // replace the page's old footer with the same full footer everywhere
      footer.className = 'site-footer fw-full';
      footer.innerHTML = FOOTER_HTML;
      slot = footer.querySelector('.fw-slot');
    }

    blendBackground(footer);

    var wrap = document.createElement('div');
    wrap.className = 'fw-wordmark';
    wrap.setAttribute('aria-hidden', 'true');
    var canvas = document.createElement('canvas');
    wrap.appendChild(canvas);
    slot.appendChild(wrap);

    // Load the rounded font, then build. Never wait more than ~2.5 s.
    var started = false;
    var go = function () { if (started) return; started = true; start(wrap, canvas); };
    if (document.fonts && document.fonts.load) {
      document.fonts.load(FONT_WEIGHT + ' 100px "' + FONT_FAMILY + '"', WORD).then(go, go);
    } else go();
    setTimeout(go, 2500);
  }

  // Give the footer the background colour of the content just above it, so there is no visible seam.
  function blendBackground(footer) {
    function bgOf(el) {
      for (; el && el.nodeType === 1; el = el.parentElement) {
        var c = getComputedStyle(el).backgroundColor;
        if (c && c !== 'transparent' && !/rgba\([^)]*,\s*0\)$/.test(c)) return c;
      }
      return '';
    }
    function deepestLast(el) {
      // walk down into the last visible child to find the colour at the very bottom of the content
      var best = bgOf(el);
      while (el && el.lastElementChild) {
        el = el.lastElementChild;
        if (/^(SCRIPT|STYLE|TEMPLATE|LINK)$/.test(el.tagName)) { el = el.previousElementSibling; if (!el) break; }
        var r = el.getBoundingClientRect();
        if (r.height < 2) continue;
        if (r.width < document.documentElement.clientWidth * 0.9) continue; // ignore cards/labels: only full-width bands count
        var c = getComputedStyle(el).backgroundColor;
        if (c && c !== 'transparent' && !/rgba\([^)]*,\s*0\)$/.test(c)) best = c;
      }
      return best;
    }
    function skip(el) {
      if (/^(SCRIPT|STYLE|TEMPLATE|LINK|DIALOG)$/.test(el.tagName)) return true;
      var r = el.getBoundingClientRect(), pos = getComputedStyle(el).position;
      // toasts, popups and other floating or narrow things are not "the content above"
      return r.height < 2 || pos === 'fixed' || pos === 'absolute' || r.width < document.documentElement.clientWidth * 0.9;
    }
    var prev = footer.previousElementSibling;
    while (prev && skip(prev)) prev = prev.previousElementSibling;
    var c = prev ? deepestLast(prev) : '';
    footer.style.backgroundColor = c || bgOf(document.body) || '';
  }

  /* ---------- height map (CPU, once per size) ---------- */

  function boxBlur(src, w, h, r) {
    // separable box blur on a Float32Array, returns new array
    var tmp = new Float32Array(w * h), out = new Float32Array(w * h);
    var x, y, acc, i, n = r * 2 + 1;
    for (y = 0; y < h; y++) {
      acc = 0; var row = y * w;
      for (i = -r; i <= r; i++) acc += src[row + Math.min(w - 1, Math.max(0, i))];
      for (x = 0; x < w; x++) {
        tmp[row + x] = acc / n;
        acc += src[row + Math.min(w - 1, x + r + 1)] - src[row + Math.max(0, x - r)];
      }
    }
    for (x = 0; x < w; x++) {
      acc = 0;
      for (i = -r; i <= r; i++) acc += tmp[Math.min(h - 1, Math.max(0, i)) * w + x];
      for (y = 0; y < h; y++) {
        out[y * w + x] = acc / n;
        acc += tmp[Math.min(h - 1, y + r + 1) * w + x] - tmp[Math.max(0, y - r) * w + x];
      }
    }
    return out;
  }

  // Lay the word out at font size fs with custom tracking. Uses prefix widths so the font's own kerning is kept.
  function layout(ctx, fs) {
    ctx.font = FONT_STACK.replace('{S}', fs);
    var xs = [], asc = 0, desc = 0;
    for (var i = 0; i < WORD.length; i++) {
      xs.push(ctx.measureText(WORD.slice(0, i)).width + i * TRACK * fs);
      var m = ctx.measureText(WORD[i]);
      asc = Math.max(asc, m.actualBoundingBoxAscent || fs * 0.75);
      desc = Math.max(desc, m.actualBoundingBoxDescent || fs * 0.22);
    }
    var first = ctx.measureText(WORD[0]), lastM = ctx.measureText(WORD[WORD.length - 1]);
    var left = first.actualBoundingBoxLeft || 0;
    var right = xs[xs.length - 1] + (lastM.actualBoundingBoxRight || lastM.width);
    var grow = CHUB * fs * 0.5;                        // stroke sticks out half its width on every side
    return { xs: xs, asc: asc + grow, desc: desc + grow, left: left + grow, width: left + right + grow * 2 };
  }

  function buildMask(cssWidth) {
    var W = Math.max(400, Math.min(1600, Math.round(cssWidth * 1.25)));
    var probe = document.createElement('canvas').getContext('2d');
    var L0 = layout(probe, 100);
    var pad = 0.035;                                    // fraction of width
    var fs = 100 * (W * (1 - pad * 2)) / L0.width;
    var g0 = document.createElement('canvas').getContext('2d');
    var L = layout(g0, fs);
    var padPx = W * pad;
    var H = Math.round(L.asc + L.desc + padPx * 1.4);

    var c = document.createElement('canvas'); c.width = W; c.height = H;
    var g = c.getContext('2d', { willReadFrequently: true });   // read back once on the CPU, no GPU stall
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#fff'; g.strokeStyle = '#fff';
    g.lineWidth = CHUB * fs; g.lineJoin = 'round'; g.lineCap = 'round';
    g.font = FONT_STACK.replace('{S}', fs.toFixed(2));
    g.textBaseline = 'alphabetic';
    var ox = padPx + L.left, oy = padPx * 0.7 + L.asc;
    for (var k = 0; k < WORD.length; k++) {
      g.fillText(WORD[k], ox + L.xs[k], oy);
      g.strokeText(WORD[k], ox + L.xs[k], oy);
    }
    var img = g.getImageData(0, 0, W, H).data;

    var mask = new Float32Array(W * H);
    for (var i = 0; i < W * H; i++) mask[i] = img[i * 4] / 255;
    // "melt": blur then re-threshold, so corners and joins between letters become soft and round
    var rm = Math.max(2, Math.round(fs * 0.03));
    var mb = boxBlur(boxBlur(mask, W, H, rm), W, H, rm);
    for (i = 0; i < W * H; i++) { var t = Math.max(0, Math.min(1, (mb[i] - 0.42) / 0.16)); mask[i] = t * t * (3 - 2 * t); }
    // "inflate": blur the mask and keep only the inside, so the middle of each stroke is high and the rim low
    var r1 = Math.max(2, Math.round(fs * 0.055));
    var b = boxBlur(boxBlur(boxBlur(mask, W, H, r1), W, H, r1), W, H, r1);
    var hf = new Float32Array(W * H);
    for (i = 0; i < W * H; i++) hf[i] = Math.sqrt(Math.max(0, Math.min(1, (b[i] - 0.45) * 2.2))) * mask[i];   // rounder, pillowy profile
    // surface normal from the float height map (doing this here, not in the shader, avoids 8-bit grain)
    var out = new Uint8Array(W * H * 4), K = 9;
    for (var y = 0; y < H; y++) {
      var ym2 = Math.max(0, y - 2) * W, yp2 = Math.min(H - 1, y + 2) * W, ym4 = Math.max(0, y - 4) * W, yp4 = Math.min(H - 1, y + 4) * W, row = y * W;
      for (var x = 0; x < W; x++) {
        var xm2 = Math.max(0, x - 2), xp2 = Math.min(W - 1, x + 2), xm4 = Math.max(0, x - 4), xp4 = Math.min(W - 1, x + 4);
        var sx = 0.5 * (hf[row + xp2] - hf[row + xm2]) + 0.25 * (hf[row + xp4] - hf[row + xm4]);
        var sy = 0.5 * (hf[ym2 + x] - hf[yp2 + x]) + 0.25 * (hf[ym4 + x] - hf[yp4 + x]);   // up = towards smaller rows
        var nx = -sx * K, ny = -sy * K, nl = Math.sqrt(nx * nx + ny * ny + 1);
        var o = (row + x) * 4;
        out[o] = Math.round(mask[row + x] * 255);
        out[o + 1] = Math.round((nx / nl * 0.5 + 0.5) * 255);
        out[o + 2] = Math.round(b[row + x] * 255);
        out[o + 3] = Math.round((ny / nl * 0.5 + 0.5) * 255);
      }
    }
    return { w: W, h: H, data: out, canvas: c, aspect: H / W };
  }

  /* ---------- WebGL ---------- */

  var VS = 'attribute vec2 a;varying vec2 vUv;void main(){vUv=a*.5+.5;gl_Position=vec4(a,0.,1.);}';

  var HEAD = 'precision highp float;varying vec2 vUv;uniform float uEnc;' +
    'vec4 dec(vec4 t){return uEnc>.5?t*2.-1.:t;}vec4 enc(vec4 t){return uEnc>.5?clamp(t*.5+.5,0.,1.):t;}' +
    'vec4 bilerp(sampler2D s,vec2 uv,vec2 tx){vec2 st=uv/tx-.5;vec2 i=floor(st);vec2 f=fract(st);' +
    'vec4 a=texture2D(s,(i+vec2(.5,.5))*tx);vec4 b=texture2D(s,(i+vec2(1.5,.5))*tx);' +
    'vec4 c=texture2D(s,(i+vec2(.5,1.5))*tx);vec4 d=texture2D(s,(i+vec2(1.5,1.5))*tx);' +
    'return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}';

  var FS_ADV_VEL = HEAD +
    'uniform sampler2D uVel;uniform sampler2D uMask;uniform vec2 uTx;uniform float uStep;uniform float uDiss;' +
    'void main(){vec2 v=dec(texture2D(uVel,vUv)).xy;vec2 p=vUv-v*uTx*uStep;vec2 nv=dec(bilerp(uVel,p,uTx)).xy*uDiss;' +
    'float m=texture2D(uMask,vUv).b;nv*=smoothstep(.18,.55,m);if(length(nv)<.012)nv=vec2(0.);' +
    'gl_FragColor=enc(vec4(nv,0.,1.));}';

  var FS_ADV_DYE = HEAD +
    'uniform sampler2D uVel;uniform sampler2D uDye;uniform vec2 uTx;uniform float uStep;uniform float uDiss;' +
    'void main(){vec2 v=dec(texture2D(uVel,vUv)).xy;vec2 p=vUv-v*uTx*uStep;float d=bilerp(uDye,p,uTx).r*uDiss;' +
    'if(d<.002)d=0.;gl_FragColor=vec4(d,0.,0.,1.);}';

  var FS_SPLAT = HEAD +
    'uniform sampler2D uSrc;uniform vec2 uPt;uniform float uR;uniform float uAspect;uniform vec3 uVal;uniform float uIsVel;' +
    'void main(){vec2 d=vUv-uPt;d.y*=uAspect;float g=exp(-dot(d,d)/uR);' +
    'if(uIsVel>.5){vec4 c=dec(texture2D(uSrc,vUv));c.xy+=uVal.xy*g;c.xy=clamp(c.xy,-1.,1.);gl_FragColor=enc(vec4(c.xy,0.,1.));}' +
    'else{float c=texture2D(uSrc,vUv).r+uVal.z*g;gl_FragColor=vec4(min(c,1.),0.,0.,1.);}}';

  var FS_RENDER = 'precision highp float;varying vec2 vUv;' +
    'uniform sampler2D uMask;uniform sampler2D uDye;uniform vec2 uMTx;uniform vec2 uSTx;uniform vec3 uInk;uniform float uLin;uniform float uMetal;uniform float uAsp;uniform vec2 uBC;uniform float uBR;uniform float uBT;uniform vec2 uBV;' +
    'float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}' +
    'float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}' +
    'float fbm(vec2 p){return .65*vn(p)+.35*vn(p*2.13+5.7);}' +
    'float T(vec2 p){return texture2D(uDye,p*uSTx).r;}' +
    'float D(vec2 uv){vec2 st=uv/uSTx-.5;vec2 i=floor(st);vec2 f=fract(st);' +
    'if(uLin<.5){float a=T(i+vec2(.5,.5)),b=T(i+vec2(1.5,.5)),c=T(i+vec2(.5,1.5)),d=T(i+vec2(1.5,1.5));return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}' +
    'vec2 f2=f*f,f3=f2*f;vec2 w0=(1.-3.*f+3.*f2-f3)/6.;vec2 w1=(4.-6.*f2+3.*f3)/6.;vec2 w2=(1.+3.*f+3.*f2-3.*f3)/6.;vec2 w3=f3/6.;' +
    'vec2 g0=w0+w1,g1=w2+w3;vec2 c0=i+.5-1.+w1/g0,c1=i+.5+1.+w3/g1;' +
    'return g0.y*(g0.x*T(c0)+g1.x*T(vec2(c1.x,c0.y)))+g1.y*(g0.x*T(vec2(c0.x,c1.y))+g1.x*T(c1));}' +
    'void main(){vec4 t=texture2D(uMask,vUv);float m=t.r;if(m<.003){gl_FragColor=vec4(0.);return;}' +
    'vec2 nxy=vec2(t.g,t.a)*2.-1.;float h=sqrt(clamp((t.b-.45)*2.2,0.,1.));float rim=1.-h;' +
    'vec3 Nc=normalize(vec3(nxy,sqrt(max(.0001,1.-dot(nxy,nxy)))));vec3 Ng=normalize(vec3(Nc.xy*.55,Nc.z));' +
    'vec3 L=normalize(vec3(-.35,.55,.75));' +
    // soft gel: plain diffuse light
    'float dif=clamp(dot(Ng,L),0.,1.);vec3 gel=mix(vec3(.90,.90,.92),vec3(.99,.99,.993),dif)-rim*rim*.05;' +
    'float specG=pow(clamp(dot(reflect(-L,Ng),vec3(0.,0.,1.)),0.,1.),28.)*.3;' +
    // chrome: reflect a bright sky, a dark horizon band and a grey floor
    'vec3 R=reflect(vec3(0.,0.,-1.),Nc);float y=R.y+.22-R.x*.08;' +
    'vec3 sky=mix(vec3(.86,.87,.90),vec3(1.),smoothstep(.05,.7,y));' +
    'vec3 gnd=mix(vec3(.42,.43,.47),vec3(.78,.79,.82),smoothstep(-.05,-.75,y));' +
    'vec3 env=mix(gnd,sky,smoothstep(-.09,.09,y))-rim*rim*.06;' +
    'float specC=pow(clamp(dot(reflect(-L,Nc),vec3(0.,0.,1.)),0.,1.),60.)*.6;' +
    'vec3 base=mix(gel,env,uMetal);float lum=dot(base,vec3(.3333));float spec=mix(specG,specC,uMetal);' +
    // ink ball that follows the pointer: stretches along the movement and wobbles more the faster it moves
    'vec2 q=vec2(vUv.x,vUv.y*uAsp);vec2 bc=vec2(uBC.x,uBC.y*uAsp);vec2 dv=q-bc;' +
    'float sp=length(uBV);vec2 vd=sp>1e-5?uBV/sp:vec2(1.,0.);float s=clamp(sp*9.,0.,.9);' +
    'float al=dot(dv,vd);float pe=dot(dv,vec2(-vd.y,vd.x));al/=al<0.?1.+s*1.6:1.+s*.5;' +
    'float bd=length(vec2(al,pe*(1.+s*.45)));' +
    'float wob=(fbm(q*5.+vec2(uBT*.35,-uBT*.25))-.5)*min(uBR,.14)*(.55+s*1.2)+(fbm(q*16.-uBT*.2)-.5)*.02*min(1.,uBR*8.);' +
    'float ball=1.-smoothstep(uBR-.004,uBR+.004,bd+wob);' +
    // trail: the swirling ink the ball leaves behind
    'float d=D(vUv+(vec2(fbm(q*9.),fbm(q*9.+17.3))-.5)*uSTx*6.);float edge=fbm(q*26.+3.1)-.5;' +
    'float trail=smoothstep(.10,.26,d+edge*.06);' +
    'vec3 inner=vec3(.114,.208,.392);vec3 outer=vec3(.039,.059,.157);' +
    'vec3 tCol=mix(outer,inner,smoothstep(.2,.8,d));' +
    'vec3 bCol=mix(inner,outer,clamp(bd/max(uBR,.001),0.,1.));' +
    'float ink=max(ball,trail);vec3 inkCol=mix(tCol,bCol,ball);inkCol*=mix(.8+.5*dif,.55+.65*lum,uMetal);' +
    'vec3 col=mix(base,inkCol,ink)+spec*(1.-.45*ink);' +
    'gl_FragColor=vec4(col*m,m);}';

  function start(wrap, canvas) {
    var gl = null, isGL2 = false;
    try {
      var opts = { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: false };
      gl = canvas.getContext('webgl2', opts);
      if (gl) isGL2 = true; else gl = canvas.getContext('webgl', opts) || canvas.getContext('experimental-webgl', opts);
    } catch (e) { gl = null; }

    var mask = null, cssW = 0;
    function sizeCanvas() {
      cssW = wrap.clientWidth || 800;
      mask = buildMask(cssW);
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssW * mask.aspect * dpr);
      canvas.style.aspectRatio = mask.w + ' / ' + mask.h;
    }
    sizeCanvas();

    if (!gl) { staticFallback(); return; }

    function staticFallback() {
      wrap.classList.add('fw-wordmark--static');
      var c2 = canvas.getContext && !gl ? canvas.getContext('2d') : null;
      if (!c2) return;
      c2.clearRect(0, 0, canvas.width, canvas.height);
      // light grey letters from the mask
      var tmp = document.createElement('canvas'); tmp.width = mask.w; tmp.height = mask.h;
      var tg = tmp.getContext('2d'); var id = tg.createImageData(mask.w, mask.h);
      for (var i = 0; i < mask.w * mask.h; i++) { id.data[i * 4] = 228; id.data[i * 4 + 1] = 228; id.data[i * 4 + 2] = 233; id.data[i * 4 + 3] = mask.data[i * 4]; }
      tg.putImageData(id, 0, 0);
      c2.drawImage(tmp, 0, 0, canvas.width, canvas.height);
    }

    // ----- texture format: float if we can render to it, else bytes with encoding
    var useFloat = false, texType = gl.UNSIGNED_BYTE, internal = gl.RGBA;
    if (isGL2) {
      if (gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')) { useFloat = true; texType = gl.HALF_FLOAT; internal = gl.RGBA16F; }
    } else {
      var hf = gl.getExtension('OES_texture_half_float');
      if (hf && gl.getExtension('EXT_color_buffer_half_float')) { useFloat = true; texType = hf.HALF_FLOAT_OES; internal = gl.RGBA; }
    }

    var simLinear = !useFloat || isGL2 || !!gl.getExtension('OES_texture_half_float_linear');

    function compile(type, src) {
      var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    }
    var vs = compile(gl.VERTEX_SHADER, VS);
    function program(fs) {
      var p = gl.createProgram(); gl.attachShader(p, vs); gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs));
      gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      var u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (var i = 0; i < n; i++) { var nm = gl.getActiveUniform(p, i).name; u[nm] = gl.getUniformLocation(p, nm); }
      return { p: p, u: u };
    }
    var P;
    try {
      P = { advVel: program(FS_ADV_VEL), advDye: program(FS_ADV_DYE), splat: program(FS_SPLAT), render: program(FS_RENDER) };
    } catch (e) { if (window.console) console.warn('fluid-footer shader:', e); gl = null; staticFallbackGL(); return; }

    function staticFallbackGL() {
      // canvas already has a GL context, so swap in a fresh canvas for 2D
      var c = document.createElement('canvas'); c.width = canvas.width; c.height = canvas.height;
      c.style.aspectRatio = canvas.style.aspectRatio; wrap.replaceChild(c, canvas); canvas = c; staticFallback();
    }

    var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    function tex(w, h, data, linear, isSim) {
      var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      var f = linear ? gl.LINEAR : gl.NEAREST;
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (isSim) gl.texImage2D(gl.TEXTURE_2D, 0, internal, w, h, 0, gl.RGBA, texType, null);
      else { gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, data); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); }
      return t;
    }
    function fbo(w, h) {
      var t = tex(w, h, null, simLinear, true), f = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      return { t: t, f: f, w: w, h: h };
    }
    function pair(w, h) { return { a: fbo(w, h), b: fbo(w, h), swap: function () { var x = this.a; this.a = this.b; this.b = x; } }; }

    var maskTex, vel, dye, simW, simH;
    function setupSim() {
      maskTex = tex(mask.w, mask.h, mask.data, true, false);
      simW = SIM_W; simH = Math.max(32, Math.round(SIM_W * mask.aspect));
      vel = pair(simW, simH); dye = pair(simW, simH);
      clearPair(vel, useFloat ? 0 : 0.5); clearPair(dye, 0);
      // check that we can actually render to this format; if not, fall back to bytes
      gl.bindFramebuffer(gl.FRAMEBUFFER, vel.a.f);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE && useFloat) {
        useFloat = false; texType = gl.UNSIGNED_BYTE; internal = gl.RGBA; simLinear = true;
        vel = pair(simW, simH); dye = pair(simW, simH); clearPair(vel, 0.5); clearPair(dye, 0);
      }
    }
    function clearPair(pr, v) {
      [pr.a, pr.b].forEach(function (o) { gl.bindFramebuffer(gl.FRAMEBUFFER, o.f); gl.viewport(0, 0, o.w, o.h); gl.clearColor(v, v, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); });
    }
    setupSim();
    var enc = useFloat ? 0 : 1;

    function bindTex(unit, t, loc) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(loc, unit); }
    function draw(target) {
      if (target) { gl.bindFramebuffer(gl.FRAMEBUFFER, target.f); gl.viewport(0, 0, target.w, target.h); }
      else { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); }
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    function splat(x, y, dx, dy, amount) {
      var pr = P.splat, aspect = mask.aspect;
      gl.useProgram(pr.p);
      gl.uniform1f(pr.u.uEnc, enc); gl.uniform2f(pr.u.uPt, x, y); gl.uniform1f(pr.u.uAspect, aspect);
      gl.uniform1f(pr.u.uR, 0.0010 / aspect);
      gl.uniform1f(pr.u.uIsVel, 1); gl.uniform3f(pr.u.uVal, dx, dy, 0);
      bindTex(0, vel.a.t, pr.u.uSrc); draw(vel.b); vel.swap();
      gl.uniform1f(pr.u.uR, 0.00016 / aspect);
      gl.uniform1f(pr.u.uIsVel, 0); gl.uniform3f(pr.u.uVal, 0, 0, amount);
      bindTex(0, dye.a.t, pr.u.uSrc); draw(dye.b); dye.swap();
    }

    function step() {
      var tx = [1 / simW, 1 / simH], pr = P.advVel;
      gl.useProgram(pr.p); gl.uniform1f(pr.u.uEnc, enc); gl.uniform2f(pr.u.uTx, tx[0], tx[1]);
      gl.uniform1f(pr.u.uStep, STEP); gl.uniform1f(pr.u.uDiss, VEL_FADE);
      bindTex(0, vel.a.t, pr.u.uVel); bindTex(1, maskTex, pr.u.uMask); draw(vel.b); vel.swap();
      pr = P.advDye;
      gl.useProgram(pr.p); gl.uniform1f(pr.u.uEnc, enc); gl.uniform2f(pr.u.uTx, tx[0], tx[1]);
      gl.uniform1f(pr.u.uStep, STEP); gl.uniform1f(pr.u.uDiss, DYE_FADE);
      bindTex(0, vel.a.t, pr.u.uVel); bindTex(1, dye.a.t, pr.u.uDye); draw(dye.b); dye.swap();
    }

    function render() {
      var pr = P.render;
      gl.useProgram(pr.p);
      gl.uniform2f(pr.u.uMTx, 1 / mask.w, 1 / mask.h); gl.uniform2f(pr.u.uSTx, 1 / simW, 1 / simH); gl.uniform3f(pr.u.uInk, INK[0], INK[1], INK[2]); gl.uniform1f(pr.u.uLin, simLinear ? 1 : 0); gl.uniform1f(pr.u.uMetal, METAL);
      gl.uniform1f(pr.u.uAsp, mask.aspect); gl.uniform2f(pr.u.uBC, ballC[0], ballC[1]); gl.uniform1f(pr.u.uBR, ballR); gl.uniform2f(pr.u.uBV, ballV[0], ballV[1]); gl.uniform1f(pr.u.uBT, performance.now() / 1000);
      bindTex(0, maskTex, pr.u.uMask); bindTex(1, dye.a.t, pr.u.uDye);
      gl.clearColor(0, 0, 0, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); gl.clear(gl.COLOR_BUFFER_BIT);
      draw(null);
    }

    // ----- pointer input
    // A ball of navy ink follows the pointer inside the name. Faster movement stretches it and
    // makes it wobble more; it leaves a swirling ink trail that fades; a click makes it swell.
    var GROW_DELAY = 250, GROW_MS = 1400;                // after hovering this long the ball starts filling the whole name
    var BALL_R = 0.075;                                  // resting ball radius, as a fraction of the name's width
    var ballC = [0.5, 0.5], target = [0.5, 0.5], ballR = 0, ballV = [0, 0], burst = 0;
    var enterAt = 0;
    var running = false, visible = true, over = false, tapTimer = 0, lastInput = 0, last = null, pending = [];
    function toUv(e) {
      var r = canvas.getBoundingClientRect();
      return [(e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height];
    }
    function trail(p) {
      if (last) {
        var dx = p[0] - last[0], dy = p[1] - last[1];
        var n = Math.min(12, Math.max(1, Math.ceil(Math.hypot(dx, dy * mask.aspect) / 0.012)));
        for (var i = 1; i <= n; i++) {
          var f = i / n;
          pending.push([last[0] + dx * f, last[1] + dy * f, dx * 36 / n, dy * 36 / n * mask.aspect, 0.07]);
        }
      }
      last = p;
    }
    function enter(e) {
      var p = toUv(e);
      if (!over && ballR < 0.01) { ballC = p.slice(); ballV = [0, 0]; }
      if (!over) enterAt = performance.now();
      over = true; target = p; last = p; lastInput = performance.now(); wake();
    }
    function move(e) {
      if (!over) return;
      var p = toUv(e);
      target = p; trail(p); lastInput = performance.now(); wake();
    }
    function leave() { over = false; last = null; wake(); }
    wrap.addEventListener('pointerenter', function (e) { if (e.pointerType !== 'touch') enter(e); }, { passive: true });
    wrap.addEventListener('pointermove', move, { passive: true });
    wrap.addEventListener('pointerleave', function (e) { if (e.pointerType !== 'touch') leave(); }, { passive: true });
    wrap.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'touch') { clearTimeout(tapTimer); enter(e); }
      else if (!over) enter(e);
      var p = toUv(e);
      burst = 0.06;                                      // click / tap: the ball swells and drops extra ink
      pending.push([p[0], p[1], 0, 0, 0.35]);
      lastInput = performance.now(); wake();
    }, { passive: true });

    // phone: the ink stays while the finger is down, then drains away shortly after lifting it
    function lift(e) { if (e.pointerType === 'touch') { clearTimeout(tapTimer); tapTimer = setTimeout(leave, 1000); } }
    wrap.addEventListener('pointerup', lift, { passive: true });
    wrap.addEventListener('pointercancel', lift, { passive: true });

    function frame() {
      if (!running) return;
      // the ball eases after the pointer, so quick moves make it lag and stretch
      var px = ballC[0], py = ballC[1];
      ballC[0] += (target[0] - ballC[0]) * 0.32;
      ballC[1] += (target[1] - ballC[1]) * 0.32;
      var vx = ballC[0] - px, vy = (ballC[1] - py) * mask.aspect;
      ballV[0] = ballV[0] * 0.75 + vx * 0.25;
      ballV[1] = ballV[1] * 0.75 + vy * 0.25;
      var speed = Math.hypot(ballV[0], ballV[1]);
      burst *= 0.9;
      var hoverMs = over ? performance.now() - enterAt : 0;
      // the longer the pointer stays, the bigger the ball, until it covers the whole name
      var g = Math.max(0, Math.min(1, (hoverMs - GROW_DELAY) / GROW_MS));
      g = g * g * (3 - 2 * g);
      var a = mask.aspect, full = 0;
      [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(function (k) { full = Math.max(full, Math.hypot(k[0] - ballC[0], (k[1] - ballC[1]) * a)); });
      var rT = over ? BALL_R + Math.min(0.03, speed * 1.2) + burst + g * (full + 0.06 - BALL_R) : 0;
      ballR += (rT - ballR) * (over ? 0.24 : 0.06);   // grows quickly, drains back slowly
      if (ballR < 0.0005 && !over) ballR = 0;

      for (var i = 0; i < pending.length; i++) { var s = pending[i]; splat(s[0], s[1], Math.max(-1, Math.min(1, s[2])), Math.max(-1, Math.min(1, s[3])), s[4]); }
      pending.length = 0;
      step(); render();
      // sleep once the ball is gone and the trail has faded
      if (!visible || (!over && ballR === 0 && performance.now() - lastInput > 9000)) { running = false; return; }
      requestAnimationFrame(frame);
    }
    function wake() { if (!running && visible) { running = true; requestAnimationFrame(frame); } }

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { visible = en[0].isIntersecting; if (visible && (over || ballR > 0 || performance.now() - lastInput < 9000)) wake(); }, { rootMargin: '100px' }).observe(wrap);
    }

    var rsT = 0;
    window.addEventListener('resize', function () {
      clearTimeout(rsT);
      rsT = setTimeout(function () {
        if (Math.abs((wrap.clientWidth || 0) - cssW) < 2) return;
        sizeCanvas(); setupSim(); enc = useFloat ? 0 : 1; render();
      }, 200);
    });

    render();
  }
})();
