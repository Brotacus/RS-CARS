import {ArrowRight} from 'lucide-react'
import {ContactSection,SocialLinks} from '../components/Contact'
import {reveal} from '../components/reveal'

export function About(){
  return <div className="shell info-page" ref={reveal}>
    <div className="about-copy">
      <div className="kicker">Despre noi</div>
      <h1>RS CARS</h1>
      <p>La RS CARS găsești autoturisme rulate. Poți începe cu bugetul pe care îl ai în minte sau cu o marcă preferată. În fiecare anunț găsești prețul în euro, kilometrajul, motorizarea și dotările mașinii.</p>
      <h2>Cum stabilești o vizionare?</h2>
      <p>Alege o mașină și trimite-ne linkul anunțului. Îți confirmăm disponibilitatea, discutăm detaliile care te interesează și stabilim când poți veni să o vezi.</p>
      <a className="cta accent" href="/masini">Vezi mașinile <ArrowRight/></a>
      <SocialLinks/>
    </div>
    <img src="/images/hero.webp" alt="Autoturism sport, vedere din spate"/>
  </div>
}

export function Contact(){
  return <div className="contact-page"><ContactSection page/></div>
}

export function Information({cookies}){
  return <article className="shell reading" ref={reveal}>
    <div className="kicker">RS CARS</div>
    {cookies?<><h1>Politica de cookie-uri</h1>
      <h2>Catalogul public</h2>
      <p>Poți căuta mașini fără un cont. Site-ul RS CARS nu folosește cookie-uri de publicitate sau de analiză. Opțiunile de filtrare apar în adresa paginii, astfel încât poți păstra sau trimite căutarea.</p>
      <h2>Administrare</h2>
      <p>La autentificarea unui administrator, cookie-ul de sesiune „rs_session” menține accesul la funcțiile de administrare pentru cel mult opt ore. Deconectarea închide sesiunea. Blocarea cookie-urilor din setările browserului împiedică autentificarea.</p>
      <h2>Servicii externe</h2>
      <p>Harta Google, atunci când este disponibilă, se încarcă doar după ce apeși pe butonul dedicat. Platformele externe pe care le deschizi pot folosi propriile cookie-uri. Le poți controla din setările browserului.</p>
    </>:<><h1>Politica de confidențialitate</h1>
      <h2>Vizitarea catalogului</h2>
      <p>RS CARS afișează anunțurile fără să îți solicite un cont. Pentru a transmite paginile și a verifica funcționarea serviciului, serverul primește adresa IP, data și ora, adresa solicitată și informațiile tehnice ale cererii. Aceste informații pot apărea în jurnalele serverului.</p>
      <h2>Comunicarea cu noi</h2>
      <p>Dacă ne contactezi, folosim informațiile pe care ni le trimiți pentru a-ți răspunde și a organiza vizionarea. Când deschizi WhatsApp, mesajul cu mașina și linkul ei poate fi editat înainte de trimitere.</p>
      <h2>Platforme externe</h2>
      <p>Facebook, TikTok, WhatsApp și Google Maps primesc date despre conexiune când le accesezi. Fiecare serviciu are propria politică de confidențialitate. Vezi și <a href="/cookies">politica de cookie-uri</a>.</p>
      <h2>Întrebări despre date</h2>
      <p>Ne poți trimite o solicitare privind datele tale, inclusiv pentru acces, corectare sau ștergere, folosind <a href="/contact">pagina de contact</a>.</p>
    </>}
  </article>
}

export function NotFound(){
  return <div className="shell centered"><div className="kicker">404</div><h1>Pagina nu a fost găsită</h1>
    <p>Este posibil ca anunțul să nu mai fie disponibil.</p><a className="cta accent" href="/masini">Vezi mașinile <ArrowRight/></a></div>
}
