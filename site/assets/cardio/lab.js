'use strict';
const $=id=>document.getElementById(id), plot=$('plot'), ctx=plot.getContext('2d');
const repo='https://github.com/Anish22-vs/CARDIOEDGE/', raw='https://raw.githubusercontent.com/Anish22-vs/CARDIOEDGE/main/';
let events=beats, t=0, playing=false, previous=0, imported=false, peak=1.25;
const gaussian=x=>Math.exp(-x*x/2);
let trace=Array.from({length:3600},(_,i)=>.027*Math.sin(i/89)+.008*Math.sin(i*2)+beats.reduce((sum,[s])=>{
 const x=i-s;
 return sum+.1*gaussian((x+53)/9)-.14*gaussian((x+9)/3)+gaussian(x/3)-.25*gaussian((x-10)/4)+.22*gaussian((x-85)/17)
},0));
function draw(){
 const w=plot.clientWidth,h=plot.clientHeight-23,d=devicePixelRatio;
 if(!w)return;
 if(plot.width!==Math.round(w*d)||plot.height!==Math.round((h+23)*d)){plot.width=Math.round(w*d);plot.height=Math.round((h+23)*d)}
 ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,w,h+23);
 ctx.fillStyle='#08161e';ctx.fillRect(0,0,w,h);
 ctx.font='11px monospace';
 for(let i=0;i<=50;i++){
 const x=i*w/50;
 ctx.fillStyle=i%5?'#112631':'#1a3641';ctx.fillRect(x,0,1,h);
 if(i%(w<500?10:5)===0){ctx.fillStyle='#92acbe';ctx.textAlign=i===0?'left':i===50?'right':'center';ctx.fillText(i/5+'s',x,h+17)}
 }
 for(let y=0;y<h;y+=h/10){ctx.fillStyle='#142e38';ctx.fillRect(0,y,w,1)}
 const X=i=>i*w/3600,Y=i=>h*((imported?.5:.68)-trace[i]*(imported?.42:.65)/peak);
 ctx.beginPath();trace.forEach((_,i)=>ctx.lineTo(X(i),Y(i)));ctx.strokeStyle='#5cf2ca';ctx.lineWidth=1.65;ctx.stroke();
 if(t>0){ctx.fillStyle='#58efc812';ctx.fillRect(0,0,w*t/10,h);ctx.fillStyle='#d0fffa';ctx.fillRect(w*t/10-1,0,2,h)}
 for(const [i,s] of events){ctx.beginPath();ctx.arc(X(i),Y(i),3.6,0,Math.PI*2);ctx.fillStyle='#ffbc81';ctx.fill();ctx.strokeStyle='#291a16';ctx.lineWidth=1;ctx.stroke()}
}
function update(){
 const n=events.filter(e=>e[1]<=t+1e-7).length, last=events[n-1], bpm=last?.[2];
 $('rate').textContent=bpm||'—';$('count').textContent=n+' / '+events.length;
 $('sample').textContent=Math.min(3599,Math.round(t*360));
 $('rr').textContent=n>1?Math.round((last[0]-events[n-2][0])*1000/360)+' ms':'—';
 $('alert').textContent=!n?'Waiting for first beat':!bpm?'Initializing rate':bpm<60?'Low rate flag':bpm>100?'High rate flag':'Within 60–100 BPM';
 $('seek').value=t;$('time').textContent=t.toFixed(2)+' / 10 s';
 Array.from($('picks').children).forEach((b,i)=>b.classList.toggle('on',i===n-1));draw()
}
function pause(){playing=false;cancelAnimationFrame(frame);$('play').textContent=t>=10?'↻ Replay':'▶ Play'}
let frame;
function tick(now){
 if(!playing)return;
 t=Math.min(10,t+(now-previous)*Number($('speed').value)/1000);previous=now;update();
 if(t===10)pause();else frame=requestAnimationFrame(tick)
}
function jump(v){t=v;pause();update()}
$('play').onclick=()=>{if(playing)return pause();if(t===10)t=0;playing=true;$('play').textContent='Ⅱ Pause';previous=performance.now();frame=requestAnimationFrame(tick)};
$('seek').oninput=e=>jump(+e.target.value);
plot.onclick=e=>jump(10*e.offsetX/plot.clientWidth);
$('reset').onclick=()=>jump(0);
function picks(){
 $('picks').replaceChildren();
 events.forEach(([i,s],j)=>{const b=document.createElement('button');b.textContent=String(j+1).padStart(2,'0');b.title='Sample '+i;b.onclick=()=>jump(s);$('picks').append(b)});
 if(!events.length)$('picks').textContent='No beats detected';
 jump(0)
}
// Sample-domain translation of ecg_filter.v and heartbeat_detector_optimized.v.
function detect(a){
 let base=0,avg=0,above=false,hold=0,out=[];
 a.forEach((v,i)=>{
 const f=(v+(a[i-1]||0)+(a[i-2]||0)+(a[i-3]||0))>>2;
 base+=f-(base>>8);const mag=Math.abs(f-(base>>8));
 avg+=mag-(avg>>8);
 const high=mag>Math.max(400,Math.min(1200,3*(avg>>8)));
 if(high&&!above&&!hold){out.push([i,i/360,out.length?Math.floor(21600/(i-out.at(-1)[0])):0]);hold=72}
 else if(hold)hold--;
 above=high
 });return out
}
$('upload').onclick=()=>$('file').click();
$('file').onchange=async e=>{
 const f=e.target.files[0];if(!f)return;e.target.value='';
 try{
 if(f.size>100000)throw Error();
 const words=(await f.text()).trim().split(/\s+/);
 if(words.length!==3600||words.some(x=>!(/^[\da-f]{4}$/i.test(x))))throw Error();
 trace=words.map(x=>(parseInt(x,16)<<16)>>16);events=detect(trace);peak=Math.max(1,...trace.map(Math.abs));imported=true;
 $('status').textContent='● LOCAL MODEL';$('record').textContent='Imported ECG';$('msg').textContent='';
 $('caption').innerHTML='Raw samples · browser detector · BPM from current RR interval. <a href="cardioedge-demo.html">Restore RTL replay</a>';
 picks()
 }catch{$('msg').textContent='Choose a .mem file with exactly 3,600 four-digit hexadecimal samples.'}
};
const stages=[
 ['ECG input','python/ecg_to_mem.py','Python scales 10 seconds of ECG to 3,600 signed 16-bit samples in microvolts.'],
 ['Moving average','rtl/ecg_filter.v','The filter sums four consecutive samples and shifts right by two bits to reduce noise.'],
 ['Beat detector','rtl/heartbeat_detector_optimized.v','The detector tracks baseline drift, clamps its adaptive threshold to 400–1200 and blocks repeat detections for 72 samples.'],
 ['BPM & alerts','rtl/heart_rate_calculator.v','The calculator divides 21,600 by the sample interval between beats. Rates below 60 or above 100 trigger a flag.']
];
stages.forEach(([title,path,desc],i)=>{
 const b=document.createElement('button');b.innerHTML='<small>0'+(i+1)+'</small>'+title;
 b.onclick=()=>{document.querySelectorAll('#stages button').forEach(x=>x.classList.toggle('on',x===b));$('explain').innerHTML=desc+' <a href="'+repo+'blob/main/'+path+'">View source ↗</a>'};
 $('stages').append(b);if(!i)b.click()
});
const pct=v=>v.toFixed(2)+'%';
const [tp,fp,fn]=[4,5,6].map(i=>validation.reduce((s,r)=>s+r[i],0));
$('stats').innerHTML=['Sensitivity','Precision','Micro F1'].map((x,i)=>'<div>'+x+'<span>'+pct(100*tp/[tp+fn,tp+fp,tp+(fp+fn)/2][i])+'</span></div>').join('');
$('rows').innerHTML=validation.map(r=>'<tr>'+[0,4,5,6,7,8,9].map(i=>'<td>'+(i>6?pct(r[i]):r[i])+'</td>').join('')+'</tr>').join('');
sweep.forEach((r,i)=>$('config').add(new Option(r[0]+' / '+r[1]+' / ×'+r[2]+(i?'':' · Best F1'),i)));
$('config').onchange=()=>{const r=sweep[+$('config').value];$('score').textContent=pct(r[8])+' F1 · '+r[4]+' false positives · '+r[5]+' missed beats'};
$('config').onchange();
function figure(name,path){
 const src=path.startsWith('../')?path:'../assets/cardio/'+path.split('/').pop();
 return '<a target="_blank" rel="noopener" href="'+src+'"><img loading="lazy" alt="'+name+'" src="'+src+'">'+name+' ↗</a>'
}
$('architecture').innerHTML=figure('Full architecture','docs/cardioedge_architecture.svg');
$('power').innerHTML=figure('Vivado power summary','../assets/cardio/power.webp');
$('usage').innerHTML=figure('Resource breakdown by module','../assets/cardio/usage.webp');
const folders=['rtl','testbench','python','results','vivado_reports','docs'];
const paths=[...folders,'results/integrated_heartbeat_results.csv','results/optimized_validation.csv','results/threshold_optimization.csv','vivado_reports/timing_summary.rpt','vivado_reports/power.rpt','vivado_reports/utilization.rpt'];
$('links').innerHTML=['Verilog RTL','Testbenches','Python scripts','All results','Vivado reports','Diagrams','RTL beat log','Validation CSV','Threshold sweep','Timing report','Power report','Utilization report'].map((x,i)=>'<a href="'+repo+(i<6?'tree':'blob')+'/main/'+paths[i]+'">'+x+' ↗</a>').join('');
$('gallery').innerHTML=[['Original ECG · Record 100','results/01_real_ecg_signal.png.png'],['Filter comparison','results/08_filter_performance.png'],['Noisy ECG · early simulation','results/09_integrated_noisy_ecg_simulation.png.png'],['Alert checks · early simulation','results/05_alert_verification.png.jpg'],['Development schematic','results/SCHEMATIC.png'],['Timing & resources','docs/implementation_summary.svg']].map(([x,p])=>'<article>'+figure(x,p)+'</article>').join('');
function route(){
 const tab=['lab','validation','fpga','files'].find(x=>'#'+x===location.hash)||'lab';
 pause();document.querySelectorAll('section').forEach(s=>s.hidden=s.id!==tab);
 document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('on',a.hash==='#'+tab));window.scrollTo(0,0);update()
}
$('guide').onclick=()=>{pause();document.querySelector('dialog').showModal()};
$('close').onclick=()=>document.querySelector('dialog').close();
window.onhashchange=route;window.onresize=draw;picks();route();
