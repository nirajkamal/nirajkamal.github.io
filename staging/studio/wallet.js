const deck = document.querySelector('.journeys');
const cards = [...deck.children];
const toggle = document.querySelector('.flat-list');
let current=0, list=false, timer;
function layout(){
  cards.forEach((card,i)=>card.classList.toggle('front',i===current));
  let offset=0;
  cards.forEach((card,i)=>{
    const peek=card.querySelector('h3').offsetHeight+card.querySelector('.ribbon').offsetHeight;
    card.style.setProperty('--y',offset+'px');
    card.style.setProperty('--edge',peek+'px');
    offset+=i===current?card.offsetHeight-7:peek;
    card.querySelector('button').setAttribute('aria-expanded',list||i===current);
    card.querySelector('.manifest').inert=!list&&i!==current;
  });
  deck.style.height=list?'auto':(offset+9)+'px';
}
function select(i){
  clearTimeout(timer);timer=null;
  if(!list&&i!==current){current=i;layout()}
}
cards.forEach((card,i)=>{
  let seed=i+31;
  const codes=card.querySelectorAll('canvas');
  const ctx=codes[0].getContext('2d');
  ctx.fillStyle='#202221';
  for(let y=0;y<76;y+=4)for(let x=10;x<410;x+=4){
    seed=(seed*16807)%2147483647;
    if(seed%2)ctx.fillRect(x,y,4,4);
  }
  for(const x of [0,6,412,418])ctx.fillRect(x,0,2,76);
  codes[1].getContext('2d').drawImage(codes[0],0,0);
  card.addEventListener('pointermove',e=>{
    if(!timer&&e.pointerType==='mouse' && !card.matches('.front') && !deck.matches(':focus-within')){
      timer=setTimeout(()=>{timer=null;select(i)},200);
    }
  });
  card.addEventListener('pointerleave',()=>{clearTimeout(timer);timer=null});
  card.onclick=e=>{if(!e.target.closest('a'))select(i)};
  card.onkeydown=e=>{
    if(!['ArrowUp','ArrowDown','Home','End'].includes(e.key))return;
    e.preventDefault();
    const j=e.key==='Home'?0:e.key==='End'?cards.length-1:Math.max(0,Math.min(cards.length-1,i+(e.key==='ArrowDown'?1:-1)));
    select(j);cards[j].querySelector('button').focus();
  };
});
toggle.onclick=()=>{
  clearTimeout(timer);timer=null;list=!list;deck.classList.toggle('flat',list);
  toggle.textContent=list?'Stack view':'List view';layout();
};
deck.classList.add('ready');
layout();
const observer=new ResizeObserver(layout);
cards.forEach(card=>observer.observe(card));
document.fonts.ready.then(layout);
