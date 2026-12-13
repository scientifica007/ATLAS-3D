import * as T from './vendor/three.module.min.js'

// The main camera and its reflection share a projection. Mirroring local X as
// well as world Y preserves handedness and avoids reversing triangle winding.
export function reflectionPass(renderer, scene, floor) {
  const mirrored = new T.PerspectiveCamera(),
    flipWorld = new T.Matrix4().makeScale(1, -1, 1),
    flipLocal = new T.Matrix4().makeScale(-1, 1, 1)
  const buffer = new T.WebGLRenderTarget(512, 320, {
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  })
  const uniforms = {
    reflectionTexture: { value: null },
    reflectionVP: { value: new T.Matrix4() },
    reflectionStrength: { value: 0 },
  }
  mirrored.matrixAutoUpdate = false
  function render(camera, enabled) {
    uniforms.reflectionStrength.value = enabled ? 1 : 0
    uniforms.reflectionTexture.value = enabled ? buffer.texture : null
    if (!enabled) return
    camera.updateMatrixWorld()
    mirrored.matrix.multiplyMatrices(flipWorld, camera.matrixWorld).multiply(flipLocal)
    mirrored.projectionMatrix.copy(camera.projectionMatrix)
    mirrored.projectionMatrixInverse.copy(camera.projectionMatrixInverse)
    mirrored.updateMatrixWorld(true)
    uniforms.reflectionVP.value.multiplyMatrices(mirrored.projectionMatrix, mirrored.matrixWorldInverse)
    const original = renderer.getRenderTarget(),
      auto = renderer.shadowMap.autoUpdate
    floor.visible = false
    renderer.shadowMap.autoUpdate = false
    try {
      renderer.setRenderTarget(buffer)
      renderer.render(scene, mirrored)
    } finally {
      renderer.setRenderTarget(original)
      renderer.shadowMap.autoUpdate = auto
      floor.visible = true
    }
  }
  return { render, uniforms }
}
export const floorGloss = `
#ifdef USE_MAP
 vec3 sight=normalize(cameraPosition-plantPos);
 float gap=abs(sight.y);
 if(reflectionStrength>0.){
   vec4 projected=reflectionVP*vec4(plantPos,1.);
   vec2 uv=projected.xy/projected.w*.5+.5;
   float lod=mix(1.55,3.6,gap);
   vec3 sheen=textureLod(reflectionTexture,uv,lod).rgb;
   float mixAmount=.105+.32*pow(1.-gap,3.);
   outgoingLight=mix(outgoingLight,sheen,mixAmount);
 }
 float wash=exp(-.30*pow(abs(coord.y),2.));
 float halo=exp(-.54*dot(coord-vec2(2.25,0.),coord-vec2(2.25,0.)));
 outgoingLight+=vec3(.003,.088,.13)*(halo+.12*wash);
 float q=coord.x-.58*coord.y;
 float band=smoothstep(.03,.12,abs(fract(q/3.)-.5));
 float daylight=smoothstep(.7,3.5,coord.y)*(1.-smoothstep(6.,9.,coord.y));
 outgoingLight+=daylight*band*(1.-nightValue)*mix(vec3(.068,.058,.04),vec3(.32,.102,.022),sunset);
#endif
#include <opaque_fragment>
`
