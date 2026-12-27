import * as T from './three.module.min.js'
import { N8AOPass, FXAAShader } from './ao.min.js'
export function lens(renderer, scene, camera) {
  const fallback = (s) => renderer.render(s, camera)
  if (!renderer.extensions.has('EXT_color_buffer_float')) return fallback
  const size = renderer.getDrawingBufferSize(new T.Vector2())
  const ao = new N8AOPass(scene, camera, size.x, size.y)
  ao.autoDetectTransparency = false
  Object.assign(ao.configuration, {
    gammaCorrection: false,
    halfRes: true,
    aoRadius: 1.2,
    distanceFalloff: 0.72,
    intensity: 3.6,
    denoiseRadius: 6,
    denoiseIterations: 2,
    aoSamples: 12,
    transparencyAware: false,
  })
  const buffer = new T.WebGLRenderTarget(size.x, size.y, {
    type: T.HalfFloatType,
    depthBuffer: false,
  })
  const material = new T.ShaderMaterial({
    uniforms: T.UniformsUtils.clone(FXAAShader.uniforms),
    vertexShader: FXAAShader.vertexShader,
    fragmentShader: FXAAShader.fragmentShader.replace(
      'gl_FragColor = ApplyFXAA( tDiffuse, resolution.xy, vUv );',
      `
   vec3 col=ApplyFXAA(tDiffuse,resolution.xy,vUv).rgb;
   vec3 glow=vec3(0.);
   for(int i=0;i<10;i++){
    float a=float(i)*2.399;
    vec2 d=vec2(cos(a),sin(a))*resolution*(2.+float(i)*1.8);
    glow+=clamp(texture2D(tDiffuse,vUv+d).rgb-1.,0.,5.);
   }
   col+=glow*.010;
   col*=1.08-.43*dot(vUv-.5,vUv-.5);
   gl_FragColor=vec4(col,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
   float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
   gl_FragColor.rgb=clamp(gl_FragColor.rgb*1.045-.022+.016*(grain-.5),0.,1.);
  `,
    ),
  })
  material.uniforms.tDiffuse.value = buffer.texture
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), material)
  const ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2)
  ortho.position.z = 1
  return (s, inside) => {
    renderer.getDrawingBufferSize(size)
    if (buffer.width !== size.x || buffer.height !== size.y) {
      buffer.setSize(size.x, size.y)
      ao.setSize(size.x, size.y)
    }
    material.uniforms.resolution.value.set(1 / size.x, 1 / size.y)
    ao.scene = s
    ao.configuration.aoRadius = inside ? 0.63 : 1.6
    ao.render(renderer, buffer)
    renderer.setRenderTarget(null)
    renderer.render(quad, ortho)
  }
}
