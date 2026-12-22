// One observer for the entire catalogue. React 19 calls the returned cleanup on unmount.
let observer

export function reveal(node){
  if(!node || !window.IntersectionObserver || matchMedia('(prefers-reduced-motion: reduce)').matches)return
  observer??=new IntersectionObserver(entries=>{
    for(const entry of entries){
      if(!entry.isIntersecting)continue
      entry.target.dataset.reveal='visible'
      observer.unobserve(entry.target)
    }
  })
  node.dataset.reveal='waiting'
  observer.observe(node)
  return ()=>{
    observer.unobserve(node)
    delete node.dataset.reveal
  }
}
