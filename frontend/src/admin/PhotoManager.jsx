import {useEffect,useRef,useState} from 'react'
import {ArrowLeft,ArrowRight,ImagePlus,Star,Trash2} from 'lucide-react'

export default function PhotoManager({gallery,change}) {
  const urls = useRef(new Set())
  const [problem,setProblem] = useState('')
  const [over,setOver] = useState(false)
  const drag = useRef(null)
  useEffect(()=>()=>{for(const url of urls.current)URL.revokeObjectURL(url)},[])
  function add(files) {
    setProblem('')
    if(!files.length)return
    if(gallery.length+files.length>30)return setProblem('Poți avea maximum 30 de fotografii.')
    for(const f of files){
      if(!['image/jpeg','image/webp','image/png'].includes(f.type))return setProblem('Alege fotografii JPG, PNG sau WebP.')
      if(f.size>15*1024*1024)return setProblem('Fișierul „'+f.name+'” depășește 15 MB.')
    }
    const items = [...files].map((file,i)=>{
      const url = URL.createObjectURL(file)
      urls.current.add(url)
      return {file,url,is_main:!gallery.length && i===0}
    })
    change([...gallery,...items])
  }
  function move(from,to) {
    if(from==null || from===to || to<0 || to>=gallery.length)return
    const copy = [...gallery]
    copy.splice(to,0,copy.splice(from,1)[0])
    change(copy)
  }
  function remove(i) {
    const next = gallery.filter((_,idx)=>idx!==i)
    if(gallery[i].file) {
      URL.revokeObjectURL(gallery[i].url)
      urls.current.delete(gallery[i].url)
    }
    if(next.length && gallery[i].is_main)next[0]={...next[0],is_main:true}
    change(next)
  }
  return <>
    <label className={'drop '+(over?'over':'')} onDragOver={e=>{e.preventDefault();setOver(true)}} onDragLeave={()=>setOver(false)}
      onDrop={e=>{e.preventDefault();setOver(false);add(e.dataTransfer.files)}}>
      <ImagePlus/><strong>Adaugă fotografii</strong>
      <span>JPG, PNG sau WebP · maximum 15 MB / imagine · {gallery.length} din 30</span>
      <input aria-label="Adaugă fotografii" type="file" accept="image/jpeg,image/png,image/webp" multiple
        onChange={e=>{add(e.target.files);e.target.value=''}}/>
    </label>
    {problem&&<p role="alert" className="error">{problem}</p>}
    {!!gallery.length && <><p className="hint">Folosește săgețile sau trage o fotografie pentru a schimba ordinea. Steaua alege coperta.</p>
      <div className="gallery">{gallery.map((p,i)=>
        <div className={'photo '+(p.is_main?'cover':'')} key={p.url} draggable
          onDragStart={e=>{drag.current=i;e.dataTransfer.setData('text/plain',String(i))}}
          onDragEnd={()=>{drag.current=null}} onDragOver={e=>e.preventDefault()}
          onDrop={e=>{e.preventDefault();move(drag.current,i);drag.current=null}}>
          <img src={p.thumbnail_url||p.url} alt={'Fotografia '+(i+1)} draggable={false}/>
          {p.is_main&&<span>Copertă</span>}
          <div className="photo-tools">
            <button type="button" className="icon-btn" aria-label={'Mută la stânga fotografia '+(i+1)} disabled={!i} onClick={()=>move(i,i-1)}><ArrowLeft/></button>
            <button type="button" className="icon-btn" aria-label={'Mută la dreapta fotografia '+(i+1)} disabled={i===gallery.length-1} onClick={()=>move(i,i+1)}><ArrowRight/></button>
            <button type="button" className="icon-btn choose" aria-label={'Alege coperta '+(i+1)} aria-pressed={p.is_main}
              onClick={()=>change(gallery.map((item,k)=>({...item,is_main:i===k})))}><Star/></button>
            <button type="button" className="icon-btn remove" aria-label={'Elimină fotografia '+(i+1)} onClick={()=>remove(i)}><Trash2/></button>
          </div>
        </div>)}</div></>}
  </>
}
