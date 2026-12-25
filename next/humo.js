// Puntos suaves (polvo y humo) en una sola orden de dibujo.
const T = globalThis.window?.THREE;
export function creaPuntos(g, n, color, dura, tapa = .42, peso = 0) {
  const G = new T.BufferGeometry(), P = Array.from({ length: n }, () => ({ t: 1e3, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, r: 1 })); G.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3)); G.setAttribute('v', new T.BufferAttribute(new Float32Array(n * 2), 2));
  const m = new T.Points(G, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { luz: { value: 1 }, alto: { value: 1 }, tono: { value: new T.Vector3(...color) } }, vertexShader: 'attribute vec2 v; varying float a; uniform float alto; void main(){ a=v.x; vec4 p=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p; gl_PointSize=min(alto*v.y/max(.5,-p.z),alto*.5); }', fragmentShader: 'varying float a; uniform float luz; uniform vec3 tono; void main(){ float k=smoothstep(.5,.05,length(gl_PointCoord-.5)); gl_FragColor=vec4(tono*luz,k*k*a); }' }));
  m.frustumCulled = false; m.visible = false; m.renderOrder = 5; g.scene.add(m); let toca = 0;
  return {
    m, echa(x, y, z, vx, vy, vz, r = 1) { Object.assign(P[toca = (toca + 1) % n], { t: 0, x, y, z, vx, vy, vz, r }); },
    antes(dt, luz) { let hay = false; const A = G.attributes; P.forEach((o, i) => { o.t += dt; const u = o.t / dura; if (u < 1) { hay = true; const f = Math.exp(-1.6 * dt); o.vx *= f; o.vz *= f; o.vy -= peso * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; A.position.setXYZ(i, o.x, o.y, o.z); A.v.setXY(i, tapa * Math.min(1, o.t * 8) * (1 - u), o.r * (.7 + o.t * 2.3)); } else A.v.setXY(i, 0, 0); }); m.visible = hay; if (hay) { A.position.needsUpdate = A.v.needsUpdate = true; m.material.uniforms.luz.value = luz; m.material.uniforms.alto.value = g.renderer.domElement.height; } },
  };
}
