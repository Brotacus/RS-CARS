import {createContext,useContext,useRef,useState} from 'react'
import {Phone,Mail,Clock3,MapPin,ArrowUpRight,X,MessageCircle,Navigation} from 'lucide-react'
import {useResource,facebook,tiktok} from '../api/public'
import {nameOf} from '../api/cars'
import {reveal} from './reveal'

const ContactData=createContext(null)
export function WhatsApp(){
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
    <path d="M3.3 20.8 4.5 16a9 9 0 1 1 3.4 3.45z"/>
    <path fill="currentColor" stroke="none" d="M8.8 6.8c.3 0 .5.1.7.5l1 2.2c.2.4 0 .7-.7 1.5-.2.2-.1.4 0 .6.9 1.4 1.9 2.2 3.1 2.7.3.2.5.1.7-.1l1-1.2c.2-.2.4-.2.7-.1l2.2 1.1c.3.2.3.4.3.6 0 1.6-1.3 2.5-2.8 2.5-2.4 0-5.8-2.6-7.4-5.1-1.6-2.5-.8-4.1-.1-4.8.4-.4.8-.4 1.3-.4Z"/>
  </svg>
}

export function ContactProvider({children}){
  const {data,error}=useResource('/contact')
  const [channel,setChannel]=useState('')
  const modal=useRef(null)
  const open=name=>{setChannel(name);modal.current.showModal()}
  return <ContactData.Provider value={{data:data||{},open,loading:!error&&!data}}>
    {children}
    <dialog ref={modal} className="contact-modal" aria-labelledby="modal-contact" onClick={e=>{if(e.target===modal.current)modal.current.close()}}>
      <div className="row"><h2 id="modal-contact">Contact RS CARS</h2><button className="icon-btn" aria-label="Închide" onClick={()=>modal.current.close()}><X/></button></div>
      <p>{error?'Datele de contact nu s-au încărcat.':'Numărul pentru '+channel+' nu este disponibil momentan.'} Ne poți scrie pe Facebook pentru detalii sau pentru a stabili o vizionare.</p>
      <a className="btn primary" href={facebook} target="_blank" rel="noopener noreferrer">RS CARS pe Facebook <ArrowUpRight/></a>
    </dialog>
  </ContactData.Provider>
}

function number(value=''){
  const raw=value.replace(/\D/g,'').replace(/^00/,'')
  return /^0\d{9}$/.test(raw)?'4'+raw:raw
}

function displayPhone(value){
  return number(value).replace(/^40(\d{3})(\d{3})(\d{3})$/, '0$1 $2 $3')
}

function Channel({value,channel,label,icon,href,style}){
  const {open}=useContext(ContactData)
  const content=<>{icon}<span>{label}</span></>
  const props={className:'cta '+style,'aria-label':label,title:label}
  return value ? <a {...props} href={href}>{content}</a> :
    <button type="button" {...props} onClick={()=>open(channel)}>{content}</button>
}

export function ContactButtons({car}){
  const {data}=useContext(ContactData)
  const tel=number(data.phone),wa=number(data.whatsapp)
  const message=car?'Bună ziua! Aș dori mai multe detalii despre '+[nameOf(car),car.version].filter(Boolean).join(' ')+' ('+car.year+'). '+window.location.origin+'/masini/'+car.slug:
    'Bună ziua! Aș dori mai multe informații despre mașinile RS CARS.'
  return <div className="contact-buttons">
    <Channel value={tel} channel="apeluri" label="Sună" style="outline" icon={<Phone/>} href={'tel:+'+tel}/>
    <Channel value={wa} channel="WhatsApp" label="WhatsApp" style="accent" icon={<WhatsApp/>} href={'https://wa.me/'+wa+'?text='+encodeURIComponent(message)}/>
  </div>
}

export function FloatingContact({car}){
  const {loading}=useContext(ContactData)
  if(loading)return null
  return <aside className="float-contact" aria-label="Contact rapid"><ContactButtons car={car}/></aside>
}

export function SocialLinks(){
  return <div className="social">
    <a target="_blank" rel="noopener noreferrer" href={facebook}><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M22 12a10 10 0 1 0-11.6 9.9v-7H8v-3h2.4V9.7c0-2.7 1.6-4.2 4.1-4.2l2.4.2v2.7h-1.5c-1.3 0-1.7.8-1.7 1.7V12h3l-.5 3h-2.5v6.9A10 10 0 0 0 22 12Z"/></svg>Facebook</a>
    <a target="_blank" rel="noopener noreferrer" href={tiktok}><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13 2h3.5a5.4 5.4 0 0 0 5 5.2v3.5c-2 0-3.8-.6-5-1.6v6.5a6.7 6.7 0 1 1-7-6.7h.9v3.6a3.1 3.1 0 1 0 2.6 3.1Z"/></svg>TikTok</a>
  </div>
}

export function Contacts(){
  const {data,loading}=useContext(ContactData)
  if(loading)return <div className="contact-items contact-pending" aria-label="Se încarcă datele de contact" aria-busy="true"/>
  return <div className="contact-items">
    {[...new Set([data.phone,data.phone_secondary].filter(Boolean))].map(phone=>
      <a key={phone} href={'tel:+'+number(phone)}><Phone/>{displayPhone(phone)}</a>)}
    {data.whatsapp&&<a href={'https://wa.me/'+number(data.whatsapp)}><WhatsApp/>WhatsApp · {displayPhone(data.whatsapp)}</a>}
    {data.email&&<a href={'mailto:'+data.email}><Mail/>{data.email}</a>}
    {data.address&&<a href={data.location?.url || 'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(data.address)} target="_blank" rel="noopener noreferrer"><MapPin/>{data.address}</a>}
    {data.opening_hours&&<span><Clock3/>{data.opening_hours}</span>}
    {!data.phone&&!data.phone_secondary&&!data.whatsapp&&!data.email&&<a href={facebook} target="_blank" rel="noopener noreferrer"><MessageCircle/>Scrie-ne pe Facebook</a>}
  </div>
}

export function Directions(){
  const {data:{address,location},loading}=useContext(ContactData)
  if(loading)return <span className="directions cta" aria-hidden="true"/>
  if(!address)return null
  return <a className="cta accent directions" href={'https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(location?.coordinates || address)}
    target="_blank" rel="noopener noreferrer"><Navigation/>Obține indicații</a>
}

export function LocationMap(){
  const {data:{address,location}}=useContext(ContactData)
  const [show,setShow]=useState(false)
  const target=location?.cid?'cid='+encodeURIComponent(location.cid):'q='+encodeURIComponent(address || '')
  return <div className="map-box">
    {address&&(show?<iframe title="Localizare RS CARS" referrerPolicy="no-referrer" allowFullScreen
      src={'https://www.google.com/maps?'+target+'&hl=ro&z=17&output=embed'}/>:
      <button className="map-preview" onClick={()=>setShow(true)} aria-label="Încarcă harta Google">
        <span className="map-pin"><MapPin/></span>
        <strong>{location?.name || 'RS CARS'}</strong>
        <span className="map-label">{address}</span>
        <span className="cta outline">Încarcă harta Google <ArrowUpRight/></span>
      </button>)}
  </div>
}

export function ContactSection({page=false}){
  const Title=page?'h1':'h2'
  return <section className="shell contact-block" ref={reveal}>
    <div>
      <div className="kicker">Contact RS CARS</div>
      <Title>Vrei să vezi o mașină?</Title>
      <p>Trimite-ne linkul anunțului și stabilim împreună ziua și ora vizionării.</p>
      <Contacts/>
      <Directions/>
    </div>
    <LocationMap/>
  </section>
}
