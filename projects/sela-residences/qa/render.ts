import * as T from 'three'
import { cutFrame, homes } from '../src/homes'
import { buildInterior } from '../src/interior'
import { lighting } from '../src/lights'
import { disposeModel } from '../src/world'
const gl = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
gl.setSize(900, 900)
gl.shadowMap.enabled = true
gl.shadowMap.type = T.PCFSoftShadowMap
gl.toneMapping = T.ACESFilmicToneMapping
Object.assign(window, {
  renderCut: (code: string, night: boolean) => {
    gl.setSize(900, 900)
    const home = homes.find((h) => h.code === code)!
    const { eye, aim, spanX, spanY } = cutFrame(home)
    const r = Math.max(spanX, spanY) * 0.5
    const camera = new T.OrthographicCamera(-r, r, r, -r, 0.1, 80)
    camera.position.set(...eye)
    camera.lookAt(...aim)
    const scene = new T.Scene()
    const suite = buildInterior(home, night, true)
    const lights = lighting(night, true, true, true)
    scene.background = new T.Color(night ? '#393b36' : '#e9e6dc')
    scene.add(suite, lights)
    gl.toneMappingExposure = night ? 1.1 : 1.02
    gl.render(scene, camera)
    const data = gl.domElement.toDataURL('image/webp', 0.78)
    disposeModel(suite)
    lights.traverse((l) => {
      if (l instanceof T.DirectionalLight) l.shadow.dispose()
    })
    return data.split(',')[1]
  },
})
import { buildExterior, street } from '../src/exterior'
import { sky } from '../src/world'
import { views } from '../src/state'
Object.assign(window, {
  renderView: (code: string, night: boolean, i: number) => {
    const home = homes.find((h) => h.code === code)
    const scene = new T.Scene(),
      pose = home ? home.cameras[views[i]] : street
    const width = home ? 1040 : 1250,
      height = home ? 820 : 1000
    const camera = new T.PerspectiveCamera(pose.fov, width / height, 0.055, 350)
    camera.position.set(...pose.eye)
    camera.lookAt(...pose.aim)
    gl.setSize(width, height)
    gl.toneMappingExposure = night ? 1.1 : 1.02
    scene.background = sky(night, !!home)
    const model = home ? buildInterior(home, night, false) : buildExterior(night)
    const lights = lighting(night, !!home, false, true)
    scene.add(model, lights)
    gl.render(scene, camera)
    const data = gl.domElement.toDataURL('image/webp', 0.76)
    disposeModel(model)
    scene.background.dispose()
    lights.traverse((l) => {
      if (l instanceof T.DirectionalLight) l.shadow.dispose()
    })
    return data.split(',')[1]
  },
})
