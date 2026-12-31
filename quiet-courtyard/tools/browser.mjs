import {chromium} from 'playwright-core'
export const launch=()=>chromium.launch({
  executablePath:process.env.CHROME_PATH || undefined,
  args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-dev-shm-usage']
})
