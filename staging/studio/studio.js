const drawing = document.querySelector('.drawing');
const views = document.querySelectorAll('[data-view]');
if (views.length) {
  const filters = document.querySelectorAll('[data-scope]');
  const lucky = document.querySelector('#lucky');
  function showWork() {
    const view = new URLSearchParams(location.search).get('view')==='objects' ? 'objects' : 'projects';
    let scope = location.hash.slice(1);
    if (scope==='research') scope='cs';
    if (![...filters].some(b=>b.dataset.scope===scope)) scope=view==='projects'?'cs':'all';
    for (const button of views) {
      const selected=button.dataset.view===view;
      button.setAttribute('aria-pressed',String(selected));
      document.getElementById(button.dataset.view).hidden=!selected;
    }
    filters.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.scope===scope)));
    const upcoming=document.querySelector('#upcoming');
    const pending=[...upcoming.querySelectorAll('li')];
    pending.forEach(item=>item.hidden=scope!=='all' && item.dataset.line!==scope);
    upcoming.hidden=view==='objects'||pending.every(item=>item.hidden);
    const items = [...document.getElementById(view).querySelectorAll('[data-line]')];
    items.forEach(item=>item.hidden=scope!=='all' && !item.dataset.line.split(' ').includes(scope));
    const visible = items.filter(item=>!item.hidden);
    document.querySelector('#count').textContent=visible.length+' '+(visible.length===1 ? view.slice(0,-1) : view);
    lucky.hidden=view!=='objects'||visible.length<2;
    lucky.onclick=()=>{
      let previous;
      try { previous=sessionStorage.getItem('lastObject'); } catch {}
      const pool=visible.filter(item=>item.href!==previous);
      const choice=pool[Math.floor(Math.random()*pool.length)];
      try { sessionStorage.setItem('lastObject',choice.href); } catch {}
      location.assign(choice.href);
    };
  }
  for (const button of [...views,...filters]) {
    button.onclick=()=>{
      const url = new URL(location.href);
      if (button.dataset.view) url.searchParams.set('view',button.dataset.view);
      else url.hash=button.dataset.scope;
      if (url.href!==location.href) history.pushState(null,'',url);
      showWork();
    };
  }
  window.addEventListener('popstate',showWork);
  window.addEventListener('hashchange',showWork);
  showWork();
}

// Compute both filters on the same small crop, once, so switching is instantaneous.
function prepareImage(lab) {
  const image=new Image(),panel=lab.querySelector('.display');
  const buffer=document.createElement('canvas'),ctx=buffer.getContext('2d');
  const w=buffer.width=480,h=buffer.height=228;
  const frames=[];
  panel.replaceChildren(buffer);
  buffer.setAttribute('role','img');
  let current=0;
  function show(index){
    current=index;
    if(frames[index])ctx.putImageData(frames[index],0,0);
    buffer.setAttribute('aria-label',['Humanscapes Habitat in grayscale','Blurred building','Edges of the building'][index]);
  }
  image.onload=()=>{
    const k=Math.max(w/image.width,h/image.height);
    ctx.drawImage(image,(w-image.width*k)/2,(h-image.height*k)/2,image.width*k,image.height*k);
    const data=ctx.getImageData(0,0,w,h).data;
    const intensity=Float32Array.from({length:w*h},(_,i)=>.299*data[i*4]+.587*data[i*4+1]+.114*data[i*4+2]);
    for(let i=0;i<3;i++)frames.push(ctx.createImageData(w,h));
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const at=y*w+x,v=intensity[at];
      let sum=0;
      for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
        sum+=intensity[Math.max(0,Math.min(h-1,y+j))*w+Math.max(0,Math.min(w-1,x+i))];
      }
      [v,sum/9,Math.abs(v*9-sum)].forEach((value,n)=>{
        const d=frames[n].data;
        d[4*at]=d[4*at+1]=d[4*at+2]=value;d[4*at+3]=255;
      });
    }
    show(current);
  };
  image.src=document.querySelector('img[src$="/humanscapes/building.jpg"]').src;
  return show;
}
function render(topic,index,weights) {
  let art='';
  let caption='';
  const blue=topic==='gpu-matmul'?'#8cc6d5':topic==='shape-grammars'?'#693b37':topic==='pytorch-course'?'#325869':'#613d76', ink=topic==='gpu-matmul'?'#fff2cc':'#20342f', muted='#454847', orange='#ee8651';
  function rect(x,y,w,h,fill) {
    art+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+fill+'"/>';
  }
  function label(x,y,text,color=ink) {
    art+='<text x="'+x+'" y="'+y+'" font-size="18" text-anchor="middle" fill="'+color+'">'+text+'</text>';
  }
  if (topic==='transformers') {
    const words=['fold','the','map','in','half'];
    words.forEach((word,i)=>{
      label(115+70*i,24,word,i===index ? blue : ink);
      label(45,59+36*i,word,i===index ? blue : ink);
      words.forEach((_,j)=>{
        if(j>i)return;
        const w=weights[i][j];
        const strength=.07+.93*Math.sqrt(w);
        rect(82+j*70,37+i*36,66,32,'rgba(89,49,110,'+strength*(i===index?1:.31)+')');
        if(i===index)label(115+j*70,59+i*36,Math.round(100*w)+'%',strength>.59?'white':ink);
      });
    });
    caption='“'+words[index]+'” attends to '+words.slice(0,index+1).map((w,j)=>w+' '+Math.round(100*weights[index][j])+'%').join(', ')+'.';
  } else if (topic==='gpu-matmul') {
    const size=[1,2,4,8][index];
    ['A','B','C'].forEach((name,m)=>{
      label(88+m*169,29,name);
      for (let y=0;y<8;y++) for(let x=0;x<8;x++) {
        const active=m===0 ? y<size : m===1 ? x<size : x<size && y<size;
        rect(16+m*169+x*18,48+y*18,16,16,active ? [blue,orange,ink][m] : muted);
      }
    });
    caption='For the 8 × 8 product, '+(1024/size)+' input loads across all blocks before caching. Each block computes '+size+' × '+size+' outputs.';
  } else if (topic==='shape-grammars') {
    const t=index/100;
    for(const [col,steps] of [1,4,9].entries()){
      let points=[[0,0],[138,0],[138,138],[0,138]];
      art+='<g transform="translate('+(14+col*167)+' 18)">';
      for(let i=0;i<=steps;i++){
        art+='<polygon points="'+points.map(p=>p.join(',')).join(' ')+'" fill="'+(i===steps?'#ee8558':i%2?'#f5d0ac':'#fcede0')+'" stroke="#793528" stroke-width="1.6"/>';
        points=points.map(([x,y],j)=>[x+t*(points[(j+1)%4][0]-x),y+t*(points[(j+1)%4][1]-y)]);
      }
      label(69,193,steps+(steps===1?' step':' steps'),'#793528');
      art+='</g>';
    }
    caption='Mark '+index+'% along every side. Join the marks and repeat on the new square.';
  } else if (topic==='cv-basics') {
    caption=['Humanscapes Habitat, Auroville. Grayscale input.','A 3 × 3 mean softens each edge.','The eight-neighbor Laplacian picks out abrupt changes in brightness.'][index];
  } else {
    const layers=[[110],[40,110,180],[40,110,180],[110]];
    for(let i=0;i<3;i++) for(const a of layers[i]) for(const b of layers[i+1]) {
      const start=55+i*130;
      art+='<path d="M'+start+' '+a+' L'+(start+130)+' '+b+'" stroke="#94a8c5" fill="none"/>';
      const from=index?[start+130,b]:[start,a],to=index?[start,a]:[start+130,b];
      const delay=(index?2-i:i)*.28;
      art+='<path class="pulse" d="M'+from.join(' ')+' L'+to.join(' ')+'" fill="none" stroke-width="1.6" stroke="'+(index?orange:blue)+'" stroke-dasharray="240" style="animation-delay:'+delay+'s"/>';
      const x=start+65, y=(a+b)/2, direction=index?-1:1;
      art+='<path transform="translate('+x+' '+y+') rotate('+Math.atan2(b-a,130)*180/Math.PI+')" d="M'+(-6*direction)+' -4 L'+(6*direction)+' 0 L'+(-6*direction)+' 4Z" fill="'+(index?orange:blue)+'"/>';
    }
    layers.forEach((ys,i)=>ys.forEach(y=>art+='<circle cx="'+(55+130*i)+'" cy="'+y+'" r="13" fill="'+(index?orange:blue)+'"/>'));
    ['Input','Hidden','Hidden','Output'].forEach((word,i)=>label(55+130*i,216,word));
    caption=index?'Gradients travel back from the loss toward earlier layers.':'Inputs travel through the hidden layers to produce a prediction.';
  }
  return {art,caption};
}
const options={
  transformers:['fold','the','map','in','half'],
  'gpu-matmul':['1 × 1','2 × 2','4 × 4','8 × 8'],
  'cv-basics':['Original','Blur','Edges'],
  'pytorch-course':['Forward','Backward']
};
for (const lab of document.querySelectorAll('.lab')) {
  const topic=lab.dataset.demo;
  const weights=JSON.parse(lab.dataset.weights || 'null');
  const controls=lab.querySelector('.controls');
  const photo=topic==='cv-basics'?prepareImage(lab):null;
  let cost;
  if(topic==='gpu-matmul'&&document.body.classList.contains('page-writing')){
    cost=document.createElement('div');
    cost.className='reuse';
    cost.innerHTML='Input loads <b></b><span><i></i></span>';
    lab.querySelector('.copy').append(cost);
  }
  const update=index=>{
    if(cost){
      const n=2**index;
      cost.querySelector('b').textContent=1024/n;
      cost.querySelector('i').style.width=100/n+'%';
    }
    const result=render(topic,index,weights);
    if(photo)photo(index);else lab.querySelector('.display').innerHTML='<svg viewBox="0 0 500 220" role="img" aria-label="'+result.caption+'">'+result.art+'</svg>';
    lab.querySelector('output').textContent=result.caption;
    controls.querySelectorAll('button').forEach((button,i)=>button.setAttribute('aria-pressed',String(i===index)));
  };
  if(topic==='shape-grammars'){
    controls.innerHTML='<input type="range" aria-label="Distance along each side in percent" min="5" max="50" value="22">';
    controls.firstChild.oninput=event=>update(Number(event.target.value));
    update(22);
  } else {
    options[topic].forEach((name,i)=>{
      const button=document.createElement('button');
      button.textContent=name;
      button.onclick=()=>update(i);
      controls.append(button);
    });
    update(['transformers','gpu-matmul'].includes(topic)?2:0);
  }
}

const edges=document.querySelector('#edges');
if(edges){
  const canvas=document.querySelector('.print canvas');
  const ctx=canvas.getContext('2d');
  const photo=new Image();
  const {width:w,height:h}=canvas;
  edges.disabled=true;
  photo.onload=()=>{
    const k=Math.max(w/photo.width,h/photo.height);
    const draw=()=>ctx.drawImage(photo,(w-k*photo.width)/2,(h-k*photo.height)/2,k*photo.width,k*photo.height);
    draw();
    const pixels=ctx.getImageData(0,0,w,h);
    const gray=Float32Array.from({length:w*h},(_,i)=>.299*pixels.data[4*i]+.587*pixels.data[4*i+1]+.114*pixels.data[4*i+2]);
    for(let i=0;i<gray.length;i++){
      const border=i<w||i>=w*(h-1)||i%w===0||i%w===w-1;
      const v=border?0:Math.abs(8*gray[i]-gray[i-w-1]-gray[i-w]-gray[i-w+1]-gray[i-1]-gray[i+1]-gray[i+w-1]-gray[i+w]-gray[i+w+1]);
      pixels.data.fill(v,4*i,4*i+3);
    }
    edges.disabled=false;
    const wipe=document.querySelector('#wipe');
    function reveal(percent){
      draw();
      const x=Math.round(w*percent/100);
      if(x<w)ctx.putImageData(pixels,0,0,x,0,w-x,h);
      if(x>0 && x<w){
        ctx.fillStyle='#fff';ctx.fillRect(x-1,0,3,h);
        ctx.beginPath();ctx.arc(x,h/2,19,0,Math.PI*2);ctx.fill();
        ctx.fillStyle='#333';
        for(const d of [-1,1]){
          ctx.beginPath();ctx.moveTo(x+d*12,h/2);
          ctx.lineTo(x+d*4,h/2-7);ctx.lineTo(x+d*4,h/2+7);ctx.fill();
        }
      }
      wipe.value=percent;
      wipe.setAttribute('aria-valuetext',(100-percent)+'% edges');
      edges.textContent=percent<50?'Show photo':'Show edges';
    }
    wipe.oninput=()=>reveal(Number(wipe.value));
    edges.onclick=()=>reveal(wipe.value<50?100:0);
    reveal(66);
  };
  const card=canvas.closest('.print'),link=card.querySelector('.rail a');
  const pile=document.createElement('div');
  pile.className='studies';card.replaceWith(pile);pile.append(card);
  function study(item,index,title,file){
    item.className='print study';
    item.dataset.study=index;
    if(index){
      item.innerHTML='<canvas width="560" height="288"></canvas><div class="rail"><a>Read</a><button type="button"></button></div>';
      item.querySelector('a').href=new URL(file,link.href);
      pile.append(item);
    }
    item.querySelector('a').textContent=title;
    item.querySelector('a').setAttribute('aria-label','Read '+title);
    return [item.querySelector('canvas'),item.querySelector('button')];
  }
  study(card,0,'Edge detection');

  const [tile,inscribe]=study(document.createElement('div'),1,'Shape grammar','shape-grammars.html');
  const [tokens,advance]=study(document.createElement('div'),2,'Attention','transformers.html');
  const words=['fold','the','map','in','half'];
  const weights=JSON.parse(document.querySelector('[data-demo=transformers]').dataset.weights);
  let levels=7,token=2;
  function square(){
    const pen=tile.getContext('2d');
    pen.fillStyle='#fae3ca';pen.fillRect(0,0,w,h);
    pen.save();pen.translate(w/2,h/2);
    for(let i=0;i<=levels;i++){
      pen.fillStyle=i===levels?'#ed623b':i%2?'#f7e6d2':'#aa4629';
      pen.fillRect(-129,-129,258,258);
      pen.rotate(Math.atan(1/3));pen.scale(Math.sqrt(10)/4,Math.sqrt(10)/4);
    }
    pen.restore();
    pen.fillStyle='#80311d';pen.font='26px monospace';pen.fillText('×'+levels,18,260);
    tile.setAttribute('aria-label',levels+' successive inscribed squares');
    inscribe.textContent=levels===10?'Reset':'Inscribe';
  }
  function arcs(){
    const pen=tokens.getContext('2d');
    pen.fillStyle='#e3d9fa';pen.fillRect(0,0,w,h);
    const x=i=>60+110*i;
    pen.textAlign='center';
    const row=weights[token];
    row.forEach((v,i)=>{
      if(i>token||!v)return;
      pen.beginPath();pen.moveTo(x(token),192);
      pen.bezierCurveTo(x(token)+40,78,x(i)-40,78,x(i),192);
      pen.lineWidth=3+19*v;pen.strokeStyle='#694395';pen.stroke();
    });
    words.forEach((word,i)=>{
      pen.fillStyle=i===token?'#402552':i>token?'#827590':'#4e3a61';
      pen.font='bold 38px Arial';pen.fillText(word,x(i),228);
      if(i<=token){pen.font='28px monospace';pen.fillText(Math.round(row[i]*100)+'%',x(i),269)}
    });
    pen.textAlign='start';
    tokens.setAttribute('aria-label',words[token]+' attends to '+row.map((v,i)=>words[i]+' '+Math.round(v*100)+'%').join(', '));
    advance.textContent='Next word';
  }
  inscribe.onclick=()=>{levels=levels===10?0:levels+1;square()};
  advance.onclick=()=>{token=(token+1)%5;arcs()};
  tokens.onclick=e=>{token=Math.max(0,Math.min(4,Math.floor(e.offsetX/tokens.clientWidth*5)));arcs()};
  tile.onclick=inscribe.onclick;
  square();arcs();
  photo.src=new URL('../research/humanscapes/building.jpg',new URL('../',document.querySelector('.pair img').src)).href;
}
// Alternate cover for staging comparisons. Keep the original links and controls.
if(drawing && new URLSearchParams(location.search).get('view')==='plates'){
  const intro=document.querySelector('.intro');
  const planner=intro.querySelector('.planner');
  const photo=intro.querySelector('.print');
  photo.insertAdjacentHTML('afterbegin','<h3>Edges in a photograph</h3>');
  photo.insertAdjacentHTML('beforeend','<p>Slide across the image. The filter compares each pixel with its eight neighbours. Abrupt changes in brightness trace the outlines of objects.</p>');
  const attention=document.querySelector('[data-demo=transformers]');
  document.body.classList.add('plates');
  const deck=document.createElement('div');
  deck.className='deck';
  const bar=document.createElement('div');
  bar.className='tabs';
  bar.setAttribute('role','group');
  bar.setAttribute('aria-label','Choose a demonstration');
  intro.append(deck);
  deck.append(bar,planner,photo,attention);
  const panels=[planner,photo,attention];
  const keys=['Driving','Vision','Attention'];
  function activate(i){
    panels.forEach((panel,k)=>{
      panel.hidden=i!==k;
      bar.children[k].setAttribute('aria-pressed',String(i===k));
    });
    deck.dataset.selected=i;
  }
  keys.forEach((name,i)=>{
    const button=document.createElement('button');
    button.textContent=name;
    button.onclick=()=>activate(i);
    bar.append(button);
  });
  activate(0);
  document.querySelector('.proofs').hidden=true;
  document.querySelector('.section h2').textContent='Experiments';
}

if(drawing&&!document.body.classList.contains('plates')){
 const board=document.querySelector('.intro');
 const ticket=board.querySelector('.pass');
 const wrap=document.createElement('div');
 wrap.className='ticket-wrap';
 ticket.replaceWith(wrap);wrap.append(ticket);
 const studies=[...board.querySelectorAll('.study')];
 const cards=[board.querySelector('.planner'),wrap,...studies];
 let order=studies.slice();
 function arrange(){
   order.slice().reverse().forEach((item,n)=>{
     const k=order.length-1-n;
     if(item.style.translate)return;
     item.dataset.depth=k;
     item.style.zIndex=++top;
   });
 }
 const reset=document.createElement('button');
 reset.type='button';reset.className='tidy';reset.textContent='Reset cards';reset.hidden=true;
 board.append(reset);
 let top=5;arrange();
 function restore(){
   for(const card of cards){card.style.translate='';card.style.zIndex='';card.classList.remove('loose')}
   order=studies.slice();arrange();reset.hidden=true;
 }
 reset.onclick=restore;
 cards.forEach((card,i)=>{
  card.classList.add('movable');
  card.tabIndex=0;
  card.setAttribute('aria-label',(['Motion planning','Georgia Tech'][i]||card.querySelector('a').textContent)+' card. Drag to move, or use arrow keys. Escape resets.');
  card.addEventListener('pointerdown',()=>card.style.zIndex=++top);
  card.addEventListener('focusin',e=>{
    card.style.zIndex=++top;
    if(card.matches(':focus-visible')&&studies.includes(card)&&!card.style.translate){
      order=[card,...order.filter(item=>item!==card)];arrange();
    }
  });
  function start(){
   const r=card.getBoundingClientRect(),b=board.getBoundingClientRect();
   const [x,y]=card.style.translate.split(' ').map(parseFloat);
   return (dx,dy)=>{
     const mx=Math.max(b.left-r.left,Math.min(dx,b.right-r.right));
     const my=Math.max(b.top+12-r.top,Math.min(dy,b.bottom-8-r.bottom));
     card.classList.add('loose');
     card.style.translate=((x||0)+mx)+'px '+((y||0)+my)+'px';
     reset.hidden=false;
   };
  }
  let press,dragged=false;
  card.addEventListener('dragstart',e=>e.preventDefault());
  card.addEventListener('pointerdown',e=>{
    dragged=false;
    if(!e.isPrimary||e.button!==0||e.target.closest('.drawing,input,button'))return;
    if(e.target.closest('.loupe')&&card.dataset.study==='0')return;
    e.target.setPointerCapture(e.pointerId);
    press={x:e.clientX,y:e.clientY,id:e.pointerId,apply:start()};
  });
  card.addEventListener('pointermove',e=>{
    if(!press||press.id!==e.pointerId)return;
    const dx=e.clientX-press.x,dy=e.clientY-press.y;
    if(!dragged&&Math.hypot(dx,dy)<6)return;
    if(!dragged){

     card.classList.add('held','loose');dragged=true;
    }
    press.apply(dx,dy);
  });
  function release(){
    if(press&&dragged&&studies.includes(card)){
      order=[...order.filter(item=>item!==card),card];
      arrange();card.style.zIndex=++top;
    }
    press=null;card.classList.remove('held');
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture'])card.addEventListener(type,e=>{if(e.type!=='lostpointercapture'||e.target===card)release()});

  card.addEventListener('click',e=>{
    if(dragged&&e.detail){e.preventDefault();e.stopImmediatePropagation()}
    else if(studies.includes(card)&&order[0]!==card&&!card.style.translate){
      order=[card,...order.filter(item=>item!==card)];
      arrange();
      if(!e.target.closest('a,button,input'))e.stopImmediatePropagation();
    }
    dragged=false;
  },true);
  card.onkeydown=e=>{
    if(e.target!==card)return;
    if(e.key==='Escape')restore();
    if(e.key==='Enter'||e.key===' '){e.preventDefault();card.click()}
    const d={ArrowLeft:[-26,0],ArrowRight:[26,0],ArrowUp:[0,-26],ArrowDown:[0,26]}[e.key];
    if(d){
      e.preventDefault();start()(...d);
      if(studies.includes(card)){
        order=[...order.filter(item=>item!==card),card];
        arrange();card.style.zIndex=++top;
      }
    }
  };
 });
 let width=board.clientWidth;
 new ResizeObserver(()=>{if(width!==board.clientWidth){restore();width=board.clientWidth}}).observe(board);
}
