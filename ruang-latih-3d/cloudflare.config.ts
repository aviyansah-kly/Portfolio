import {defineConfig} from 'cf/config'

export default defineConfig({
  worker: {
    name: 'ruang-latih-3d-preview',
    compatibilityDate: '2026-12-01',
    assets: {notFoundHandling: 'none'},
  },
})
