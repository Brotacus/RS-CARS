import {spawnSync} from 'node:child_process'
const python = process.platform==='win32' ? '.venv\\Scripts\\python.exe' : '.venv/bin/python'
const res = spawnSync(python,['-m','tests.ui_server',...process.argv.slice(2)],{cwd:'../backend',stdio:'inherit'})
if(res.error) throw res.error
process.exitCode = res.status ?? 1
