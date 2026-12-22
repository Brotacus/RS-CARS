import {createRoot} from 'react-dom/client'
import {RouterProvider} from 'react-router-dom'
import '@fontsource-variable/manrope'
import './styles/global.css'

const root = createRoot(document.getElementById('root'))
function mount({router}){
  root.render(<RouterProvider router={router}/>)
}
if (/^\/admin(\/|$)/.test(window.location.pathname)) {
  document.title = 'Administrare · RS CARS'
  import('./App').then(mount)
} else {
  import('./PublicApp').then(mount)
}
