import {createBrowserRouter, Outlet, useLocation} from 'react-router-dom'
import '@fontsource/barlow-condensed/800-italic.css'
import './styles/public.css'
import './styles/catalog.css'
import './styles/details.css'
import './styles/motion.css'
import {ContactProvider,FloatingContact} from './components/Contact'
import {Header, Footer} from './components/Layout'
import Home from './pages/Home'
import Cars from './pages/Cars'
import CarDetails from './pages/CarDetails'
import {About, Contact, Information, NotFound} from './pages/Information'

function Site(){
  const {pathname}=useLocation()
  return <ContactProvider>
    <div className={'site'+(pathname.startsWith('/masini/')?' has-bar':'')}>
      <a className="skip" href="#continut">Mergi la conținut</a>
      <Header/>
      <main id="continut"><Outlet/></main>
      <Footer/>
      {!pathname.startsWith('/masini/')&&<FloatingContact/>}
    </div>
  </ContactProvider>
}

export const router = createBrowserRouter([{path:'/',element:<Site/>,children:[
  {index:true,element:<Home/>},
  {path:'masini',element:<Cars/>},
  {path:'masini/:slug',element:<CarDetails/>},
  {path:'despre-noi',element:<About/>},
  {path:'contact',element:<Contact/>},
  {path:'confidentialitate',element:<Information/>},
  {path:'cookies',element:<Information cookies/>},
  {path:'*',element:<NotFound/>}
]}])
