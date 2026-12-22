import {ArrowRight} from 'lucide-react'
import {useResource} from '../api/public'
import Hero from '../components/Hero'
import QuickSearch from '../components/QuickSearch'
import {Grid,RequestState} from '../components/CarCard'
import {ContactSection} from '../components/Contact'
import {reveal} from '../components/reveal'

export default function Home(){
  const latest=useResource('/cars?sort=newest&page_size=6')
  return <>
    <Hero/>
    <QuickSearch/>
    <section className="shell home-latest">
      <div className="title-row" ref={reveal}><h2 className="slashes">Ultimele mașini adăugate</h2>
        <a href="/masini">Vezi toate <ArrowRight/></a></div>
      {!latest.data?<RequestState result={latest} count={6}/>:latest.data.total?<Grid items={latest.data.items}/>:
        <p>Momentan nu sunt anunțuri. Contactează-ne pentru detalii despre următoarele mașini.</p>}
    </section>
    <ContactSection/>
  </>
}
