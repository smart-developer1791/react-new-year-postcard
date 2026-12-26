const vertex = `#version 300 es
in vec2 position;
out vec2 uv;
void main() {
  uv = position * 0.5 + 0.5;
  gl_Position = vec4(position, 0.0, 1.0);
}`

// Noise dissolve adapted from the React slider studio. A cold rim follows the mask.
const fragment = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 pixel;
uniform sampler2D fromImage;
uniform sampler2D toImage;
uniform sampler2D frostMap;
uniform vec2 fromCrop;
uniform vec2 toCrop;
uniform float progress;
uniform float aspect;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
vec2 cover(vec2 p, vec2 crop) {
  return (p - 0.5) * crop + 0.5;
}
void main() {
  vec2 ice = uv * vec2(aspect * 0.66, 1.0);
  float n = texture(frostMap, ice).r;
  float sweep = uv.x * 0.72 + n * 0.28;
  float front = mix(-0.08, 1.08, progress);
  float mask = smoothstep(-0.039, 0.039, front - sweep);
  float rim = 1.0 - smoothstep(0.0, 0.055, abs(front - sweep));
  float r = hash(floor(ice * 195.0));
  float vein = r * r * r;
  vec2 warp = vec2(n - 0.5, n * 0.76 - 0.38) * rim * 0.033;
  vec3 a = texture(fromImage, cover(uv + warp, fromCrop)).rgb;
  vec3 b = texture(toImage, cover(uv - warp, toCrop)).rgb;
  vec3 color = mix(a, b, mask);
  color += vec3(0.52, 0.73, 0.86) * rim * (0.13 + 0.33 * vein);
  pixel = vec4(color, 1.0);
}`

function compile(gl: WebGL2RenderingContext, type: number, source: string) {
  const shader = gl.createShader(type)
  if (!shader) return null
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader
  gl.deleteShader(shader)
  return null
}

function makeFrostMap(gl: WebGL2RenderingContext) {
  const texture = gl.createTexture()
  if (!texture) return null
  const size = 128
  let seed = 31
  const noise = Array.from({ length: 16 * 16 }, () => {
    seed = (1664525 * seed + 1013904223) >>> 0
    return seed / 4294967296
  })
  function sample(x: number, y: number) {
    const row = Math.floor(y)
    const column = Math.floor(x)
    const weight = (value: number) => value * value * (3 - 2 * value)
    const fx = weight(x - column)
    const fy = weight(y - row)
    const at = (dx: number, dy: number) => noise[((row + dy) % 16) * 16 + ((column + dx) % 16)]
    const top = at(0, 0) * (1 - fx) + at(1, 0) * fx
    const bottom = at(0, 1) * (1 - fx) + at(1, 1) * fx
    return top * (1 - fy) + bottom * fy
  }
  // Three bands of value noise are calculated once and sampled by the fragment shader.
  const pixels = new Uint8Array(size * size)
  for (let index = 0; index < pixels.length; index++) {
    const x = (index % size) / size
    const y = Math.floor(index / size) / size
    const value =
      sample(x * 6, y * 6) * 0.61 +
      sample(x * 14 + 4, y * 14 + 4) * 0.28 +
      sample(x * 35 + 7, y * 35 + 7) * 0.11
    pixels[index] = Math.round(value * 255)
  }
  gl.activeTexture(gl.TEXTURE2)
  gl.bindTexture(gl.TEXTURE_2D, texture)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, size, size, 0, gl.RED, gl.UNSIGNED_BYTE, pixels)
  return texture
}

type Texture = { url: string; texture: WebGLTexture }

export function createFrost(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl2', {
    alpha: false,
    antialias: false,
    depth: false,
    powerPreference: 'low-power',
  })
  if (!gl) return null
  const program = gl.createProgram()
  const vert = compile(gl, gl.VERTEX_SHADER, vertex)
  const frag = compile(gl, gl.FRAGMENT_SHADER, fragment)
  if (!vert || !frag) {
    if (vert) gl.deleteShader(vert)
    if (frag) gl.deleteShader(frag)
    gl.deleteProgram(program)
    return null
  }
  gl.attachShader(program, vert)
  gl.attachShader(program, frag)
  gl.linkProgram(program)
  gl.deleteShader(vert)
  gl.deleteShader(frag)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program)
    return null
  }

  gl.useProgram(program)
  const frostMap = makeFrostMap(gl)
  if (!frostMap) {
    gl.deleteProgram(program)
    return null
  }
  gl.uniform1i(gl.getUniformLocation(program, 'frostMap'), 2)
  const positions = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, positions)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const position = gl.getAttribLocation(program, 'position')
  gl.enableVertexAttribArray(position)
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0)
  gl.uniform1i(gl.getUniformLocation(program, 'fromImage'), 0)
  gl.uniform1i(gl.getUniformLocation(program, 'toImage'), 1)
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
  const fromCrop = gl.getUniformLocation(program, 'fromCrop')
  const toCrop = gl.getUniformLocation(program, 'toCrop')
  const progress = gl.getUniformLocation(program, 'progress')
  const aspect = gl.getUniformLocation(program, 'aspect')
  const textures = new Map<HTMLImageElement, Texture>()

  function usePhoto(unit: number, photo: HTMLImageElement, crop: WebGLUniformLocation | null, ratio: number) {
    gl!.activeTexture(gl!.TEXTURE0 + unit)
    let entry = textures.get(photo)
    if (!entry || entry.url !== photo.currentSrc) {
      if (entry) gl!.deleteTexture(entry.texture)
      const texture = gl!.createTexture()
      if (!texture) return false
      gl!.bindTexture(gl!.TEXTURE_2D, texture)
      gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MIN_FILTER, gl!.LINEAR)
      gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MAG_FILTER, gl!.LINEAR)
      gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_S, gl!.CLAMP_TO_EDGE)
      gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_T, gl!.CLAMP_TO_EDGE)
      gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA, gl!.RGBA, gl!.UNSIGNED_BYTE, photo)
      entry = { texture, url: photo.currentSrc }
      textures.set(photo, entry)
    } else {
      gl!.bindTexture(gl!.TEXTURE_2D, entry.texture)
    }
    const imageRatio = photo.naturalWidth / photo.naturalHeight
    gl!.uniform2f(crop, Math.min(1, ratio / imageRatio), Math.min(1, imageRatio / ratio))
    return true
  }

  return {
    draw(from: HTMLImageElement, to: HTMLImageElement, amount: number) {
      const { clientWidth: width, clientHeight: height } = canvas
      if (!width || !height || gl.isContextLost() || !from.naturalWidth || !to.naturalWidth) return false
      const scale = Math.min(1, Math.sqrt(390_000 / (width * height)))
      const targetWidth = Math.round(width * scale)
      const targetHeight = Math.round(height * scale)
      if (canvas.width !== targetWidth || canvas.height !== targetHeight) {
        canvas.width = targetWidth
        canvas.height = targetHeight
        gl.viewport(0, 0, targetWidth, targetHeight)
      }
      const ratio = width / height
      if (!usePhoto(0, from, fromCrop, ratio) || !usePhoto(1, to, toCrop, ratio)) return false
      gl.uniform1f(progress, amount)
      gl.uniform1f(aspect, Math.min(2.4, ratio))
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      return true
    },
    dispose() {
      for (const entry of textures.values()) gl.deleteTexture(entry.texture)
      textures.clear()
      gl.deleteTexture(frostMap)
      gl.deleteBuffer(positions)
      gl.deleteProgram(program)
    },
  }
}
