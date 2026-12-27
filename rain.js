import * as T from './three.module.min.js'
import { Reflector } from './Reflector.js'

export function rainSystem(scene, road, drive, street, slope) {
  const time = { value: 0 }
  const vertices = []
  for (let i = 0; i < 4900; i++) {
    const x = Math.random() * 36,
      z = Math.random() * 36,
      y = Math.random() * 16
    vertices.push(x, y, z, 0, x, y, z, 0.08 + Math.random() * 0.16)
  }
  const g = new T.BufferGeometry()
  g.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      vertices.flatMap((v, i) => (i % 4 === 3 ? [] : [v])),
      3,
    ),
  )
  g.setAttribute(
    'streak',
    new T.Float32BufferAttribute(
      vertices.filter((v, i) => i % 4 === 3),
      1,
    ),
  )
  const drops = new T.LineSegments(
    g,
    new T.ShaderMaterial({
      uniforms: { time },
      transparent: true,
      depthWrite: false,
      vertexShader: `
 attribute float streak;
 uniform float time;
 varying float opacity;
 void main(){
 vec3 p=position+vec3(time*1.21,-time*12.,time*.36);
 p=mod(p-cameraPosition+vec3(18.,6.,18.),vec3(36.,16.,36.))-vec3(18.,6.,18.);
 p.y+=streak;p.x-=streak*.1;
 opacity=.24*(1.-smoothstep(1.,17.,length(p)))*smoothstep(0.,.6,length(p));
 vec3 w=cameraPosition+p;
 if(w.y<5.7 && w.x>-5.52 && w.x<4.95 && w.z>-16.3 && (w.z<-3.0||(w.x>0.&&w.z<.02)||(w.x>-2.2&&w.z< -1.)))opacity=0.;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(w,1.);
 }`,
      fragmentShader: `varying float opacity;void main(){gl_FragColor=vec4(.64,.78,.97,opacity);}`,
    }),
  )
  drops.frustumCulled = false
  const normal = new T.Vector3(-0.055, 1, 0).normalize(),
    center = new T.Vector3(0, 0.044, 14)
  const rot = new T.Quaternion().setFromUnitVectors(
    new T.Vector3(0, 0, 1),
    normal,
  )
  const inv = rot.clone().invert()
  // One reflection camera for the crown of the street and the adjacent driveway.
  const pieces = [],
    idx = []
  function section(left, right, front, back, lift, curved) {
    for (let x = left; x <= right; x += 0.5) {
      const i = pieces.length / 3
      for (const z of [front, back]) {
        const p = new T.Vector3(
          x,
          slope(x) + lift,
          z + (curved ? street(x) - 14 : 0),
        )
        pieces.push(...p.sub(center).applyQuaternion(inv).toArray())
      }
      if (x < right) idx.push(i, i + 1, i + 2, i + 2, i + 1, i + 3)
    }
  }
  section(-82, 82, 9.65, 18.35, 0.049, true)
  section(-2, 5, 0, 7.97, 0.105, false)
  const geom = new T.BufferGeometry()
  geom.setAttribute('position', new T.Float32BufferAttribute(pieces, 3))
  geom.setIndex(idx)
  const mobile = matchMedia('(pointer: coarse)').matches
  const puddle = new Reflector(geom, {
    textureWidth: mobile ? 384 : 768,
    textureHeight: mobile ? 384 : 480,
    multisample: 0,
    clipBias: 0.002,
  })
  puddle.position.copy(center)
  puddle.quaternion.copy(rot)
  // Reuse a stationary reflection while the ripple shader continues to animate.
  const reflect = puddle.onBeforeRender
  const lastCamera = new T.Matrix4(),
    lastProjection = new T.Matrix4()
  let lastUpdate = -1
  puddle.onBeforeRender = function (renderer, scene, camera, ...args) {
    if (
      lastCamera.equals(camera.matrixWorld) &&
      lastProjection.equals(camera.projectionMatrix) &&
      time.value - lastUpdate < 0.35
    )
      return
    lastCamera.copy(camera.matrixWorld)
    lastProjection.copy(camera.projectionMatrix)
    lastUpdate = time.value
    reflect.call(this, renderer, scene, camera, ...args)
  }
  const m = puddle.material
  m.transparent = true
  m.depthWrite = false
  m.uniforms.time = time
  m.uniforms.grit = { value: road.normalMap }
  m.vertexShader =
    'varying vec3 world;\n' +
    m.vertexShader.replace(
      'vUv = textureMatrix',
      'world=(modelMatrix*vec4(position,1.)).xyz;vUv = textureMatrix',
    )
  m.fragmentShader =
    `
 varying vec3 world;
 uniform sampler2D grit;
 uniform float time;
 float hash(vec2 p){return fract(sin(dot(p,vec2(41.73,289.1)))*4381.42);}
 float noise(vec2 p){
 vec2 f=fract(p),i=floor(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
 }
 ` +
    m.fragmentShader
      .replace(
        'vec4 base = texture2DProj( tDiffuse, vUv );',
        `
 vec2 p=world.xz;
 float pool=smoothstep(.37,.75,noise(p*1.2)*.6+noise(p*3.)*.28+noise(p*11.)*.12);
 vec2 gritN=texture2D(grit,p*.35).rg-.5;
 vec2 cell=p*2.6;
 float phase=fract(time*1.9+hash(floor(cell)));
 vec2 circle=fract(cell)-.5;
 float wave=sin((length(circle)-phase*.45)*95.)*exp(-abs(length(circle)-phase*.45)*29.)*(1.-phase);
 vec2 st=vUv.xy/vUv.w+gritN*mix(.18,.018,pool)+circle*.055*wave;
 vec3 reflection=texture2D(tDiffuse,st).rgb;
 float fresnel=pow(1.-max(0.,dot(normalize(cameraPosition-world),vec3(0.,1.,0.))),3.);
 float fade=1.-smoothstep(15.,45.,length(cameraPosition-world));
 `,
      )
      .replace(
        'gl_FragColor = vec4( blendOverlay( base.rgb, color ), 1.0 );',
        'gl_FragColor = vec4(reflection,fade*(.035+.48*fresnel)*(.55+.75*pool));',
      )
  scene.add(drops, puddle)
  const baseRoad = road.color.clone(),
    baseDrive = drive.color.clone()
  let raining = false
  drops.visible = puddle.visible = false
  return {
    tick(t) {
      time.value = t
    },
    shelter(inside) {
      drops.visible = puddle.visible = raining && !inside
    },
    toggle(enabled) {
      raining = enabled
      drops.visible = enabled
      puddle.visible = enabled
      road.color.copy(baseRoad).multiplyScalar(enabled ? 0.36 : 1)
      drive.color.copy(baseDrive).multiplyScalar(enabled ? 0.45 : 1)
    },
  }
}
