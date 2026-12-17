import * as T from './vendor/three.module.min.js'

export function randomSource(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}

// All sky features are angular. Camera translation therefore produces no parallax
// in the sky, while the terrain and buildings below it move independently.
export function atmosphere(scene) {
  const random = randomSource(4741)
  const data = new Uint8Array(256 ** 2)
  for (let i = 0; i < data.length; i++) data[i] = random() * 256
  const noise = new T.DataTexture(data, 256, 256, T.RedFormat)
  noise.wrapS = noise.wrapT = T.RepeatWrapping
  noise.magFilter = noise.minFilter = T.LinearFilter
  noise.needsUpdate = true
  const uniforms = {
    grain: { value: noise },
    phase: { value: 0 },
    source: { value: new T.Vector3() },
    time: { value: 0 },
  }
  const sky = new T.Mesh(
    new T.SphereGeometry(1, 32, 18),
    new T.ShaderMaterial({
      uniforms,
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `
 varying vec3 sight;
 void main(){
 sight=position;
 gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.0)).xyww;
 }`,
      fragmentShader: `
 varying vec3 sight;
 uniform sampler2D grain;
 uniform float phase,time;
 uniform vec3 source;
 float field(vec2 p){
   vec2 f=fract(p);
   return texture2D(grain,(floor(p)+f*f*(3.-2.*f)+.5)/256.).r;
 }
 float billow(vec2 p){
   mat2 r=mat2(1.67,1.24,-1.24,1.67);
   float g=.52*field(p);
   p=r*p;g+=.25*field(p);
   p=r*p;g+=.13*field(p);
   p=r*p;g+=.063*field(p);
   p=r*p;return g+.035*field(p);
 }
 float stars(vec2 p,float scale,float threshold){
   p*=scale;
   vec2 id=floor(p),cell=fract(p);
   float k=texture2D(grain,(id+.5)/256.).r;
   vec2 offset=vec2(field(id+32.1),field(id-21.25))*.7+.15;
   float size=mix(.07,.17,field(id+67.2));
   float d=length(cell-offset);
   return step(threshold,k)*(1.-smoothstep(.0,size,d))*(.4+.7*field(id-33.));
 }
 void main(){
   vec3 d=normalize(sight);
   float h=max(d.y,0.),dist=length(source-d);
   float nn=smoothstep(.0,.63,h);
   vec3 sky;
   if(phase>1.5){
     sky=mix(vec3(.066,.117,.225),vec3(.003,.006,.028),pow(h,.47));
     vec2 uv=d.xz/(h+.88);
     float sparkle=stars(uv,103.,.952)+stars(uv+45.,191.,.939)*.66;
     sky+=smoothstep(.02,.32,h)*sparkle*vec3(.92,.96,1.);
     sky+=vec3(.063,.09,.135)*exp(-dist*11.);
     vec3 right=normalize(cross(source,vec3(0.,1.,0.)));
     vec3 up=normalize(cross(right,source));
     vec3 shadow=normalize(source-.020*right+.012*up);
     float moon=(1.-smoothstep(.038,.040,dist))*smoothstep(.0375,.0395,length(d-shadow));
     sky+=vec3(1.,.937,.74)*moon;
   }else{
     bool amber=phase>.5;
     vec3 low=amber?vec3(1.,.38,.16):vec3(.53,.767,.92);
     vec3 high=amber?vec3(.088,.126,.296):vec3(.018,.141,.396);
     sky=mix(low,high,pow(nn,.53));
     vec3 glow=amber?vec3(1.,.52,.17):vec3(.85,.9,1.);
     sky+=glow*(.24*exp(-dist*7.)+.11*exp(-dist*2.));
     if(h>.018){
       vec2 p=d.xz/(h+.045)*vec2(1.2,1.7)+vec2(9.2+time*.012,18.1);
       float density=billow(p);
       float cover=smoothstep(.555,.70,density)*smoothstep(.02,.155,h);
       float shade=clamp((density-billow(p+vec2(.06,-.09)))*3.+.31,0.,1.);
       vec3 cloud=amber?mix(vec3(1.,.69,.39),vec3(.29,.165,.236),shade):mix(vec3(1.09,1.14,1.2),vec3(.41,.537,.664),shade);
       sky=mix(sky,cloud,cover*.93*smoothstep(.04,.17,dist));
     }
     sky+=glow*(amber?1.6:.74)*(.48*exp(-dist*48.)+.13*exp(-dist*17.));
     sky=mix(sky,vec3(1.6,1.5,1.25),1.-smoothstep(.030,.032,dist));
   }
   gl_FragColor=vec4(sky,1.);
   #include <colorspace_fragment>
 }`,
    }),
  )
  sky.renderOrder = 10
  sky.frustumCulled = false
  scene.add(sky)
  // Real relief, three separate ridgelines and alluvial slopes with rock strata.
  for (let layer = 0; layer < 3; layer++) {
    const vertices = [],
      colors = [],
      triangles = [],
      n = 480,
      m = 24
    const col = new T.Color()
    for (let i = 0; i <= n; i++) {
      let a = (i / n) * Math.PI * 2
      const wave = (k, j = 0) => Math.sin(a * k + layer * 5.27 + j)
      const crest =
        0.63 +
        0.15 * wave(5) +
        0.13 * wave(11, 1) +
        0.073 * wave(27) +
        0.03 * wave(47) +
        0.019 * wave(91) +
        0.01 * wave(139)
      for (let j = 0; j <= m; j++) {
        const t = j / m
        let r = 104 + layer * 70 + t * 63 + 8 * wave(6) + wave(31, t * 4) * 4 + 2 * wave(61, t * 1.4)
        let y =
          -4 +
          t * crest * (26 + layer * 23) +
          t * (wave(41, t) * 1.9 + wave(89, t * 6) * 0.79 + wave(167) * 0.51) +
          0.65 * wave(30, t * 12)
        vertices.push(30 + r * Math.sin(a), y, r * Math.cos(a))
        col.set(layer === 0 ? 0x96795e : layer === 1 ? 0x796358 : 0x5c5967)
        col.multiplyScalar(
          0.96 + 0.17 * Math.sin(1.53 * y + 4 * wave(5)) + 0.15 * wave(63, t * 5) + random() * 0.09,
        )
        colors.push(...col.toArray())
        if (i && j) {
          let v = i * (m + 1) + j
          triangles.push(v - m - 2, v - 1, v, v - m - 2, v, v - m - 1)
        }
      }
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    geo.setIndex(triangles)
    geo.computeVertexNormals()
    const ridge = new T.Mesh(geo, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }))
    scene.add(ridge)
  }
  return {
    light(night, golden) {
      uniforms.phase.value = night ? 2 : golden ? 1 : 0
      const v = uniforms.source.value
      v.set(golden ? -0.17 : 0.23, golden ? 0.148 : 0.342, -1).normalize()
      return v
    },
    update(t) {
      uniforms.time.value = t
    },
  }
}
