// The portrait, drawn as code characters that turn into the real photo as `progress` goes 0 to 1.
// WebGL, because it is some fifteen thousand characters and every one of them moves.
const CHARS = [':;=+<>/', '{}<>=*+', '#&@%$08'] // light, middle and dark areas
const GLYPH = 32

const PHOTO_VS = `#version 300 es
in vec2 p; out vec2 uv; void main(){ uv = p; gl_Position = vec4(p.x*2.-1., 1.-p.y*2., 0, 1); }`
const PHOTO_FS = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D photo, turn; uniform float progress;
void main(){ float at = texture(turn, uv).r; o = texture(photo, uv) * smoothstep(0., .1, progress*1.12 - at); }`
const CHAR_VS = `#version 300 es
precision highp float;
in vec4 a; in vec4 b; // a: x, y, darkness, turn  b: random, sideways start, column and row in the atlas
uniform vec2 size, pointer; uniform float cell, dpr, progress, intro, force, since; out float alpha; flat out vec2 tile;
void main(){
  float t = smoothstep(0., 1., intro - b.x*.7), real = smoothstep(0., .1, progress*1.12 - a.w);
  vec2 p = a.xy + vec2(b.y*(1.-t)*size.x*.5, (1.-t)*(b.x-.3)*size.y*.5);
  vec2 d = p - pointer; float dist = max(length(d), 1.), reach = size.x*.17;
  p += d/dist * pow(max(0., 1.-dist/reach), 2.) * reach*.42*force;
  p.y -= max(0., 1.-abs(distance(a.xy, size*vec2(.95,.45)) - since*size.x*1.1)/50.)*14.;
  alpha = t*(1.-real)*min(1., .5+a.z*.7); tile = b.zw;
  gl_PointSize = cell*(1.35+a.z*1.35)*dpr; gl_Position = vec4(p/size*vec2(2,-2)+vec2(-1,1), 0, 1);
}`
const CHAR_FS = `#version 300 es
precision highp float; in float alpha; flat in vec2 tile; out vec4 o; uniform sampler2D atlas;
void main(){ float k = min(1., texture(atlas, (tile+gl_PointCoord)/vec2(7,3)).a*1.5)*alpha; o = vec4(vec3(.08)*k, k); }`

export async function createFace(canvas, still) {
  const photo = new Image()
  photo.src = '/images/portrait.webp'
  await photo.decode()
  const gl = canvas.getContext('webgl2', { antialias: false })
  if (!gl) { // no WebGL: the plain photo
    canvas.width = photo.naturalWidth; canvas.height = photo.naturalHeight
    canvas.getContext('2d')?.drawImage(photo, 0, 0)
    return { progress: 0, ripple() {} }
  }
  const pointer = { x: 0, y: 0, tx: 0, ty: 0, force: 0, tforce: 0 }
  const born = performance.now()
  let progress = 0, ripple = -1e6, frame = 0, dpr = 1, w = 0, h = 0, cell = 3, total = 0, photoP, charP, quad, chars, turn

  const program = (vs, fs) => {
    const p = gl.createProgram()
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(type)
      gl.shaderSource(s, src); gl.compileShader(s)
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) console.error(gl.getShaderInfoLog(s))
      gl.attachShader(p, s)
    }
    gl.linkProgram(p)
    const spots = {}
    return { p, at: (n) => gl.getAttribLocation(p, n), u: (n) => (spots[n] ??= gl.getUniformLocation(p, n)) }
  }
  const texture = (filter) => {
    const t = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, t)
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, filter === gl.NEAREST ? filter : gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v)
    return t
  }

  function setup() {
    photoP = program(PHOTO_VS, PHOTO_FS); charP = program(CHAR_VS, CHAR_FS)
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
    const atlas = document.createElement('canvas')
    atlas.width = GLYPH * 7; atlas.height = GLYPH * 3
    const g = atlas.getContext('2d')
    g.font = `700 ${GLYPH * 0.84}px JetBrains, monospace`; g.textAlign = 'center'; g.textBaseline = 'middle'
    CHARS.forEach((set, y) => Array.from(set, (ch, x) => g.fillText(ch, (x + 0.5) * GLYPH, (y + 0.52) * GLYPH)))
    for (const [unit, source] of [[gl.TEXTURE0, photo], [gl.TEXTURE1, atlas]]) {
      gl.activeTexture(unit); texture(gl.LINEAR_MIPMAP_LINEAR)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source); gl.generateMipmap(gl.TEXTURE_2D)
    }
    gl.activeTexture(gl.TEXTURE2); turn = texture(gl.NEAREST)
    quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW)
    chars = gl.createBuffer()
  }

  const read = (source, width, height, backdrop) => {
    const c = document.createElement('canvas')
    c.width = width; c.height = height
    const x = c.getContext('2d', { willReadFrequently: true })
    if (backdrop) { x.fillStyle = backdrop; x.fillRect(0, 0, width, height) }
    x.imageSmoothingQuality = 'high'; x.drawImage(source, 0, 0, width, height)
    return { c, d: x.getImageData(0, 0, width, height).data }
  }

  function layout() {
    if (!canvas.clientWidth || gl.isContextLost()) return
    dpr = Math.min(devicePixelRatio || 1, 2)
    w = canvas.clientWidth; h = canvas.clientHeight
    canvas.width = w * dpr; canvas.height = h * dpr
    cell = Math.max(2.6, w / 150)
    const cols = Math.floor(w / cell), rows = Math.floor(h / cell)
    const { c: small, d } = read(photo, cols, rows)
    // shrunk to a few blocks and blown up again: the average tone around each spot,
    // so glasses and brows can be drawn darker than the skin next to them
    const near = read(read(small, 12, 15, '#777').c, cols, rows).d
    const data = [], turns = new Uint8Array(cols * rows)
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const n = y * cols + x, i = n * 4, a = d[i + 3] / 255, at = (y / rows) * 0.62 + Math.random() * 0.3, r = Math.random()
      turns[n] = at * 255
      if (a < 0.04 || r > a * 1.4) continue
      const light = d[i] / 255, dark = Math.min(1, Math.max(0, (1 - light) * 1.35 - 0.42 + Math.max(0, near[i] / 255 - light) * 1.6) * a)
      if (dark + (r - 0.5) * 0.1 < 0.05) continue
      data.push((x + 0.5) * cell, (y + 0.5) * cell, dark, at, r, Math.random() * 2 - 1, Math.floor(Math.random() * 7), Math.min(2, Math.floor(dark * 3)))
    }
    total = data.length / 8
    gl.bindBuffer(gl.ARRAY_BUFFER, chars); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW)
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, turn)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, cols, rows, 0, gl.RED, gl.UNSIGNED_BYTE, turns)
    ask()
  }

  function draw(now) {
    frame = 0
    if (gl.isContextLost()) return
    pointer.x += (pointer.tx - pointer.x) * 0.12; pointer.y += (pointer.ty - pointer.y) * 0.12
    pointer.force += (pointer.tforce - pointer.force) * 0.08
    const intro = still ? 9 : (now - born) / 1100, since = (now - ripple) / 1000
    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.clear(gl.COLOR_BUFFER_BIT)
    if (progress > 0) {
      const { p, at, u } = photoP
      gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, quad)
      gl.enableVertexAttribArray(at('p')); gl.vertexAttribPointer(at('p'), 2, gl.FLOAT, false, 0, 0)
      gl.uniform1i(u('photo'), 0); gl.uniform1i(u('turn'), 2); gl.uniform1f(u('progress'), progress)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    }
    if (progress < 1) {
      const { p, at, u } = charP
      gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, chars)
      ;['a', 'b'].forEach((n, i) => { gl.enableVertexAttribArray(at(n)); gl.vertexAttribPointer(at(n), 4, gl.FLOAT, false, 32, i * 16) })
      gl.uniform2f(u('size'), w, h); gl.uniform2f(u('pointer'), pointer.x, pointer.y); gl.uniform1i(u('atlas'), 1)
      for (const [n, v] of Object.entries({ cell, dpr, progress, intro, force: pointer.force, since })) gl.uniform1f(u(n), v)
      gl.drawArrays(gl.POINTS, 0, total)
    }
    // keep going only while something moves
    if (intro < 1.75 || since < 1.6 || Math.abs(pointer.tforce - pointer.force) > 0.01 || (pointer.force > 0.01 && Math.hypot(pointer.tx - pointer.x, pointer.ty - pointer.y) > 0.4)) ask()
  }
  const ask = () => { frame ||= requestAnimationFrame(draw) }

  setup()
  canvas.addEventListener('webglcontextlost', (e) => e.preventDefault())
  canvas.addEventListener('webglcontextrestored', () => { setup(); layout() })
  new ResizeObserver(layout).observe(canvas)
  if (!still && matchMedia('(hover: hover)').matches) {
    addEventListener('pointermove', (e) => {
      if (progress >= 1 || scrollY > innerHeight * 3) return
      const b = canvas.getBoundingClientRect()
      pointer.tx = e.clientX - b.left; pointer.ty = e.clientY - b.top
      pointer.tforce = pointer.tx > -60 && pointer.tx < w + 60 && pointer.ty > -60 && pointer.ty < h + 60 ? 1 : 0
      ask()
    }, { passive: true })
  }
  return {
    set progress(v) { if (v !== progress) { progress = v; ask() } },
    ripple() { if (!still) { ripple = performance.now(); ask() } },
  }
}
