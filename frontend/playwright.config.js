import {defineConfig} from '@playwright/test'
import {existsSync} from 'node:fs'

const baseURL = process.env.RS_E2E_URL
if(!baseURL || !process.env.RS_E2E_SECRET) throw new Error('Rulează npm run test:admin.')
export default defineConfig({
  workers:1, timeout:45000, testDir:'./tests', reporter:'list',
  use:{baseURL,channel:existsSync('C:/Program Files/Google/Chrome/Application/chrome.exe')?'chrome':undefined},
  projects:[{name:'desktop',use:{viewport:{width:1440,height:940}}},
            {name:'mobil',use:{viewport:{width:390,height:844},isMobile:true,hasTouch:true}}]
})
