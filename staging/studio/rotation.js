const angle=document.getElementById('theta');
const sample=angle.closest('figure');
const diagram=sample.querySelector('svg');
function turn(){
  const degrees=Number(angle.value),theta=degrees*Math.PI/180;
  const side=44, pitch=side*(Math.cos(theta)+Math.sin(theta));
  const left=(510-7*pitch)/2,top=(278-4*pitch)/2;
  let svg='<rect x="101" y="51" width="308" height="176" fill="none" stroke="#736055" stroke-dasharray="3 5"/>';
  for(let y=0;y<4;y++)for(let x=0;x<7;x++){
    const odd=(x+y)%2;
    const cx=left+pitch*(x+.5),cy=top+pitch*(y+.5);
    svg+='<g transform="translate('+cx+' '+cy+') rotate('+(odd?degrees:-degrees)+')">'+
      '<rect x="-22" y="-22" width="44" height="44" fill="'+(odd?'#424070':'#b6a4ec')+'" stroke="#2f2849" stroke-width=".85"/>'+
      '<path d="M-20 -20H20L-20 20Z" fill="#fff" opacity=".11"/>'+
      '<path d="M-22 22L22 -22" stroke="#2e2646" opacity=".3" stroke-width=".8"/>'+
      '<circle cx="22" cy="-22" r="2" fill="#ffac61" stroke="#302944"/></g>';
  }
  diagram.innerHTML=svg;
  sample.querySelector('output').textContent=degrees+'°';
}
angle.oninput=turn;
turn();