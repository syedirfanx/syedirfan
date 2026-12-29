import { useEffect, useRef } from 'react';

const VERTEX_SHADER = `
  attribute vec2 a_position;
  void main() {
    gl_Position = vec4(a_position, 0.0, 1.0);
  }
`;

// Domain-warped satin obsidian surface with physically shaded overhead + pointer key light
const FRAGMENT_SHADER = `
  #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
  #else
    precision mediump float;
  #endif

  uniform vec2 u_resolution;
  uniform float u_time;

  // Compact smooth value noise for velvety gradients
  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  // Rotated 3-octave fBM to avoid axis-aligned artifacts
  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.52;
    mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
    for (int i = 0; i < 3; i++) {
      v += a * noise(p);
      p = rot * p * 1.92 + vec2(1.7, 9.2);
      a *= 0.48;
    }
    return v;
  }

  // Sculptural liquid-satin height field
  float heightField(vec2 p, float t) {
    vec2 q = vec2(
      fbm(p * 0.92 + vec2(t * 0.065, -t * 0.042)),
      fbm(p * 0.86 + vec2(-t * 0.052 + 4.3, t * 0.058 + 1.9))
    );

    float h = fbm(p * 0.78 + q * 1.85 + vec2(t * 0.03, t * 0.024));
    return h;
  }

  void main() {
    vec2 uv = gl_FragCoord.xy / max(u_resolution, vec2(1.0));
    vec2 aspect = vec2(u_resolution.x / max(u_resolution.y, 1.0), 1.0);
    vec2 p = (uv - 0.5) * aspect * 2.0;

    float t = u_time;

    // Sample surface height and compute smooth normal via finite differences
    float eps = 0.028;
    float h0 = heightField(p, t);
    float hx = heightField(p + vec2(eps, 0.0), t);
    float hy = heightField(p + vec2(0.0, eps), t);
    vec3 normal = normalize(vec3((h0 - hx) * 3.8, (h0 - hy) * 3.8, 1.0));

    // Slow architectural key light gliding across the upper hemisphere
    vec3 keyLight = normalize(vec3(
      sin(t * 0.11) * 0.52 - 0.18,
      0.58 + cos(t * 0.09) * 0.16,
      0.82
    ));

    // Subtle secondary rim light from opposite side for luxury metallic depth
    vec3 rimLight = normalize(vec3(0.75, -0.45, 0.58));

    vec3 viewDir = vec3(0.0, 0.0, 1.0);
    vec3 halfKey = normalize(keyLight + viewDir);
    vec3 halfRim = normalize(rimLight + viewDir);

    float diff = max(dot(normal, keyLight), 0.0);
    float specKey = pow(max(dot(normal, halfKey), 0.0), 14.0);
    float specTight = pow(max(dot(normal, halfKey), 0.0), 42.0);
    float specRim = pow(max(dot(normal, halfRim), 0.0), 18.0);

    // Subtle architectural top spotlight falloff
    vec2 topOrigin = uv - vec2(0.5, 1.08);
    float spotlight = exp(-dot(topOrigin * vec2(1.05, 1.25), topOrigin * vec2(1.05, 1.25)) * 2.2);

    // Quiet-luxury deeper obsidian & brushed steel palette
    vec3 baseObsidian = vec3(0.022, 0.030, 0.044);   // deep obsidian #06080B
    vec3 satinSlate   = vec3(0.052, 0.072, 0.106);   // darker anodized slate
    vec3 steelAccent  = vec3(0.557, 0.698, 0.863);   // #8EB2DC
    vec3 paleTeal     = vec3(0.415, 0.625, 0.725);   // subtle smoked sapphire-teal
    vec3 platinum     = vec3(0.863, 0.910, 0.973);   // crisp cool highlight

    // Layer tones smoothly
    vec3 col = baseObsidian;
    col = mix(col, satinSlate, smoothstep(0.30, 0.90, h0) * 0.68 + diff * 0.18);
    col += steelAccent * (spotlight * 0.048 + specKey * 0.105);
    col += paleTeal * (specRim * 0.042);
    col += platinum * (specTight * 0.080);

    // Gentle edge vignette to frame content like a dark museum room
    vec2 vigUv = uv - 0.5;
    float vignette = 1.0 - smoothstep(0.26, 0.95, length(vigUv * vec2(1.12, 1.02)));
    col = mix(baseObsidian * 0.88, col, 0.34 + 0.66 * vignette);

    // Filmic micro-dither removes 8-bit gradient banding
    float dither = (hash(gl_FragCoord.xy + fract(t) * 17.0) - 0.5) / 255.0;
    col += dither;

    gl_FragColor = vec4(col, 1.0);
  }
`;

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export function AmbientBackground() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext('webgl', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'low-power',
    });

    if (!gl) return;

    const vert = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const frag = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vert || !frag) {
      if (vert) gl.deleteShader(vert);
      if (frag) gl.deleteShader(frag);
      return;
    }

    const program = gl.createProgram();
    if (!program) {
      gl.deleteShader(vert);
      gl.deleteShader(frag);
      return;
    }
    gl.attachShader(program, vert);
    gl.attachShader(program, frag);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      gl.deleteShader(vert);
      gl.deleteShader(frag);
      return;
    }

    gl.useProgram(program);

    const posBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const posLoc = gl.getAttribLocation(program, 'a_position');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const resLoc = gl.getUniformLocation(program, 'u_resolution');
    const timeLoc = gl.getUniformLocation(program, 'u_time');

    const reducedMotion =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 3.6; // start on a rich sculpted frame immediately
    let lost = false;

    const resize = () => {
      // Slightly soft internal resolution keeps GPU load minimal and gradients velvety
      const scale = Math.min(window.devicePixelRatio || 1, 1.0) * 0.72;
      const w = Math.max(1, Math.floor(window.innerWidth * scale));
      const h = Math.max(1, Math.floor(window.innerHeight * scale));
      canvas.width = w;
      canvas.height = h;
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      gl.viewport(0, 0, w, h);
    };

    const renderFrame = () => {
      if (lost) return;
      gl.uniform2f(resLoc, canvas.width, canvas.height);
      gl.uniform1f(timeLoc, elapsed);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    };

    const tick = (now: number) => {
      if (document.hidden || lost) {
        rafId = 0;
        return;
      }

      const dt = Math.min((now - lastTime) * 0.001, 0.05);
      lastTime = now;
      elapsed += dt;

      renderFrame();
      rafId = window.requestAnimationFrame(tick);
    };

    const start = () => {
      if (!rafId && !reducedMotion && !document.hidden && !lost) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const onVisibility = () => {
      if (document.hidden) {
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else {
        start();
      }
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      lost = true;
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    resize();
    renderFrame();
    if (!reducedMotion) {
      start();
    }

    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', onVisibility);
    canvas.addEventListener('webglcontextlost', onContextLost);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      gl.deleteBuffer(posBuffer);
      gl.deleteProgram(program);
      gl.deleteShader(vert);
      gl.deleteShader(frag);
    };
  }, []);

  return (
    <>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="fixed inset-0 z-0 pointer-events-none"
      />
      <div className="premium-noise" aria-hidden="true" />
    </>
  );
}
