const drawing = document.querySelector('.drawing');
if (drawing) {
  const svg = drawing.querySelector('svg');
  const map = svg.querySelector('.jx-map');
  const source = map.parentNode;
  const defs = [...svg.querySelectorAll('defs')];
  const layers = [
    [map, svg.querySelector('.jl-occ'), source.querySelector('g[transform^="translate(330"]')],
    [svg.querySelector('.jl-corr')],
    [svg.querySelector('.jl-pred'), svg.querySelector('.jl-plan'),
      ...source.querySelectorAll('g[transform]:not([transform^="translate(330"])')]
  ];
  svg.setAttribute('viewBox','0 0 820 590');
  svg.replaceChildren(...defs);
  const create = (name, attrs) => {
    const element = document.createElementNS(svg.namespaceURI,name);
    for (const [key,value] of Object.entries(attrs)) element.setAttribute(key,value);
    return element;
  };
  const keys = ['Occupancy','Route','Local plan'];
  const tags=[];
  layers.forEach((objects,i) => {
    const y = 415-i*108;
    const plane = create('g',{class:'plane',transform:'matrix(.68 -.21 .395 .372 77 '+y+')'});
    const frame = create('rect',{width:736,height:435,fill:'#ffffff','fill-opacity':i ? .58 : 1,stroke:'#78859a','stroke-width':1.5});
    const clipped = create('g',{'clip-path':'url(#jx-clip)'});
    clipped.append(...objects.filter(Boolean));
    plane.append(frame,clipped);
    svg.append(plane);
    const label = create('g',{class:'key'});
    const line = create('path',{d:'M199 '+(y-39)+'l-28 -32H20',fill:'none',stroke:'#526378'});
    const text = create('text',{x:20,y:y-80});
    text.textContent=keys[i];
    label.append(line,text);
    tags.push(label);
  });
  svg.append(...tags);
  const toggle = document.querySelector('.explode');
  toggle.addEventListener('click',()=>{
    const flat = drawing.classList.toggle('flat');
    toggle.setAttribute('aria-pressed',String(!flat));
    toggle.textContent=flat ? 'Separate layers' : 'Assemble layers';
  });
}

const views = document.querySelectorAll('[data-view]');
if (views.length) {
  const filters = document.querySelectorAll('[data-scope]');
  const lucky = document.querySelector('#lucky');
  function showWork() {
    const view = new URLSearchParams(location.search).get('view')==='objects' ? 'objects' : 'projects';
    let scope = location.hash.slice(1);
    if (scope==='research') scope='cs';
    if (![...filters].some(b=>b.dataset.scope===scope)) scope='all';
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
      else url.hash=button.dataset.scope==='all' ? '' : button.dataset.scope;
      if (url.href!==location.href) history.pushState(null,'',url);
      showWork();
    };
  }
  window.addEventListener('popstate',showWork);
  window.addEventListener('hashchange',showWork);
  showWork();
}

function render(topic,index) {
  let art='';
  let caption='';
  const blue='#2455bd', ink='#20314b', muted='#d5dce8', orange='#d55526';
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
      words.forEach((_,j)=>rect(82+j*70,37+i*36,66,32,j>i ? '#fff' : i===index ? blue : muted));
    });
    caption='“'+words[index]+'” can attend to '+(index+1)+' of 5 positions, including itself.';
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
    let points=[[150,8],[350,8],[350,208],[150,208]];
    for (let i=0;i<10;i++) {
      art+='<polygon points="'+points.map(p=>p.join(',')).join(' ')+'" fill="none" stroke="'+(i===1?orange:blue)+'" stroke-width="2"/>';
      points=points.map(([x,y],j)=>[x+t*(points[(j+1)%4][0]-x),y+t*(points[(j+1)%4][1]-y)]);
    }
    caption='Mark '+index+'% along each side, join the marks and repeat nine times.';
  } else if (topic==='cv-basics') {
    const pixel=(x,y)=>Math.hypot(x-13,y-4)<2.5 ? 240 : y>9+2*Math.sin(x*.37) ? 47 : 154;
    for (let x=0;x<36;x++) for(let y=0;y<15;y++) {
      let sum=0;
      for(let i=-1;i<=1;i++) for(let j=-1;j<=1;j++) sum+=pixel(x+i,y+j);
      const v=[pixel(x,y),sum/9,Math.abs(9*pixel(x,y)-sum)][index];
      rect(17+x*13,12+y*13,12,12,'rgb('+[v,v,v].join(',')+')');
    }
    caption=['Original grayscale image.','Each output is the mean of nine intensities.','Absolute eight-neighbour Laplacian. Bright pixels mark abrupt changes.'][index];
  } else {
    const layers=[[110],[40,110,180],[40,110,180],[110]];
    for(let i=0;i<3;i++) for(const a of layers[i]) for(const b of layers[i+1]) {
      const start=55+i*130;
      art+='<path d="M'+start+' '+a+' L'+(start+130)+' '+b+'" stroke="#94a8c5" fill="none"/>';
      const x=start+65, y=(a+b)/2, direction=index?-1:1;
      art+='<path transform="translate('+x+' '+y+') rotate('+Math.atan2(b-a,130)*180/Math.PI+')" d="M'+(-6*direction)+' -4 L'+(6*direction)+' 0 L'+(-6*direction)+' 4Z" fill="'+(index?orange:blue)+'"/>';
    }
    layers.forEach((ys,i)=>ys.forEach(y=>art+='<circle cx="'+(55+130*i)+'" cy="'+y+'" r="13" fill="'+(index?orange:blue)+'"/>'));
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
  const controls=lab.querySelector('.controls');
  const update=index=>{
    const result=render(topic,index);
    lab.querySelector('.display').innerHTML='<svg viewBox="0 0 500 220" role="img" aria-label="'+result.caption+'">'+result.art+'</svg>';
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
