import {test,expect} from '@playwright/test'

async function snapshot(page,info,name){
  await page.evaluate(async()=>{
    await document.fonts.ready
    await Promise.all([...document.images].filter(el=>el.loading!=='lazy').map(el=>el.decode()))
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
    await Promise.all(document.getAnimations().filter(a=>a.effect.getTiming().iterations!==Infinity)
      .map(a=>a.finished.catch(()=>{})))
  })
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width)
  await page.screenshot({path:info.outputPath(name+'.png')})
}

test('showroom',async({page},info)=>{
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  await page.goto('/')
  const cars=page.locator('.vehicle-main')
  await expect(cars).toHaveCount(6)
  await expect(page.locator('.quick-field option[value=BMW]')).toHaveCount(1)
  await snapshot(page,info,'home')
  await page.getByLabel('Imaginea următoare').click()
  await expect(page.locator('.showroom-img')).toHaveAttribute('src',/showroom-1/)
  await page.getByLabel('Imaginea anterioară').click()
  await expect(page.locator('.site-head').getByRole('link',{name:'WhatsApp'})).toHaveAttribute('href',/^https:\/\/wa.me\/40743333327\?text=/)
  await page.locator('[name=make]').selectOption('BMW')
  await expect(page.locator('[name=model] option')).toHaveCount(3)
  await page.locator('[name=model]').selectOption('320d')
  await page.locator('[name=price_max]').selectOption('25000')
  await page.getByText('Caută mașini').click()
  await expect(page).toHaveURL(/masini\?make=BMW&model=320d&price_max=25000/)
  await expect(cars).toHaveCount(1)
  await page.getByText('Șterge toate filtrele').click()
  await expect(cars).toHaveCount(6)
  await snapshot(page,info,'catalog')
  await page.getByLabel('Ordonare').selectOption('price_asc')
  await expect(cars.first()).toContainText('Škoda')
  const mobile=info.project.name==='mobil'
  if(mobile)await page.locator('.toggle-filter').click()
  const filters=page.locator('.car-filters')
  await filters.getByLabel('Preț (€) minim').fill('24000')
  await filters.getByLabel('Preț (€) maxim').fill('20000')
  await filters.getByText('Aplică filtrele').click()
  await expect(filters.getByRole('alert')).toBeVisible()
  await filters.getByLabel('Preț (€) maxim').fill('26000')
  await filters.getByText('Aplică filtrele').click()
  await expect(cars).toHaveCount(2)
  await cars.first().click()
  await expect(page.locator('.buy-panel h1')).toHaveText('Audi A6')
  await expect(page).toHaveTitle(/Audi A6/)
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content',/Audi A6/)
  await expect(page.locator('.details-part .vehicle-main').first()).toBeVisible()
  await snapshot(page,info,'details')
  await page.getByRole('button',{name:'Fotografia următoare'}).click()
  await expect(page.locator('.photo-count').first()).toContainText('2 / 2')
  await page.getByRole('button',{name:'Mărește fotografia'}).click()
  await page.keyboard.press('ArrowLeft')
  await expect(page.locator('.zoom .photo-count')).toContainText('1 / 2')
  await page.keyboard.press('Escape')
  const frame=page.locator('.gallery-frame').first()
  await frame.dispatchEvent('touchstart',{touches:[{identifier:1,clientX:275,clientY:120}]})
  await frame.dispatchEvent('touchend',{changedTouches:[{identifier:1,clientX:55,clientY:123}]})
  await expect(page.locator('.photo-count').first()).toContainText('2 / 2')
  await expect(frame.locator('.gallery-slide:not(.previous) [role=img]')).toHaveAttribute('aria-label',/fotografia 2/)
  if(mobile)await page.getByRole('button',{name:'Deschide meniul'}).click()
  await page.locator('.site-nav a[href="/despre-noi"]').click()
  await expect(page.locator('.info-page h1')).toHaveText('RS CARS')
  await page.locator('.site-footer a[href="/contact"]').click()
  await expect(page.locator('.contact-page h1')).toBeVisible()
  await snapshot(page,info,'contact')
  for(const path of ['/confidentialitate','/cookies']){
    await page.goto(path)
    await expect(page.locator('h1')).toBeVisible()
  }
  expect((await page.goto('/masini/anunt-inexistent')).status()).toBe(404)
  await expect(page.locator('h1')).toHaveText('Pagina nu a fost găsită')
  expect(errors).toEqual([])
})

test('contact și ecrane înguste',async({page},info)=>{
  await page.route('**/api/contact',route=>route.fulfill({json:{phone:'0700 000 000',whatsapp:'+40 700 000 000',address:'București',opening_hours:'Luni – vineri',email:'exemplu@example.invalid'}}))
  await page.route('https://www.google.com/**',r=>r.abort())
  await page.goto('/')
  await expect(page.locator('a[href="tel:+40700000000"]').first()).toBeVisible()
  await expect(page.locator('iframe')).toHaveCount(0)
  await page.locator('.contact-block').getByText('Încarcă harta Google').click()
  await expect(page.locator('iframe')).toHaveAttribute('src',/maps\?q=Bucure/)
  const widths=info.project.name==='mobil'?[320,360,414,500]:[720,768,920,1024,1280,1920]
  for(const path of ['/','/masini','/masini/bmw-320d-m-sport-2020-1']){
    await page.goto(path)
    await expect(page.locator('h1')).toBeVisible()
    for(const width of widths){
      await page.setViewportSize({width,height:800})
      expect(await page.evaluate(()=>document.documentElement.scrollWidth),path+' la '+width).toBeLessThanOrEqual(width)
      if(path==='/' && [320,500,768,1024,1920].includes(width))await snapshot(page,info,'home-'+width)
    }
  }
  const link=await page.locator('.buy-actions a.accent').getAttribute('href')
  expect(link).toContain('wa.me/40700000000')
  expect(decodeURIComponent(link)).toContain(page.url())
  expect(decodeURIComponent(link)).toContain('BMW 320d')
})

test('specificații, descriere și dotări',async({page},info)=>{
  const slug='bmw-320d-m-sport-2020-1'
  const api='/api/cars/'+slug
  const record=await (await page.request.get(api)).json()
  const description='Primul paragraf.\nAl doilea rând.\n\nAl doilea paragraf.\nDescriere detaliată.\nUltimul rând.'
  const item={...record,first_registration:'2021-04',owner_count:0,country_of_origin:'România',
    registered:false,description,features:[
      {id:1,name:'ABS',category:'Siguranță'},
      {id:2,name:'Bluetooth',category:'Audio și conectivitate'},
      {id:3,name:'Scaune încălzite',category:'Confort'},
      {id:4,name:'Volan încălzit',category:'Confort'}
    ]}
  await page.route('**'+api,route=>route.fulfill({json:item}))
  await page.goto('/masini/'+slug)
  const grid=page.locator('.specifications dl')
  await expect(grid.locator('dt')).toHaveText([
    'Anul fabricației','Data primei înmatriculări','Capacitate cilindrică','Transmisie','Kilometraj',
    'Caroserie','Combustibil','Putere','Culoare','Număr de locuri','Tracțiune','Număr de proprietari',
    'Țara de origine','Normă de poluare','Înmatriculată'
  ])
  await expect(grid.locator('dd').nth(1)).toHaveText('04/2021')
  await expect(grid.locator('dd').nth(11)).toHaveText('0')
  await expect(grid.locator('dd').last()).toHaveText('Nu')
  const clip=page.locator('.description-clip')
  const toggle=page.locator('.read-more')
  await expect(toggle).toHaveText('Citește mai mult')
  await expect(clip.locator('p')).toHaveCSS('white-space','pre-wrap')
  expect(await clip.evaluate(e=>e.clientHeight/parseFloat(getComputedStyle(e.firstChild).lineHeight))).toBeCloseTo(4,1)
  await toggle.click()
  await expect(toggle).toHaveText('Citește mai puțin')
  await expect.poll(()=>clip.evaluate(e=>e.clientHeight>=e.scrollHeight)).toBe(true)
  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-expanded','false')
  await expect.poll(()=>clip.evaluate(e=>e.clientHeight<e.scrollHeight)).toBe(true)
  await expect(page.locator('.equipment h2')).toHaveText(['Audio și conectivitate','Confort','Siguranță'])
  const widths=info.project.name==='mobil'?[[320,1],[360,2],[390,2]]:[[768,2],[1024,3],[1440,3]]
  for(const [width,columns] of widths){
    await page.setViewportSize({width,height:900})
    const count=el=>getComputedStyle(el).gridTemplateColumns.split(' ').length
    expect(await grid.evaluate(count)).toBe(columns)
    expect(await page.locator('.equipment ul').first().evaluate(count)).toBe(width<740?1:2)
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
  }
  await grid.scrollIntoViewIfNeeded()
  await snapshot(page,info,'grila')
  Object.assign(item,{registered:null,first_registration:null,owner_count:null,country_of_origin:null,
    emission_standard:'Neprecizată',engine_capacity:null,drivetrain:'Neprecizată',description:'Text scurt.',features:[]})
  await page.reload()
  await expect(grid.locator('dt')).toHaveCount(8)
  await expect(toggle).toHaveCount(0)
  await expect(page.locator('.equipment')).toHaveCount(0)
})

test('datele de contact și harta la cerere',async({page})=>{
  const address='Str. Ana Argeseanu 2, 237410 Slătioara, Județul Olt, România'
  await page.route('https://www.google.com/**',r=>r.abort())
  for(const path of ['/','/contact']){
    await page.goto(path)
    await expect(page.locator('iframe')).toHaveCount(0)
    for(const selector of ['.contact-block','.site-footer']){
      const section=page.locator(selector)
      await expect(section.getByText('0721 453 376',{exact:true})).toHaveAttribute('href','tel:+40721453376')
      await expect(section.getByText('0743 333 327',{exact:true})).toHaveAttribute('href','tel:+40743333327')
      await expect(section.getByText('WhatsApp · 0743 333 327')).toHaveAttribute('href','https://wa.me/40743333327')
      await expect(section.locator('.contact-items').getByText(address)).toHaveAttribute('href','https://maps.app.goo.gl/dmTNkeDmWobAemkC9')
      await expect(section.locator('.map-preview strong')).toHaveText('RS Auto Rulate')
      const url=new URL(await section.getByText('Obține indicații').getAttribute('href'))
      expect(url.pathname).toBe('/maps/dir/')
      expect(url.searchParams.get('destination')).toBe('44.3920196,24.3232767')
      await section.getByText('Încarcă harta Google').click()
      await expect(section.locator('iframe')).toHaveAttribute('src','https://www.google.com/maps?cid=1002073717191673569&hl=ro&z=17&output=embed')
    }
  }
})

test('încărcare, derulare și mișcare redusă',async({page})=>{
  let release
  const gate=new Promise(resolve=>{release=resolve})
  await page.route('**/api/cars?*',async route=>{await gate;await route.continue()})
  await page.goto('/')
  await expect(page.locator('.loading-card')).toHaveCount(6)
  release()
  await expect(page.locator('.vehicle')).toHaveCount(6)
  await page.evaluate(()=>document.fonts.ready)
  const before=await page.locator('main').evaluate(el=>el.offsetTop)
  await page.locator('.vehicle').last().scrollIntoViewIfNeeded()
  await expect(page.locator('.site-head')).toHaveClass(/compact/)
  await expect(page.locator('.vehicle').last()).toHaveAttribute('data-reveal','visible')
  await expect(page.locator('.float-contact a.outline')).toHaveAttribute('href','tel:+40721453376')
  await expect(page.locator('.float-contact')).toBeVisible()
  expect(await page.locator('main').evaluate(el=>el.offsetTop)).toBe(before)
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.reload()
  await expect(page.locator('.vehicle')).toHaveCount(6)
  await expect(page.locator('.vehicle').last()).toHaveCSS('opacity','1')
  await expect(page.locator('.banner-copy h1')).toHaveCSS('animation-name','none')
  expect(await page.evaluate(()=>document.getAnimations().length)).toBe(0)
})

test('publicare din admin, paginare și metadate',async({page,request},info)=>{
  const login=await request.post('/api/auth/login',{data:{username:'tester',password:process.env.RS_E2E_SECRET}})
  expect(login.ok()).toBe(true)
  const headers={'X-CSRF-Token':(await login.json()).csrf_token}
  const created=[]
  const vin='UU1HSDAC123456789'
  try{
    for(let i=0;i<4;i++){
      const car={make:'Dacia',model:'Duster',year:2022,mileage:12300,price_cents:1695000,
        fuel:'Benzină',drivetrain:'4x4',gearbox:'Manuală',body_type:'SUV',power_hp:130,color:'Gri',seats:5,
        emission_standard:'Euro 6',vin:i===3?vin:null,tiktok_url:'https://www.tiktok.com/@rs.autoturisme.ru/video/123456789'}
      const res=await request.post('/api/admin/cars',{headers,data:car})
      expect(res.ok()).toBe(true)
      created.push(await res.json())
    }
    const last=created.at(-1)
    const image=await request.get('/images/hero.webp')
    const upload=await request.post('/api/admin/cars/'+last.id+'/photos',{headers,
      multipart:{files:{name:'exemplu.webp',mimeType:'image/webp',buffer:await image.body()}}})
    expect(upload.ok()).toBe(true)
    const photo=(await upload.json())[0]
    await page.goto('/masini')
    const cards=page.locator('.vehicle-main')
    await expect(cards).toHaveCount(9)
    await expect(cards.first()).toContainText('Dacia Duster')
    await expect(cards.first().locator('img')).toHaveAttribute('src',photo.thumbnail_url)
    await page.getByLabel('Pagina următoare').click()
    await expect(cards).toHaveCount(1)
    await page.getByLabel('Pagina anterioară').click()
    await expect(cards).toHaveCount(9)
    await cards.first().click()
    await expect(page.locator('.buy-panel h1')).toHaveText('Dacia Duster')
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content',info.project.use.baseURL+photo.url)
    await expect(page.getByText('Vezi pe TikTok')).toHaveAttribute('href',last.tiktok_url)
    expect(await page.content()).not.toContain(vin)
    expect((await request.get('/api/cars/'+last.slug)).ok()).toBe(true)
    expect(await (await request.get('/api/cars/'+last.slug)).text()).not.toContain(vin)
    expect(await (await request.get('/sitemap.xml')).text()).toContain(last.slug)
    await snapshot(page,info,'anunt')
  }finally{
    for(const c of created)await request.delete('/api/admin/cars/'+c.id+'?confirm=true',{headers})
    await request.post('/api/auth/logout',{headers})
  }
})
