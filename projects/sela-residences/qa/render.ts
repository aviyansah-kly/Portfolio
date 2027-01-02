import * as T from 'three'
import { homes } from '../src/homes'
import { project } from '../src/projection'
import { buildInterior } from '../src/interior'
import { shadeLayout, paths } from '../src/materials'
import { lighting } from '../src/lights'
import { disposeModel, sky } from '../src/world'
import { buildExterior, street } from '../src/exterior'
import { views } from '../src/state'
const gl = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true })
gl.toneMapping = T.ACESFilmicToneMapping
gl.shadowMap.type = T.PCFSoftShadowMap
const loader = new T.TextureLoader()
async function renderView(code: string, night: boolean, i: number) {
  const home = homes.find((h) => h.code === code)
  const scene = new T.Scene()
  const cut = i === -1
  const width = cut ? 1152 : home ? 1460 : 1250,
    height = cut ? 1152 : home ? 1080 : 1000
  gl.setSize(width, height)
  gl.shadowMap.enabled = !home
  gl.toneMappingExposure = night ? 1.1 : 1.02
  const camera = new T.PerspectiveCamera(60, width / height, 0.045, 380)
  if (home && cut) {
    const { eye, focus, distance, span } = project(home)
    camera.fov = T.MathUtils.radToDeg(2 * Math.atan((span * 0.5) / distance))
    camera.position.set(...eye)
    camera.lookAt(...focus)
  } else {
    const pose = home ? home.cameras[views[i]] : street
    camera.position.set(...pose.eye)
    camera.lookAt(...pose.aim)
    camera.fov = pose.fov
  }
  camera.updateProjectionMatrix()
  const textures = home
    ? await Promise.all(paths(home, cut, night).map((url) => loader.loadAsync(url)))
    : []
  const model = home
    ? shadeLayout(buildInterior(home, cut), home, cut, night, textures)
    : buildExterior(night)
  scene.add(model)
  if (!home) scene.add(lighting(night, false, true))
  if (!home) scene.background = sky(night, false)
  gl.render(scene, camera)
  const data = gl.domElement.toDataURL('image/webp', 0.835)
  disposeModel(model)
  textures.forEach((t) => t.dispose())
  if (scene.background instanceof T.Texture) scene.background.dispose()
  scene.traverse((l) => {
    if (l instanceof T.DirectionalLight) l.shadow.dispose()
  })
  return data.split(',')[1]
}
Object.assign(window, { renderView })
