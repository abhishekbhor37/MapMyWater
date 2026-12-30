(()=>{
function engine(){
function stats(rows,now){
 const vals=rows.map(s=>s.latest.levelMeters).sort((a,b)=>a-b), n=vals.length
 const counts=[0,0,0,0], bins=[0,0,0,0,0,0]
 for(const s of rows){
 const age=(now-Date.parse(s.latest.observedAt))/36e5
 counts[age<0||!Number.isFinite(age)?3:age<=12?0:age<=48?1:2]++
 const v=s.latest.levelMeters
 bins[v< -20?0:v< -10?1:v< -5?2:v<0?3:v===0?4:5]++
 }
 return {n,median:n?(vals[(n-1)>>1]+vals[n>>1])/2:null,counts,bins}
}
function annual(v,policy=true){
 const area=v.area*1e6, k=policy?1:0
 const rain=v.rain*(1+k*v.climate/100)
 const rif=area*Math.max(0,rain-v.threshold)*v.factor/100000
 const rainfall=v.useWtf&&rif>0?Math.max(.8*rif,Math.min(1.2*rif,v.wtf)):rif
 const other=v.canalArea*v.seep*v.days/1000+v.pond*10*v.wet*v.rate+v.storage*v.struct/100+v.surface*v.srf/100+v.stream
 const managed=k*(v.mar+v.harvest*v.adopt/100)
 const domestic=v.people*(1+k*v.growth/100)*v.lpcd*365/1000
 const industry=v.ind*365*(1-k*v.reuse/100)
 const livestock=v.animals*v.animalRate*365/1000
 const daily=v.pump*(1+k*v.change/100)
 const crops=v.ha*10*v.need*(1-k*v.cropSave/100)*100/(policy?v.effNew:v.eff)
 const irrigation=daily*365+crops
 const draft=irrigation+domestic+industry+livestock
 const returns=irrigation*v.gwr/100
 const gross=rainfall+other+managed+returns
 const egr=gross*(1-v.loss/100)
 const stage=egr>0?draft*100/egr:null
 const category=stage===null?'Undefined':stage<=70?'Safe':stage<=90?'Semi-critical':stage<=100?'Critical':'Over-exploited'
 const future=egr-irrigation-industry-livestock-(v.reserve||domestic)
 const seasonDraft=daily*90+(draft-daily*365)/4
 const seasonRecharge=((rainfall+other+managed)*v.share/100+(daily*90+crops/4)*v.gwr/100)*(1-v.loss/100)
 const depth=(seasonDraft-seasonRecharge)/(area*v.sy/100)
 const target=Math.max(0,draft-v.target*egr/100)
 return {rainfall,rif,other,managed,returns,irrigation,domestic,industry,livestock,draft,gross,egr,stage,category,future,seasonDraft,seasonRecharge,depth,target}
}
function daily(rows){
 const sums=new Map()
 for(const [time,value] of rows){
 if(!/^\d{4}-\d\d-\d\d(T.*(Z|[+-]\d\d:\d\d))?$/.test(time)||!Number.isFinite(Date.parse(time))||!String(value??'').trim()||!Number.isFinite(+value))throw Error('Use ISO dates and numeric signed levels.')
 const key=time.length===10?time:new Date(Date.parse(time)+19800000).toISOString().slice(0,10)
 const a=sums.get(key)||[0,0];a[0]+=+value;a[1]++;sums.set(key,a)
 }
 const series=[...sums].sort(([a],[b])=>a.localeCompare(b)).map(([k,a])=>[k,a[0]/a[1]])
 if(series.length<2)throw Error('At least two separate days are needed.')
 const avg=series.reduce((s,a)=>s+a[1],0)/series.length
 return [series,series.map(([k,v])=>[k,avg-v])]
}
return {stats,annual,daily}
}
(function dashboard(){
const {stats,annual,daily}=engine()
const host=document.createElement('div')
document.body.append(host)
const root=host.attachShadow({mode:'open'}), $=id=>root.getElementById(id)
const labels=['Map','Data Analytics','Decision Support System']
root.innerHTML=`<style>
*{box-sizing:border-box} :host{font:14px/1.55 Manrope,system-ui,sans-serif;color:#14354a;--a:#006e72}
nav{position:fixed;z-index:5002;left:50%;transform:translateX(-50%);top:14px;display:flex;border-radius:16px;background:white;padding:5px;box-shadow:0 3px 24px #102a4326;border:1px solid #d9e7eb;width:max-content}
button,select,input{font:inherit;color:inherit;border-radius:10px;padding:9px 12px;background:white;border:1px solid #cfdee3;max-width:100%;min-width:0}button{cursor:pointer;font-weight:700}nav button{border:none;font-size:13px}button:hover{background:#e5f4f3}button[aria-pressed=true]{background:#10394b;color:white}
main{position:fixed;inset:0;z-index:5001;overflow:auto;background:#f1f6f7;padding:94px 5vw 70px}article{max-width:1150px;margin:auto}h1{letter-spacing:-.045em;font-size:clamp(26px,4vw,42px);margin:6px 0;line-height:1.2}h2{font-size:17px;margin:0 0 14px}small,p,label{color:#506b79;font-size:13px}p{margin:6px 0 14px}strong{font-size:clamp(21px,3vw,30px);display:block;letter-spacing:-.035em;font-variant-numeric:tabular-nums}
section{padding:22px;border:1px solid #dfe9eb;background:white;border-radius:19px;min-width:0;margin:8px 0}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));gap:14px}
.cards,.row{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin:16px 0}.cards section{flex:1 1 155px;margin:0}.cards section:first-child{background:#10394b;color:white}.cards section:first-child small{color:#bce5e7}
.tag{color:var(--a);font-weight:800;font-size:11px;text-transform:uppercase;letter-spacing:.15em}
.bar{display:grid;grid-template-columns:105px 1fr 65px;gap:8px;align-items:center;margin:14px 0;font-size:12px}.bar i{height:12px;border-radius:4px;background:#eef4f6}.bar b{display:block;height:100%;background:#07868a;border-radius:4px}.bar span{text-align:right}
label{display:block}label input,label select{display:block;width:100%;margin-top:4px}.row label{flex:1 1 150px}.inputs{display:grid;grid-template-columns:1fr 1fr;gap:14px}input[type=range]{accent-color:var(--a);padding:0}
svg{width:100%;height:175px}table{width:100%;border-collapse:collapse;font-size:13px;text-align:left}td,th{padding:10px 6px;border-bottom:1px solid #e6eef1}td button{padding:4px 7px}button:focus-visible{outline:3px solid #18abb8}
@media(max-width:1120px){nav{top:auto;bottom:8px;width:min(96vw,455px)}nav button{flex:auto;padding:8px 5px;font-size:12px}main{padding:26px 4vw 110px}}
@media(max-width:540px){section{padding:15px}.cards section{flex-basis:43%}.grid{gap:0}.inputs{grid-template-columns:1fr}}
@media print{nav,button,input{display:none}main{position:absolute;padding:0;overflow:visible}section{break-inside:avoid}}
</style>
<nav aria-label="MapMyWater">${labels.map((v,i)=>`<button id="t${i}">${v}</button>`).join('')}</nav>
<main hidden><article>
<div class="tag">MapMyWater &nbsp; / &nbsp; Groundwater explorer</div><h1 id="title"></h1>
<div id="notice" role="status">Loading station data…</div>
<div class="row"><label>State or UT<select id="state"></select></label><label>District<select id="district"></select></label><label>Find a station<input type="search" id="query" placeholder="Station name"></label><button id="reset">All India</button></div>
<div id="scope"></div>
<div id="analytics">
<div class="cards" id="metrics"></div>
<div class="grid"><section><h2>Signed groundwater levels · m</h2><div id="levels"></div><small>Counts by reported value. Negative signs are preserved. Upper bounds are excluded.</small></section>
<section><h2>Time since observation</h2><div id="ages"></div><small>Calculated from each reading, independent of the download time.</small></section></div>
<section><div class="row"><h2>Station readings</h2><button id="download">Export filtered CSV</button></div><div style="overflow:auto"><table><thead><tr><th>Station</th><th>District</th><th>State / UT</th><th>Level (m)</th><th>Recorded (IST)</th></tr></thead><tbody id="rows"></tbody></table></div><div class="row"><button id="prev">Previous</button><span id="page"></span><button id="next">Next</button></div></section>
<section><h2>Historical trend &amp; Recharge Pattern</h2><p id="chosen">Choose a station in the table or on the map.</p><p>Import a single station’s CSV with columns <code>observedAt,levelMeters</code>. Use YYYY-MM-DD or ISO timestamps with a time zone. Readings are averaged by day in IST. Imports stay in your browser.</p><input type="file" accept=".csv" id="file" disabled><div id="history"></div></section>
</div>
<div id="dss" hidden></div></article></main>`
const main=root.querySelector('main')
let all=[],filtered=[],page=0,selected,plan=false,active=0
const fmt=n=>n.toLocaleString('en-IN',{maximumFractionDigits:3}),date=t=>new Date(t).toLocaleString('en-IN',{timeZone:'Asia/Kolkata',dateStyle:'medium',timeStyle:'short'})
function tab(i){
 document.body.style.overflow=i?'hidden':'';
 active=i;main.hidden=!i;$('title').textContent=labels[i];$('analytics').hidden=i!==1;$('dss').hidden=i!==2
 labels.forEach((_,j)=>$('t'+j).setAttribute('aria-pressed',String(i===j)))
 main.scrollTop=0
 if(i){render();document.getElementById('mw-find')?.blur()}else window.dispatchEvent(new Event('resize'))
}
labels.forEach((_,i)=>$('t'+i).onclick=()=>tab(i))
root.addEventListener('keydown',e=>{if(e.key==='Escape')tab(0)})
function cards(pairs){return pairs.map(([k,v])=>`<section><small>${k}</small><strong>${v}</strong></section>`).join('')}
function bars(names,vals){const max=Math.max(1,...vals);return names.map((k,i)=>`<div class="bar"><div>${k}</div><i><b style="width:${100*vals[i]/max}%"></b></i><span>${fmt(vals[i])}</span></div>`).join('')}
function plot(title,series){
 const values=series.map(p=>p[1]),lo=Math.min(...values),hi=Math.max(...values)
 const points=series.map(([x,y],i)=>`${10+480*(x-series[0][0])/(series.at(-1)[0]-series[0][0]||1)},${hi===lo?80:148-135*(y-lo)/(hi-lo)}`).join(' ')
 return `<h2>${title}</h2><small>Range ${fmt(lo)} to ${fmt(hi)} m · Last ${fmt(values.at(-1))} m</small><svg viewBox="0 0 500 160" role="img" aria-label="${title}"><path d="M10 12H490M10 80H490M10 148H490" stroke="#dce9ea"/><polyline points="${points}" stroke="#008688" stroke-width="3" fill="none"/></svg>`
}
function choose(s){
 selected=s;$('chosen').textContent=`${s.name} · ${s.district}, ${s.state} · ${fmt(s.latest.levelMeters)} m · ${date(s.latest.observedAt)} IST`
 if(selected?.id===s.id && $('file').files.length && $('file').dataset.station===s.id)return; $('file').dataset.station=s.id;$('file').disabled=false;$('file').value='';$('history').textContent='The national snapshot contains only the latest reading for this station.'
}
$('file').onchange=async()=>{
 const f=$('file').files[0],station=selected;if(!f)return
 try{
 const lines=(await f.text()).trim().split(/\r?\n/);if(station!==selected)return
 if(lines.shift().trim()!=='observedAt,levelMeters')throw Error('Expected observedAt,levelMeters')
 const series=daily(lines.filter(l=>l.trim()).map(l=>l.split(',').map(v=>v.trim())))
 const days=series[0],steps=days.slice(1).map(([k,v],i)=>[k,v-days[i][1],Date.parse(k)-Date.parse(days[i][0])])
 const jumps=steps.filter(a=>a[2]===86400000&&Math.abs(a[1])>=1)
 const gaps=steps.filter(a=>a[2]>86400000)
 $('history').innerHTML=`<p>Review flags · ${jumps.length} consecutive-day changes of at least 1 m · ${gaps.length} gaps. This screening threshold does not diagnose sensor failure. ${jumps.slice(-3).map(([k,v])=>k+' ('+fmt(v)+' m)').join(', ')}</p><p>${series[0][0][0]} to ${series[0].at(-1)[0]} · ${series[0].length} observed days. Lines connect available dates. Recharge Pattern shows the period mean minus each daily level, a level anomaly, not recharge volume.</p><div class="grid">`+series.map((a,i)=>'<section>'+plot(i?'Recharge Pattern (m)':'Daily mean (m)',a.map(([k,v])=>[Date.parse(k),v]))+'</section>').join('')+'</div>'
 }catch(e){$('history').textContent=e.message}
}
function options(id,vals){$(id).replaceChildren(new Option('All',''));for(const v of [...new Set(vals)].filter(Boolean).sort())$(id).add(new Option(v,v))}
function districts(){options('district',all.filter(s=>!$('state').value||s.state===$('state').value).map(s=>s.district))}
function render(){
 const q=$('query').value.trim().toLowerCase()
 filtered=all.filter(s=>(!$('state').value||s.state===$('state').value)&&(!$('district').value||s.district===$('district').value)&&s.name.toLowerCase().includes(q))
 const {n,median,counts,bins}=stats(filtered,Date.now())
 const districtCount=new Set(filtered.map(s=>s.state+'|'+s.district)).size
 $('scope').textContent=`${fmt(n)} station${n===1?'':'s'} in view · ${districtCount} district${districtCount===1?'':'s'}`
 const flaggedN=filtered.filter(s=>s.quality==='outlier_extreme'||Math.abs(s.latest.levelMeters)>200).length
 $('metrics').innerHTML=cards([['Station IDs',fmt(n)],['Median level',n?fmt(median)+' m':'—'],['Within 12 h',fmt(counts[0])],['Older than 48 h',fmt(counts[2])],['Flagged (>200 m)',fmt(flaggedN)]])
 $('levels').innerHTML=bars(['Below −20','−20 to −10','−10 to −5','−5 to 0','Zero','Above 0'],bins)
 $('ages').innerHTML=bars(['Up to 12 h','12–48 h','Over 48 h','Unknown'],counts)
 page=0;table()
}
function table(){
 $('rows').replaceChildren()
 for(const s of filtered.slice(page*8,page*8+8)){
 const tr=$('rows').insertRow(),b=document.createElement('button');b.textContent=s.name;b.onclick=()=>{choose(s);$('chosen').scrollIntoView({block:'center'})};tr.insertCell().append(b)
 const isFlag=s.quality==='outlier_extreme'||Math.abs(s.latest.levelMeters)>200
 for(const v of [s.district,s.state,fmt(s.latest.levelMeters)+(isFlag?' ⚠':''),date(s.latest.observedAt)])tr.insertCell().textContent=v
 }
 $('page').textContent=filtered.length?`${page+1} / ${Math.ceil(filtered.length/8)}`:'No matching stations'
 $('prev').disabled=!page;$('next').disabled=(page+1)*8>=filtered.length
}
$('prev').onclick=()=>{page--;table()};$('next').onclick=()=>{page++;table()}
$('state').onchange=()=>{districts();render()};$('district').onchange=$('query').oninput=render
$('reset').onclick=()=>{$('state').value=$('query').value='';districts();render()}
$('download').onclick=()=>{
 const quote=v=>'"'+String(v).replace(/"/g,'""').replace(/^[\s]*[=+@-]/,m=>typeof v==='number'?m:"'"+m)+'"'
 const lines=filtered.map(s=>[s.id,s.name,s.district,s.state,s.latitude,s.longitude,s.latest.observedAt,s.latest.levelMeters,s.quality||(Math.abs(s.latest.levelMeters)>200?'outlier_extreme':'ok')].map(quote).join(','))
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['id,name,district,state,latitude,longitude,observedAt,levelMeters,quality\n'+lines.join('\n')],{type:'text/csv'}));a.download='MapMyWater-stations.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
function assessment(){
const groups=[["Assessment area and rainfall",["area","Assessment area (km²)",1,0.000001],["sy","Specific yield (%)",5,0.001,100],["rain","Annual rainfall (mm)",1000],["threshold","Annual threshold (mm)",100],["factor","Rainfall infiltration (%)",12,0,100],["loss","Natural discharge (%)",10,0,100],["share","90-day share of non-return recharge (%)",25,0,100],["wtf","Normalised annual WTF estimate (m³)",0]],["Other recharge · annual",["canalArea","Wetted canal area (m²)",0],["seep","Seepage (mm/day)",0],["days","Canal days",0,0,365],["pond","Average pond area (ha)",0],["wet","Pond days",0,0,365],["rate","Pond recharge (mm/day)",1.4],["storage","Conservation storage (m³)",0],["struct","Storage recharge (%)",40,0,100],["surface","Surface irrigation applied (m³)",0],["srf","Surface return (%)",0,0,100],["gwr","Groundwater return (%)",10,0,100],["stream","Stream recharge (m³)",0]],["Groundwater demand",["pump","Base irrigation pumping (m³/day)",150],["ha","Additional irrigated area (ha)",2],["need","Net crop need (mm/year)",400],["eff","Current efficiency (%)",60,0.01,100],["people","People served",250],["lpcd","Groundwater (L/person/day)",70],["ind","Industrial withdrawal (m³/day)",10],["animals","Livestock count",0],["animalRate","L/head/day",0],["reserve","Future domestic allocation (m³/year, 0 uses current)",0]],["Policy and climate changes",["change","Pumping change (%)",-10,-100,500],["climate","Rainfall change (%)",0,-100,500],["effNew","Proposed efficiency (%)",75,0.01,100],["cropSave","Crop shift savings (%)",0,0,100],["reuse","Industrial reuse (%)",0,0,100],["growth","Population growth (%)",0,-100,500],["mar","Additional managed recharge (m³/year)",0],["harvest","Harvest potential (m³/year)",0],["adopt","Harvest adoption (%)",0,0,100],["target","Target stage (%)",70,0,100]]]
const fields=groups.flatMap(x=>x.slice(1))
const roleNames=['Government officials','Planners','Researchers','Industries','Farmers']
$('dss').innerHTML=`<p>Define an assessment area below. Map filters provide context only. All starting values are illustrative examples, independent of the selected well. Uses CGWB GEC-2015 stage-of-extraction categories (Safe ≤70%, Semi-critical 70–90%, Critical 90–100%, Over-exploited &gt;100%). A falling water-level trend alone does not establish an official extraction category.</p>
<div class="row"><label>Workspace<select id="role">${roleNames.map((r,i)=>`<option value="${i}">${r}</option>`).join('')}</select></label><button id="resetModel">Reset example</button><button id="report">Print / PDF</button></div>
<div class="grid"><div id="form">${groups.map(([title,...items],i)=>`<section><details ${i===0||i===3?'open':''}><summary>${title}</summary><div class="inputs">${items.map(([id,k,d,min=0,max])=>`<label>${k}<input type="number" min="${min}" ${max!=null?'max="'+max+'"':''} step="any" id="x${id}" value="${d}" required></label>`).join('')}</div>${i===0?'<label><input style="display:inline;width:auto" type="checkbox" id="useWtf"> Compare with normalised water table fluctuation (WTF) estimate</label>':''}${i===2?'<p>Enter only groundwater demand. Exclude the extra crop area from base pumping to avoid double counting.</p>':''}</details></section>`).join('')}</div><div id="out"></div></div>`
const docs=document.createElement('details')
docs.innerHTML=`<summary>Documentation &amp; original Streamlit project</summary>
<p><a href="https://groundwater-dashboard-map-my-water.streamlit.app/R_DSS" target="_blank" rel="noopener noreferrer">Open the original R_DSS dashboard ↗</a></p>
<h2>How to use the data</h2><p>Choose a station on the map, then open Data Analytics. A station ID represents a monitoring record. Several IDs can share coordinates. Reported signs are retained. Use the history importer for daily averages. A stale reading alone cannot establish sensor failure or drought.</p>
<h2>Annual groundwater budget</h2><p>Area in km² × 1,000 × rainfall above threshold in mm × infiltration fraction gives rainfall recharge in m³. The optional WTF input must already be normalised to the same annual period. Storage change = water table rise × area × specific yield. Isolate rainfall by subtracting other recharge and net inflows and adding extraction. For multiple years, average each estimate multiplied by normal rainfall divided by observed rainfall. Never divide by zero.</p>
<p>For positive infiltration estimates, the WTF option limits rainfall recharge to 80–120% of the infiltration estimate. At zero infiltration the comparison is unavailable. Canal, pond, conservation storage, stream, irrigation returns, harvesting and managed recharge are additive. Use independent, non-overlapping volumes. Harvesting is incremental recharge after losses.</p>
<p>Crop extraction = additional hectares × 10 × net annual need in mm ÷ efficiency fraction. Other daily demands use 365 days. Extractable resource = gross recharge less natural discharge. Annual stage = extraction ÷ extractable resource × 100. Future balance replaces current domestic use with the user allocation and retains livestock demand. Deficits are shown as negative values.</p>
<h2>90-day projection</h2><p>Base daily irrigation uses 90 days. Other annual demands are divided by four. Irrigation returns follow seasonal irrigation. Apply the selected seasonal share to remaining annual recharge and deduct proportional natural discharge. Depth change = (demand − net recharge) ÷ (area in m² × specific yield). Positive values mean deeper water. Lines assume uniform fluxes. This screening model omits lateral exchange and local pumping cones. It is not a calibrated prediction or official classification.</p>
<p>Project references · DSS factor · DSS feature · Report for concept and formula (GEC-2015 summary) · App features.</p>`
const rainfall=document.createElement('section')
rainfall.innerHTML='<h2>Rainfall and estimated recharge</h2><p>Import one daily series for the assessment area. CSV header <code>date,rainfallMm</code>, one YYYY-MM-DD row per day. Missing days are excluded. This simple estimate uses a separate effective rainfall recharge fraction, independent of the annual DSS.</p><div class="row"><label>Daily rainfall CSV<input type="file" id="rainFile" accept=".csv"></label><label>Effective fraction (%)<input id="rainFactor" type="number" min="0" max="100" step="any" value="10" required></label><label>Period<select id="period"><option value="10">Daily</option><option value="7">Monthly</option><option value="4">Yearly</option></select></label></div><div id="rainView"></div>'
$('analytics').append(rainfall)
async function rainChart(){
 const f=$('rainFile').files[0];if(!f)return
 const view=$('rainView')
 try{
 const lines=(await f.text()).trim().split(/\r?\n/)
 if(lines.shift().trim()!=='date,rainfallMm'||!lines.length||!$('rainFactor').checkValidity())throw Error()
 const seen=new Set(),group=new Map();let total=0
 for(const l of lines){
 const [k,v]=l.trim().split(',')
 if(!/^\d{4}-\d\d-\d\d$/.test(k)||new Date(k).toISOString().slice(0,10)!==k||seen.has(k)||!v?.trim()||!Number.isFinite(+v)||+v<0)throw Error()
 seen.add(k);total+=+v;const key=k.slice(0,+$('period').value);group.set(key,(group.get(key)||0)+ +v)
 }
 const rows=[...group].sort(([x],[y])=>x.localeCompare(y)),cf=+$('rainFactor').value/100
 view.innerHTML='<p>'+seen.size+' recorded days · '+fmt(total)+' mm rain · '+fmt(total*cf)+' mm estimated recharge. Showing up to 24 latest periods.</p><table><thead><tr><th>Period</th><th>Rain (mm)</th><th>Recharge (mm)</th></tr></thead><tbody>'+rows.reverse().slice(0,24).map(([k,v])=>'<tr><td>'+k+'</td><td>'+fmt(v)+'</td><td>'+fmt(v*cf)+'</td></tr>').join('')+'</tbody></table>'
 }catch{view.textContent='Check the header, unique dates, non-negative rainfall and percentage.'}
}
$('rainFile').onchange=$('rainFactor').oninput=$('period').onchange=rainChart
const guide=document.createElement('section');guide.append(docs);root.querySelector('article').append(guide)
const style=document.createElement('style')
style.textContent=`summary{font-weight:800;cursor:pointer;color:#10546a;margin:5px 0 12px}a{color:#006e72}details p{margin-top:12px}.pill{display:inline-block;padding:7px 12px;color:white;border-radius:22px;font-weight:700}#out section{margin-bottom:15px}@media print{main{position:static!important;overflow:visible!important}#analytics[hidden],#dss[hidden]{display:none!important}.grid{display:block}#form,nav,.row button{display:none}#out section{break-inside:avoid}}`
root.append(style)
function run(){
const v={useWtf:$('useWtf').checked}
for(const [id,k] of fields){
 const input=$('x'+id)
 if(!input.checkValidity()){ $('out').textContent='Check the allowed range for '+k;return }
 v[id]=+input.value
}
const b=annual(v,false),m=annual(v),role=+$('role').value
const pct=x=>x.stage===null?'Undefined':fmt(x.stage)+'%'
if([...Object.values(b),...Object.values(m)].some(x=>typeof x==='number'&&!Number.isFinite(x))){$('out').textContent='Input exceeds numerical range.';return}
const clr={'Safe':'#087658','Semi-critical':'#996100','Critical':'#be4510','Over-exploited':'#aa2641','Undefined':'#516476'}
const comparison=(key,name)=>`<tr><td>${name}</td><td>${fmt(b[key])}</td><td>${fmt(m[key])}</td></tr>`
const advice=[
`Annual withdrawal changes by ${fmt(m.draft-b.draft)} m³. Net resource changes by ${fmt(m.egr-b.egr)} m³. Compare pumping controls with incremental harvesting before setting targets.`,
`<span class="pill" style="background:${clr[m.category]}">${m.category}</span> ${pct(m)}<p>Safe ≤70% · Semi-critical above 70 to 90% · Critical above 90 to 100% · Over-exploited above 100%.</p><p>Future balance ${fmt(m.future)} m³/year. ${m.stage===null?'No extractable resource for a ratio.':`At fixed resource, reduce annual extraction by ${fmt(m.target)} m³ to meet ${v.target}%. Recalculate if irrigation returns change.`}</p>`,
`Rainfall infiltration estimate ${fmt(m.rif)} m³. Adopted rainfall recharge ${fmt(m.rainfall)} m³. ${v.useWtf&&m.rif?'WTF deviation '+fmt((v.wtf-m.rif)*100/m.rif)+'%.':''} Test a 10% rainfall reduction with other inputs fixed. Resulting stage ${pct(annual({...v,rain:v.rain*.9}))}.`,
`Reuse offsets ${fmt(b.industry-m.industry)} m³/year. Remaining industrial demand ${fmt(m.industry)} m³/year. Review process recycling and metering before increasing abstraction.`,
`Irrigation withdrawal changes by ${fmt(m.irrigation-b.irrigation)} m³/year. Compare crop change and drip irrigation using verified local crop requirements. Lower withdrawal can also reduce irrigation return flows.`
]
const range=Math.max(.01,Math.abs(b.depth),Math.abs(m.depth)),y=d=>78-d*64/range
$('out').innerHTML=`<section><span class="tag">Annual stage of extraction</span><div class="cards">${cards([['Baseline',pct(b)],['Scenario',pct(m)]])}</div><h2>${roleNames[role]}</h2><div>${advice[role]}</div>${v.useWtf&&(!m.rif||!b.rif)?'<p>Zero infiltration estimate. WTF comparison skipped for that case.</p>':''}</section>
<section><h2>90-day depth change</h2><p>Blue · baseline ${fmt(b.depth)} m &nbsp; Green · scenario ${fmt(m.depth)} m</p><svg viewBox="0 0 350 165" role="img" aria-label="Baseline and proposed depth changes over 90 days"><path d="M12 78H330" stroke="#a7bdc6"/><path d="M12 78L330 ${y(b.depth)}" stroke="#325a99" stroke-width="5"/><path d="M12 78L330 ${y(m.depth)}" stroke="#00826f" stroke-dasharray="7 3" stroke-width="3"/><g font-size="11" fill="#506b79"><text x="12" y="12">Deeper</text><text x="12" y="143">Shallower</text><text x="12" y="162">Day 0</text><text x="290" y="162">Day 90</text></g></svg><p>Seasonal withdrawal ${fmt(m.seasonDraft)} m³ · net recharge ${fmt(m.seasonRecharge)} m³</p></section>
<section><h2>Annual water balance · m³</h2>${bars(['Gross inflow','Extractable','Withdrawal'],[m.gross,m.egr,m.draft])}<table><thead><tr><th>Component</th><th>Base</th><th>Policy</th></tr></thead><tbody>${[['rainfall','Rainfall'],['other','Other sources'],['returns','GW returns'],['managed','Interventions'],['egr','Extractable'],['irrigation','Irrigation'],['domestic','Domestic'],['industry','Industry'],['livestock','Livestock'],['draft','Total draft']].map(x=>comparison(...x)).join('')}</tbody></table></section>
<section><details id="audit"><summary>Model inputs and assumptions</summary>${fields.map(([id,k])=>`<div>${k} · ${v[id]}</div>`).join('')}<p>WTF ${v.useWtf?'enabled':'disabled'} · Illustrative scenario only. No site calibration.</p></details></section>`
}
$('form').oninput=run;$('role').onchange=run
$('resetModel').onclick=()=>{for(const [id,,d] of fields)$('x'+id).value=d;$('useWtf').checked=false;run()}
$('report').onclick=()=>{if($('audit'))$('audit').open=true;docs.open=true;window.print()}
run()
}
function mobile(){
const media=matchMedia('(max-width: 820px), (max-height: 540px) and (pointer: coarse)')
const by=id=>document.getElementById(id),card=by('mw-detail'),atlas=by('atlas'),mode=by('map-mode')
const icon=path=>`<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`
const icons=['M3 5l6-2 6 3 6-2v15l-6 2-6-3-6 2z M9 3v15M15 6v15','M4 4v16h17M9 15v-4M14 15V5M19 15V8','M3 7h5m4 0h9M3 17h10m4 0h4M8 4h4v6H8zM13 14h4v6h-4z']
const style=document.createElement('style')
style.textContent=`nav button svg{display:none}
@media (max-width:820px),(max-height:540px) and (pointer:coarse){
:host{--safe:env(safe-area-inset-bottom,0px)}
main{padding:calc(17px + env(safe-area-inset-top)) max(15px,env(safe-area-inset-right)) calc(95px + var(--safe)) max(15px,env(safe-area-inset-left));overscroll-behavior:contain}
nav{bottom:0;left:0;transform:none;right:0;display:grid;grid-template-columns:repeat(3,1fr);width:auto;gap:5px;padding:6px max(10px,env(safe-area-inset-right)) calc(6px + var(--safe)) max(10px,env(safe-area-inset-left));border:0;border-top:1px solid #dfe9ec;border-radius:0;box-shadow:0 -4px 20px #122f4210}
nav button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;font-size:11px;line-height:15px;height:54px;padding:3px;border-radius:16px;color:#50657a}
nav button svg{display:block;width:22px;height:22px}
nav button[aria-pressed=true]{background:#dff4f0;color:#006c66}
input,select{font-size:16px;width:100%;min-height:44px}button,summary{min-height:44px}summary{display:flex;align-items:center;justify-content:space-between}summary:after{content:'+';font-size:22px}details[open]>summary:after{content:'−'}
h1{font-size:29px}h2{font-size:17px}section{padding:15px;min-width:0;overflow-wrap:anywhere}.cards{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}.cards section{padding:13px}.row label{flex:1 1 145px}.grid{grid-template-columns:minmax(0,1fr);gap:0}.bar{grid-template-columns:95px minmax(12px,1fr) auto}td,th{font-size:12px}#out table{table-layout:fixed}#out td{overflow-wrap:anywhere}#analytics table:has(#rows),#rows,#rows tr,#rows td{display:block}#analytics table:has(#rows) thead{display:none}#rows tr{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;border-bottom:1px solid #dfe9ec;padding:9px 0}#rows td{padding:0;border:0;color:#526b7b}#rows td:first-child{grid-column:1;grid-row:1}#rows td button{background:none;color:#006e72;border:none;padding:0;text-align:left;font-size:15px}#rows td:nth-child(4){grid-column:2;grid-row:1;font-size:16px;font-weight:800;color:#123649}#rows td:nth-child(4):after{content:' m'}#rows td:nth-child(5){grid-column:1/3}
}`
root.append(style)
const outer=document.createElement('style')
outer.textContent=`
#mw-phone,#mw-grip,#mw-actions{display:none}
body.phone-map{--foot:calc(66px + env(safe-area-inset-bottom,0px));--top:calc(12px + env(safe-area-inset-top,0px));--edge:max(12px,env(safe-area-inset-left),env(safe-area-inset-right))}
.phone-map #map,.phone-map #atlas{bottom:var(--foot)!important;height:auto!important}
.phone-map #atlas+div,.phone-map #sidebarToggle,.phone-map #mw-summary,.phone-map .maplibregl-ctrl-top-right,.phone-map .maplibregl-ctrl-scale{display:none!important}
.phone-map #mw-phone{display:block;position:fixed;z-index:120;top:var(--top);left:var(--edge);right:var(--edge);color:#10394b;pointer-events:none}
.phone-map #mw-phone>*{pointer-events:auto}
#mw-phone *{box-sizing:border-box}#mw-phone svg{width:22px;height:22px;flex:none}
#mw-phone button,#mw-actions button{border:none;background:white;color:#12394b;min-height:44px;min-width:44px;font:700 13px Manrope,system-ui;display:flex;align-items:center;justify-content:center;gap:5px;cursor:pointer}
#mw-phone button:active,#mw-actions button:active{background:#dff4f0}
#mw-phone .finder{border-radius:25px;background:#fff;box-shadow:0 4px 20px #112d4930;display:flex;align-items:center;padding:4px 6px 4px 14px;gap:9px}
#mw-phone .finder>svg{color:#008886}
#mw-phone input{min-width:0;flex:1;font-size:16px;outline:none;padding:0;border:0;background:white;color:#14384a}
#mw-phone .finder:focus-within{box-shadow:0 0 0 3px #139891,0 5px 20px #0c405426}
#mw-phone .finder button{border-radius:50%;background:#ecf6f6}
#mw-phone .chips{display:flex;gap:7px;margin-top:9px;overflow:auto;scrollbar-width:none;max-width:100%;width:max-content;border-radius:23px}
#mw-phone .chips button{border-radius:24px;padding:0 14px;white-space:nowrap;flex:none}
#mw-phone .chips button:first-child{background:#11394b;color:white}
#mw-phone [hidden]{display:none!important}
#mw-phone .matches{margin-top:7px;border-radius:18px;overflow:auto;background:white;box-shadow:0 10px 28px #09233c26;max-height:min(40dvh,340px);overscroll-behavior:contain}
#mw-phone .matches button{display:block;text-align:left;padding:12px 16px;width:100%;border-bottom:1px solid #eff3f3}
#mw-phone small{display:block;color:#506b79;font-size:12px;font-weight:500}
#mw-phone .locate{position:fixed;right:var(--edge);top:calc(var(--top) + 118px);border-radius:50%;box-shadow:0 3px 12px #102a4329}
#mw-phone .legend{position:fixed;bottom:calc(var(--foot) + 33px);left:var(--edge);background:white;border-radius:18px;padding:9px 13px;font-size:11px;box-shadow:0 2px 12px #102a431f}
#mw-phone .legend b{margin-right:10px}#mw-phone .legend i{display:inline-block;border-radius:50%;width:8px;height:8px;margin:0 3px 0 6px}
.phone-map #mw-detail:not([hidden]){display:block!important;position:fixed;z-index:140;left:0!important;right:0!important;bottom:var(--foot)!important;top:auto!important;width:100%!important;height:var(--snap,235px);max-height:calc(100dvh - var(--foot) - var(--top) - 6px)!important;overflow:auto;overscroll-behavior:contain;box-sizing:border-box;border-radius:24px 24px 0 0;padding:0 max(19px,var(--edge)) 18px;box-shadow:0 -8px 28px #0d334222;transition:height .2s ease}
.phone-map #mw-grip{display:block;position:sticky;top:0;z-index:2;background:#fff;border:none;width:calc(100% - 44px);height:33px;touch-action:none;cursor:grab}
.phone-map #mw-grip:before{content:'';position:absolute;width:44px;height:5px;border-radius:3px;background:#bed0d6;left:calc(50% + 22px);transform:translateX(-50%);top:12px}
.phone-map #mw-close{top:7px;right:var(--edge);height:44px;width:44px;z-index:3}
.phone-map #mw-detail>.mw-caption{display:none}.phone-map #mw-name{margin:0 48px 0 0;font-size:20px}
.phone-map .mw-measurement{padding:10px 14px;margin:12px 0}.phone-map #mw-value{font-size:25px;margin:0}
.phone-map #mw-actions{display:flex;gap:8px;margin:9px 0}.phone-map #mw-actions button{flex:1;background:#e8f5f3;color:#056460;border-radius:12px}
.phone-map #mw-nearby,.phone-map #mw-detail .mw-btn{font-size:16px;min-height:44px}
.phone-map #sidebar{padding-top:calc(16px + var(--top));padding-bottom:100px;max-width:90vw}.phone-map #sidebarClose{min-width:44px;min-height:44px}
.phone-map.mw-selected .legend,.phone-map.mw-typing .legend,.phone-map.mw-typing .locate,.phone-map.mw-typing #mw-detail:not([hidden]){display:none!important}
.phone-map.mw-selected .maplibregl-ctrl-bottom-right{bottom:var(--snap,235px)}
@media(max-height:540px) and (orientation:landscape){.phone-map #mw-detail:not([hidden]){left:auto!important;width:min(46vw,395px)!important;border-radius:18px 18px 0 0}.phone-map #mw-phone{right:49vw}.phone-map #mw-phone .locate{left:var(--edge);right:auto}.phone-map .legend{display:none}}
@media(prefers-reduced-motion:reduce){.phone-map #mw-detail{transition:none!important}}`
document.head.append(outer)
const ui=document.createElement('div');ui.id='mw-phone'
ui.innerHTML=`<div class="finder">${icon('M12 2C9 7 5 11 5 15a7 7 0 0 0 14 0c0-4-4-8-7-13z M8 15q0 4 4 4')}<input id="mw-find" type="search" autocomplete="off" aria-label="Search wells, districts or states" placeholder="Search wells or places"><button aria-label="Map layers" id="mw-layer">${icon('M2 8l10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5')}</button></div>
<div id="mw-list" class="matches" hidden></div><div class="chips" id="mw-chips"><button id="mw-home">All India</button><button id="mw-mode">Districts</button><button id="mw-key">Legend</button></div>
<button id="mw-gps" class="locate" aria-label="Locate me">${icon('M12 2v4m0 12v4M2 12h4m12 0h4M19 12a7 7 0 1 1-14 0 7 7 0 1 1 14 0M12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4')}</button>
<div class="legend"><b id="mw-total">MapMyWater</b><span id="mw-colors"><i style="background:#16a34a"></i>≤12 h<i style="background:#f59e0b"></i>12–48 h<i style="background:#94a3b8"></i>48+ h</span></div>`
document.body.append(ui)
if(mode){const availability=()=>by('mw-mode').disabled=mode.hidden;new MutationObserver(availability).observe(mode,{attributes:true,attributeFilter:['hidden']});availability()}
const input=by('mw-find'),list=by('mw-list'),grip=document.createElement('button')
grip.id='mw-grip';grip.setAttribute('aria-label','Expand or collapse details')
const actions=document.createElement('div');actions.id='mw-actions';actions.innerHTML='<button id="mw-stats">Analytics</button><button id="mw-plan">Plan scenario</button>'
if(card){
 card.prepend(grip);card.querySelector('.mw-measurement')?.after(actions)
 actions.children[0].onclick=()=>tab(1);actions.children[1].onclick=()=>tab(2)
}
let snap=1,drag=null,moved=false
function height(){return [98,Math.min(265,innerHeight*.42),innerHeight*.75][snap]}
function settle(n){snap=n;document.body.style.setProperty('--snap',height()+'px');if(card)card.scrollTop=0;grip.setAttribute('aria-expanded',String(n===2))}
grip.onpointerdown=e=>{drag=[e.clientY,card.clientHeight];moved=false;grip.setPointerCapture(e.pointerId);card.style.transition='none'}
grip.onpointermove=e=>{if(!drag)return;const delta=drag[0]-e.clientY;if(Math.abs(delta)>5)moved=true;document.body.style.setProperty('--snap',Math.min(innerHeight*.8,Math.max(88,drag[1]+delta))+'px')}
grip.onpointerup=e=>{if(!drag)return;const dy=drag[0]-e.clientY;drag=null;card.style.transition='';settle(Math.abs(dy)<26?snap:Math.min(2,Math.max(0,snap+Math.sign(dy))))}
grip.onpointercancel=()=>{drag=null;card.style.transition='';settle(snap)}
grip.onclick=e=>{if(!moved||!e.detail)settle(snap===2?1:2);moved=false}
function dismiss(){list.hidden=true;by('mw-chips').hidden=false;input.blur();document.body.classList.remove('mw-typing')}
function search(){
 list.replaceChildren();list.hidden=false;by('mw-chips').hidden=true;document.body.classList.add('mw-typing')
 const q=input.value.trim().toLowerCase()
 if(atlas&&!atlas.hidden&&by('district-names')?.options?.length){
 const choices=Array.from(by('district-names').options).filter(o=>o.value.toLowerCase().includes(q)).slice(0,60)
 for(const option of choices){const b=document.createElement('button');b.textContent=option.value;b.onclick=()=>{const d=by('district-search');d.value=option.value;d.dispatchEvent(new Event('input',{bubbles:true}));d.dispatchEvent(new Event('change',{bubbles:true}));dismiss();input.value=''};list.append(b)}
 if(!choices.length)list.textContent='No matching districts'
 return
 }
 const hits=q?all.filter(s=>[s.name,s.state,s.district].some(t=>t?.toLowerCase().includes(q))).slice(0,60):all.slice(0,6)
 const hint=document.createElement('small');hint.style.padding='10px 16px';hint.textContent=!all.length?'Station data unavailable':!q?'Latest observations':hits.length===60?'First 60 matches · refine your search':hits.length+' matches';list.append(hint)
 for(const s of hits){
 const b=document.createElement('button'),sub=document.createElement('small');b.textContent=s.name;sub.textContent=s.district+' · '+s.state+' · '+fmt(s.latest.levelMeters)+' m';b.append(sub);list.append(b)
 b.onclick=()=>{dismiss();input.value='';window.dispatchEvent(new CustomEvent('mw-focus',{detail:s}))}
 }
}
input.oninput=input.onfocus=search
input.onkeydown=e=>{if(e.key==='Escape')dismiss();if(e.key==='Enter')list.querySelector('button')?.click()}
document.addEventListener('pointerdown',e=>{if(!list.hidden&&!ui.contains(e.target))dismiss()})
by('mw-layer').onclick=()=>{dismiss();by('sidebarToggle')?.click()}
by('mw-gps').onclick=()=>{dismiss();if(atlas&&!atlas.hidden)mode.click();(document.querySelector('.maplibregl-ctrl-geolocate')||by('locateBtn'))?.click()}
by('mw-key').onclick=()=>{const key=by('mw-colors');key.hidden=!key.hidden}
by('mw-mode').onclick=()=>{by('mw-close')?.click();mode?.click();by('mw-mode').textContent=atlas?.hidden?'Districts':'Well map'}
by('mw-home').onclick=()=>{by('mw-close')?.click();by('reset-district')?.click();if(atlas&&!atlas.hidden)mode?.click();by('mw-mode').textContent='Districts';window.dispatchEvent(new Event('mw-india'))}
window.addEventListener('mw-station',()=>{if(media.matches){dismiss();settle(1)}})
function sync(){
 document.body.classList.toggle('phone-map',media.matches)
 for(let i=0;i<3;i++){
 const b=$('t'+i);b.setAttribute('aria-label',labels[i]);b.innerHTML=media.matches?icon(icons[i])+['Explore','Analytics','Decisions'][i]:labels[i]
 }
 if(!media.matches)dismiss()
 if(atlas){const updateMode=()=>{by('mw-mode').textContent=atlas.hidden?'Districts':'Well map';input.placeholder=atlas.hidden?'Search wells or places':'Search districts'};updateMode();if(!atlas.dataset.mwObserved){new MutationObserver(updateMode).observe(atlas,{attributes:true,attributeFilter:['hidden']});atlas.dataset.mwObserved='1'}}
 settle(snap);window.dispatchEvent(new Event('resize'))
}
media.addEventListener('change',sync);sync()
if(window.visualViewport)window.visualViewport.addEventListener('resize',()=>{if(media.matches)list.style.maxHeight=Math.max(85,Math.min(innerHeight*.4,window.visualViewport.height-105))+'px'})
const count=by('mw-count')
if(count){const read=()=>by('mw-total').textContent=count.textContent;new MutationObserver(read).observe(count,{childList:true,subtree:true});read()}
}
function studio(){
const doc=document,html=doc.documentElement,by=id=>doc.getElementById(id)
const panel=by('sidebar'),opener=by('sidebarToggle'),close=by('sidebarClose')
const system=matchMedia('(prefers-reduced-motion: reduce)'),compact=matchMedia('(max-width:820px)')
const modes=['light','dark','glass'],names=['Light','Dark','Clear Glass']
const read=(k,d)=>{try{return localStorage.getItem('mmw.'+k)||d}catch{return d}}
function save(k,v){try{localStorage.setItem('mmw.'+k,v)}catch{}}
const line=p=>`<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${p}"/></svg>`
const logo=line('M12 2C10 6 4 11 4 15a8 8 0 0 0 16 0c0-4-6-9-8-13z M8 15q1 4 5 4')
const menuIcon=line('M3 7h18M3 12h14M3 17h10')
if(!panel||!opener||!close||!panel.querySelector('.brand'))return;const skin=doc.createElement('style')
skin.textContent="html[data-theme]{--w-bg:#f2f7f8;--w-card:#fff;--w-in:#edf4f6;--w-fg:#123548;--w-dim:#506978;--w-line:#d7e5eb;--w-ac:#006f70;--w-picked:#d4f3ee;--w-blur:none;--w-shadow:0 8px 30px #09233919;--w-primary:#103e4e;--w-green:#048580;color-scheme:light}\nhtml[data-theme=dark]{--w-bg:#091522;--w-card:#112638;--w-in:#193447;--w-fg:#eff8ff;--w-dim:#aec8d6;--w-line:#324959;--w-ac:#65e2d5;--w-picked:#16484c;--w-shadow:0 8px 26px #0004;--w-primary:#145054;--w-green:#51c9bf;color-scheme:dark}\nhtml[data-theme=glass]{--w-bg:#d5ecee;--w-card:#f6fcffed;--w-in:#ffffffb0;--w-line:#ffffffc9;--w-dim:#365365;--w-shadow:inset 0 1px 1px #fff,0 9px 34px #08394e23;--w-picked:#c1eee7}\n@supports ((backdrop-filter:blur(1px)) or (-webkit-backdrop-filter:blur(1px))){html[data-theme=glass]{--w-card:rgba(245,253,255,.78);--w-blur:blur(25px) saturate(155%)}}\n@media(prefers-reduced-transparency:reduce){html[data-theme=glass]{--w-card:#f2fafe;--w-blur:none}}\nhtml[data-theme] body{color:var(--w-fg);background:var(--w-bg)}\nhtml[data-theme] :is(#atlas+div,#sidebarToggle,#mw-detail,#mw-summary,#mw-phone .finder,#mw-phone .chips button,#mw-phone .legend,#mw-phone .locate,#mw-phone .matches,.maplibregl-ctrl-group,.maplibregl-popup-content){\ncolor:var(--w-fg)!important;background:var(--w-card)!important;border:1px solid var(--w-line)!important;box-shadow:var(--w-shadow)!important;backdrop-filter:var(--w-blur);-webkit-backdrop-filter:var(--w-blur)}\nhtml[data-theme] :is(#mw-detail,#mw-summary,#atlas+div,#mw-phone) :is(button,input,select){color:var(--w-fg)!important;background:var(--w-in)!important;border-color:var(--w-line)!important}\nhtml[data-theme] #mw-phone .chips button:first-child{background:var(--w-primary)!important;color:white!important}\nhtml[data-theme] #mw-phone .finder input,html[data-theme] #mw-grip{background:transparent!important}\nhtml[data-theme] :is(#mw-phone small,#district-status,.mw-small,.mw-caption,.mw-row span){color:var(--w-dim)!important}\nhtml[data-theme] :is(.mw-row,#mw-results button){border-color:var(--w-line)}\nhtml[data-theme] .mw-measurement{background:var(--w-in)}\nhtml[data-theme] #mw-value,html[data-theme] #mw-actions button{color:var(--w-ac)!important}\nhtml[data-theme=dark] .maplibregl-ctrl-icon{filter:invert(1)}\nhtml[data-theme=dark] #atlas{background:#0c1e31!important}html[data-theme=dark] #district-map{filter:invert(.83) hue-rotate(165deg)}\nhtml[data-theme] #sidebarToggle{display:grid;place-items:center;width:44px;height:44px;top:16px;left:10px}\nhtml[data-theme] body.phone-map #sidebarToggle{display:none!important}\nhtml[data-theme] :is(button,input,select,a,[role=button]):focus-visible{outline:3px solid var(--w-ac);outline-offset:2px}\n#water-drawer{position:fixed;inset:12px auto 12px 12px;margin:0;padding:0;width:min(364px,94vw);height:calc(100% - 24px);max-height:none;max-width:none;border:1px solid var(--w-line);border-radius:25px;background:var(--w-card);color:var(--w-fg);box-shadow:var(--w-shadow);-webkit-backdrop-filter:var(--w-blur);backdrop-filter:var(--w-blur);overflow:hidden}\n#water-drawer::backdrop{background:#071b3061}\n#water-drawer #sidebar{position:static!important;visibility:visible;width:100%!important;max-width:none;height:100%;padding:0 18px 24px;background:transparent!important;color:var(--w-fg);border:none;box-shadow:none!important;box-sizing:border-box;overscroll-behavior:contain}\n#water-drawer .sidebar-header{position:sticky;top:0;background:var(--w-card);backdrop-filter:var(--w-blur);-webkit-backdrop-filter:var(--w-blur);padding:14px 0;z-index:3;margin-bottom:5px}\n#water-drawer .brand{gap:11px}#water-drawer strong{font-size:18px;letter-spacing:-.6px}#water-drawer small{display:block;font-size:11px;line-height:1.6;color:var(--w-dim)}\n.water-logo{display:grid;place-items:center;width:41px;height:41px;border-radius:14px;background:linear-gradient(140deg,#037980,#123a56);color:#fff}\n#water-drawer button{cursor:pointer;min-height:44px;color:var(--w-fg);font:700 12px Manrope,system-ui;border-radius:13px;border:1px solid var(--w-line);background:var(--w-in);padding:5px}\n#water-drawer #sidebarClose{width:44px;display:grid;place-items:center;border-radius:50%}\n.water-net{background:radial-gradient(ellipse at 100% 100%,#14877f,transparent 75%),linear-gradient(130deg,#0e2d47,#114b62);padding:18px;border-radius:19px;color:#fff}\n.water-net span,#water-drawer h3{font-size:11px;letter-spacing:1.4px;text-transform:uppercase;font-weight:800}\n#water-drawer .water-net strong{display:block;font-size:27px;line-height:1.55}\n#water-drawer .water-net small{color:#e0f7f7}#water-drawer h3{margin:20px 0 9px;color:var(--w-dim)}\n.water-tabs,.water-modes{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}\n#water-drawer button[aria-pressed=true]{color:var(--w-ac);background:var(--w-picked);border-color:var(--w-ac)}\n.water-modes i{display:block;height:38px;background:linear-gradient(120deg,#fff,#d7ebf3);margin-bottom:5px;border-radius:8px;border:1px solid #839aad55;position:relative;overflow:hidden}\n.water-modes i:after{content:'';position:absolute;inset:7px 10px 0;border-radius:6px 6px 0 0;background:#ffffffc2;border:1px solid #ffffffae;box-shadow:0 2px 6px #0c465933}\n.water-modes button:nth-child(2) i{background:#08182a}.water-modes button:nth-child(2) i:after{background:#224153;border-color:#386076}\n.water-modes button:last-child i{background:linear-gradient(130deg,#48bda9,#cceafa,#5393c6)}.water-modes button:last-child i:after{background:#fff4}\n.water-motion,#water-drawer footer a{display:flex;align-items:center;justify-content:space-between;font-size:13px;font-weight:600;min-height:44px}\n#water-drawer input{width:19px;height:19px;accent-color:var(--w-ac)}\n#water-drawer .accordion-item{background:var(--w-in);border:1px solid var(--w-line);border-radius:14px;box-shadow:none}\n#water-drawer .accordion-title{min-height:44px;padding:0 13px;font-size:14px;color:var(--w-fg)}#water-drawer .accordion-title:hover{background:var(--w-picked)}\n#water-drawer .control-row{min-height:40px;color:var(--w-fg);margin:0}#water-drawer .control-row label{cursor:pointer;flex:1;padding:7px 0}\n.water-colors>div{display:flex;align-items:center;gap:9px;height:32px}.water-colors i{width:10px;height:10px;border-radius:50%}\n#water-drawer footer a{color:var(--w-ac);text-decoration:none;border-bottom:1px solid var(--w-line)}#water-drawer footer p{font-size:13px;font-weight:700;margin-bottom:5px}\n@media(max-width:820px){#water-drawer{inset:auto 0 0;width:100%;height:90vh;height:90dvh;border-radius:25px 25px 0 0;box-sizing:border-box}#water-drawer #sidebar{padding:0 max(17px,env(safe-area-inset-right)) calc(25px + env(safe-area-inset-bottom)) max(17px,env(safe-area-inset-left))}}\nhtml[data-motion=on] :is(#water-drawer button,.mw-btn,#mw-phone button,.mw-measurement,#mw-detail,#mw-summary){transition:background-color .23s,color .23s,border-color .23s,box-shadow .23s,height .21s ease}\nhtml[data-motion=on] #water-drawer .accordion-item.active .accordion-content{animation:water-open .24s ease-out}\n@keyframes water-open{from{opacity:0;transform:translateY(-6px)}}\nhtml[data-motion=off] :is(#water-drawer,#mw-detail,#mw-summary,#mw-phone,.sidebar) * ,html[data-motion=off] #mw-detail{animation:none!important;transition:none!important}"
doc.head.append(skin)
const inside=doc.createElement('style');inside.textContent=":host{color:var(--w-fg);--a:var(--w-ac)}main{background:var(--w-bg);color:var(--w-fg)}\n:host([data-theme=glass]) main{background:radial-gradient(ellipse at 12% 0,#bae6dfbb,transparent 65%),linear-gradient(135deg,#dcecf5ef,#a6c7dced)}\nnav,section{color:var(--w-fg);border-color:var(--w-line);background:var(--w-card);backdrop-filter:var(--w-blur);-webkit-backdrop-filter:var(--w-blur);box-shadow:var(--w-shadow)}\nnav button,button,select,input,#rows td button{background:var(--w-in);border-color:var(--w-line);color:var(--w-fg)}\nnav button{background:transparent}nav button[aria-pressed=true],button[aria-pressed=true]{background:var(--w-picked);color:var(--w-ac)}\nbutton:hover{background:var(--w-picked)}a,summary,#rows td button{color:var(--w-ac)}\nsmall,p,label,#rows td{color:var(--w-dim)}#rows td:nth-child(4){color:var(--w-fg)}\ntd,th,#rows tr{border-color:var(--w-line)}\n.cards section:first-child{background:var(--w-primary);color:#fff}\n.bar i{background:var(--w-in)}.bar b{background:var(--w-green)}\n:host([data-theme=dark]) svg text{fill:var(--w-dim)}:host([data-theme=dark]) svg [stroke=\"#325a99\"]{stroke:#91b6ff}:host([data-theme=dark]) svg polyline,:host([data-theme=dark]) svg [stroke=\"#00826f\"]{stroke:var(--w-green)}\n#water-options{float:right;display:inline-flex;min-height:44px;align-items:center;gap:7px;font-size:12px}\n#water-options svg{height:18px;width:18px}\n:host([data-motion=on]) button{transition:color .2s,background .2s,border-color .2s}\n:host([data-motion=off]) *{animation:none!important;transition:none!important}\n@media(max-width:540px){article>h1{clear:both;padding-top:8px}article>.tag{max-width:60%}#water-options{padding:8px}}\n@media print{#water-options{display:none}main,section{background:white;color:#111;box-shadow:none}small,p,label{color:#222}}";root.append(inside)
skin.textContent+="html[data-theme=glass]{\n--w-bg:#e8ebed;--w-card:#f8f9fa;--w-in:#fff;--w-line:#cbd1d5;--w-fg:#20262b;--w-dim:#48515a;--w-ac:#075e62;--w-primary:#273539;--w-green:#187875;--w-picked:#d2ebe7;--w-blur:none;--w-shadow:0 2px 4px #27333c09,0 12px 32px #27333c16,inset 0 1px 0 #ffffffba;\nfont-synthesis:none}\n@supports ((backdrop-filter:blur(1px)) or (-webkit-backdrop-filter:blur(1px))){\nhtml[data-theme=glass][data-surface=clear]{--w-card:linear-gradient(125deg,#ffffffde,#f3f5f7cc 58%,#fcfdfed9);--w-in:#ffffff9e;--w-line:#ffffffca;--w-blur:blur(23px) saturate(128%);--w-shadow:inset 0 1px 0 #fff,0 0 0 1px #18233012,0 3px 6px #17232d0a,0 14px 34px #1625321c}\n}\nhtml[data-theme=glass] :is(#mw-summary,#mw-detail,#atlas+div,.maplibregl-popup-content,#water-drawer){border-radius:24px!important}\nhtml[data-theme=glass] #mw-phone .finder{border-radius:30px!important}\nhtml[data-theme=glass] :is(#mw-search,#district-search,#mw-nearby){border:1px solid #53606f30!important;border-radius:16px!important;min-height:44px}\nhtml[data-theme=glass] :is(#mw-phone input,#district-search,#mw-search)::placeholder{color:#4b555c;opacity:1}\nhtml[data-theme=glass] #mw-detail .mw-measurement{background:linear-gradient(110deg,#d4ebe8,#ebf3f1);border:1px solid #ffffffc4;border-radius:18px}\nhtml[data-theme=glass] .mw-row{border-color:#26334220}html[data-theme=glass] .mw-row strong{font-variant-numeric:tabular-nums}\nhtml[data-theme=glass] #water-drawer .water-net{background:linear-gradient(118deg,#273239,#344950 74%,#2f5758);border-radius:20px}\nhtml[data-theme=glass] #water-drawer .water-modes button:last-child i{background:linear-gradient(125deg,#adbcc2,#eef1f3 48%,#729b99)}\nhtml[data-theme=glass] #water-drawer .sidebar-header{border-bottom:1px solid #24354417}\nhtml[data-theme=glass] #water-drawer button:not([aria-pressed=true]),html[data-theme=glass] #water-drawer .accordion-item{border-color:#3c505f22}\nhtml[data-theme=glass] #water-drawer::backdrop{background:#1a242d42}\nhtml[data-theme=glass] #mw-close{border-radius:50%!important}\n#water-drawer #surface-setting{width:21px;height:21px;flex-shrink:0}#water-drawer #surface-row{min-height:48px;cursor:pointer}#water-drawer #surface-row[hidden]{display:none}\nhtml[data-theme=glass] #atlas{background:#dee5e8!important}\nhtml[data-theme=glass] #mw-phone .matches button{border-bottom:1px solid #38485b20!important}\nhtml[data-theme=glass] #mw-phone .legend{font-weight:650}\nhtml[data-theme=glass] #mw-phone .chips button{box-shadow:inset 0 1px 1px #ffffff80,0 3px 9px #1322351c!important}\n@media(max-width:820px),(max-height:540px) and (pointer:coarse){html[data-theme=glass] body.phone-map #mw-detail:not([hidden]),html[data-theme=glass] #water-drawer{border-radius:26px 26px 0 0!important}html[data-theme=glass] #mw-grip:before{background:#687581}}\n@media(prefers-contrast:more){html[data-theme=glass][data-surface]{--w-card:#fff;--w-line:#72818a;--w-in:#f1f5f6;--w-blur:none;--w-dim:#283239}}"
inside.textContent+=":host([data-theme=glass]) main{background:radial-gradient(ellipse at 10% 2%,#fafbfb,transparent 52%),radial-gradient(ellipse at 90% 75%,#d5e2e2,transparent 48%),#e7eaed;color:var(--w-fg)}\n:host([data-theme=glass]) :is(button,select,input,summary){font-weight:600;letter-spacing:-.01em}\n:host([data-theme=glass]) :is(input,select,button){border-color:#35485824;border-radius:14px}\n:host([data-theme=glass]) nav{border-radius:24px;padding:6px;gap:4px}\n:host([data-theme=glass]) nav button{border:0;border-radius:18px;min-height:44px;color:#343c41}\n:host([data-theme=glass]) nav button[aria-pressed=true]{background:#253238;color:#fff;box-shadow:0 2px 5px #26333530}\n:host([data-theme=glass]) section{border-radius:23px}\n:host([data-theme=glass]) .cards section:first-child{background:linear-gradient(118deg,#273239,#344a50);color:white}\n:host([data-theme=glass]) .cards section:first-child small{color:#e0eeef}\n:host([data-theme=glass]) :is(td,th,#rows tr){border-color:#3f535e26}\n:host([data-theme=glass]) .bar i{background:#dde5e6;border-radius:99px;overflow:hidden}\n:host([data-theme=glass]) .bar b{background:linear-gradient(90deg,#2b595d,#26897e);border-radius:99px}\n:host([data-theme=glass]) select option{background:#fff;color:#20262b}\n:host([data-theme=glass]) :is(h1,h2){color:#20262b}\n:host([data-theme=glass]) :is(input,select,button,summary):focus-visible{outline:3px solid #08756e;outline-offset:2px}\n@media(max-width:820px),(max-height:540px) and (pointer:coarse){\n:host([data-theme=glass]) nav{border-radius:22px 22px 0 0;padding:5px max(9px,env(safe-area-inset-right)) calc(5px + env(safe-area-inset-bottom)) max(9px,env(safe-area-inset-left))}\n:host([data-theme=glass]) :is(input,select){font-size:16px}\n:host([data-theme=glass]) section{border-radius:19px}\n}\n@media print{:host([data-theme=glass]) main,:host([data-theme=glass]) section{background:#fff!important;color:black;box-shadow:none;backdrop-filter:none}}"
const dialog=doc.createElement('dialog')
dialog.id='water-drawer';dialog.setAttribute('aria-label','MapMyWater settings')
doc.body.append(dialog);dialog.append(panel)
opener.innerHTML=menuIcon;opener.setAttribute('aria-label','Map and appearance settings');opener.setAttribute('aria-haspopup','dialog')
const brand=panel.querySelector('.brand')
brand.innerHTML=`<span class="water-logo">${logo}</span><div><strong>MapMyWater</strong><small>Groundwater explorer</small></div>`
close.innerHTML=line('M6 6l12 12M18 6L6 18')
const tools=doc.createElement('div')
tools.innerHTML=`<div class="water-net"><span>Monitoring network</span><strong id="water-total">Loading stations…</strong><small id="water-area"></small><small id="water-date"></small></div>
<h3>Appearance</h3><div class="water-modes">${modes.map((m,i)=>`<button data-look="${m}" type="button"><i></i>${names[i]}</button>`).join('')}</div>
<label class="water-motion" id="surface-row">Solid surfaces for readability <input type="checkbox" id="surface-setting"></label><label class="water-motion">Reduce motion <input type="checkbox" id="motion-setting"></label>
<h3>Workspace</h3><div class="water-tabs">${['Explore','Analytics','Decisions'].map((t,i)=>`<button data-view="${i}">${t}</button>`).join('')}</div><h3>Map layers</h3>`
panel.querySelector('.sidebar-header').after(tools)
const foot=doc.createElement('footer')
foot.innerHTML=`<h3>Project</h3><a href="https://nwdp.nwic.gov.in/dataset/ground-water-level-telemetry-daily-cgwb-as-assam" target="_blank" rel="noopener noreferrer">National Water Data Portal <span>↗</span></a><a href="https://groundwater-dashboard-map-my-water.streamlit.app/R_DSS" target="_blank" rel="noopener noreferrer">Original Streamlit DSS <span>↗</span></a><a id="mw-contact" href="https://github.com/abhishekbhor37/MapMyWater" target="_blank" rel="noopener noreferrer">Contact · Project on GitHub <span>↗</span></a><p>Made with <span aria-label="love" role="img" style="color:#ec5479">♥</span> for India’s groundwater</p><small>© ${new Date().getFullYear()} MapMyWater · Version 4.2.0</small><small>Data courtesy of NWDP and reporting agencies.</small>`
panel.append(foot)
const legend=panel.querySelectorAll('.accordion-content')
if(legend[1])legend[1].querySelector('label').textContent='India boundary · always visible'
if(legend[2])legend[2].insertAdjacentHTML('afterbegin',`<div class="water-colors">${[['#16a34a','Up to 12 hours'],['#f59e0b','Over 12 to 48 hours'],['#94a3b8','Over 48 hours'],['#0284c7','Selected station']].map(([c,label])=>`<div><i style="background:${c}"></i>${label}</div>`).join('')}</div>`)
for(const title of panel.querySelectorAll('.accordion-title')){
 title.setAttribute('role','button');title.tabIndex=0
 const reflect=()=>title.setAttribute('aria-expanded',String(title.parentElement.classList.contains('active')))
 reflect();new MutationObserver(reflect).observe(title.parentElement,{attributes:true,attributeFilter:['class']})
 title.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();title.click()}}
}
const toggle=by('motion-setting')
let reduced=read('motion','on')==='off'
function motion(){
 const off=system.matches||reduced
 html.dataset.motion=off?'off':'on';host.dataset.motion=html.dataset.motion
 toggle.checked=off;toggle.disabled=system.matches
 if(off)for(const a of doc.getAnimations?.()||[])if(a.id==='water')a.cancel()
}
motion();system.addEventListener('change',motion)
toggle.onchange=()=>{reduced=toggle.checked;save('motion',reduced?'off':'on');motion()}
function play(node,frames,ms=270,delay=0){
 if(!node?.animate||html.dataset.motion==='off')return
 return node.animate(frames,{id:'water',duration:ms,delay,easing:'cubic-bezier(.2,.8,.2,1)',fill:'backwards'})
}
const rise=[{opacity:0,transform:'translateY(13px) scale(.99)'},{opacity:1,transform:'none'}]
const solid=by('surface-setting'),reduceGlass=matchMedia('(prefers-reduced-transparency: reduce)'),contrast=matchMedia('(prefers-contrast: more)')
let opaque=read('solid','no')==='yes'
function surface(){
 const force=reduceGlass.matches||contrast.matches
 solid.checked=opaque||force;solid.disabled=force
 html.dataset.surface=solid.checked?'solid':'clear'
 by('surface-row').hidden=html.dataset.theme!=='glass'
}
solid.onchange=()=>{opaque=solid.checked;save('solid',opaque?'yes':'no');surface()}
reduceGlass.addEventListener('change',surface);contrast.addEventListener('change',surface)
function appearance(value,clicked=false){
 const mode=modes.includes(value)?value:'light'
 html.dataset.theme=mode;host.dataset.theme=mode;surface()
 doc.querySelector('meta[name="theme-color"]')?.setAttribute('content',mode==='dark'?'#0b1724':mode==='glass'?'#e8ebed':'#f4f8fa')
 for(const b of tools.querySelectorAll('[data-look]'))b.setAttribute('aria-pressed',String(mode===b.dataset.look))
 if(clicked){save('theme',mode);play(tools.querySelector('.water-net'),rise,360)}
}
appearance(read('theme','glass'))
for(const b of tools.querySelectorAll('[data-look]'))b.onclick=()=>appearance(b.dataset.look,true)
function show(){
 if(dialog.open)return
 by('mw-find')?.blur()
 for(const [a,b] of [['total','count'],['area','coverage'],['date','generated']])by('water-'+a).textContent=by('mw-'+b)?.textContent||''
 if(!by('water-total').textContent)by('water-total').textContent=all.length?fmt(all.length)+' stations':'MapMyWater'
 for(const b of tools.querySelectorAll('[data-view]'))b.setAttribute('aria-pressed',String(active===+b.dataset.view))
 panel.classList.add('open');panel.setAttribute('aria-hidden','false')
 dialog.showModal();panel.scrollTop=0;close.focus({preventScroll:true})
 play(dialog,[{opacity:.2,transform:compact.matches?'translateY(65px)':'translateX(-70px)'},{opacity:1,transform:'none'}],330)
}
function hide(){
 if(!dialog.open)return
 dialog.close();panel.classList.remove('open');panel.setAttribute('aria-hidden','true')
}
for(const b of tools.querySelectorAll('[data-view]'))b.onclick=()=>{hide();tab(+b.dataset.view)}
opener.addEventListener('click',e=>{e.stopImmediatePropagation();show()},true)
close.addEventListener('click',e=>{e.stopImmediatePropagation();hide()},true)
dialog.addEventListener('cancel',e=>{e.preventDefault();hide()})
dialog.onclick=e=>{if(e.target===dialog)hide()}
const prefs=doc.createElement('button');prefs.id='water-options';prefs.innerHTML=menuIcon+' Settings';prefs.onclick=show
root.querySelector('.tag').before(prefs)
by('mw-layer')?.setAttribute('aria-label','Map layers and appearance')
function sparkle(e){
 if(html.dataset.motion==='off')return
 const node=e.composedPath().find(n=>n.matches?.('button,a,summary,.accordion-title,.control-btn,input[type=checkbox],input[type=radio],.maplibregl-canvas'))
 if(!node||node.disabled||node.id==='mw-grip')return
 if(!node.matches('canvas,#mw-grip,#sidebarToggle'))play(node,[{scale:'1'},{scale:'.94',offset:.26},{scale:'1.025',offset:.72},{scale:'1'}],260)
 if(!e.detail||!e.clientX&&!e.clientY)return
 const wave=doc.createElement('i')
 Object.assign(wave.style,{position:'fixed',pointerEvents:'none',borderRadius:'50%',width:'22px',height:'22px',left:e.clientX-11+'px',top:e.clientY-11+'px',zIndex:99999,background:'#15d4ca40',border:'1px solid #4ad9cd'})
 const parent=dialog.open?dialog:doc.body;parent.append(wave)
 const a=play(wave,[{opacity:1,transform:'scale(.35)'},{opacity:0,transform:'scale(2.7)'}],420)
 if(a)a.onfinish=a.oncancel=()=>wave.remove();else wave.remove()
}
doc.addEventListener('click',sparkle,true)
window.addEventListener('mw-station',()=>requestAnimationFrame(()=>{
 play(by('mw-detail'),rise,300);play(by('mw-value'),[{opacity:.3,transform:'translateY(6px)'},{opacity:1,transform:'none'}],320,60)
}))
const count=by('mw-count')
if(count)new MutationObserver(()=>{play(count,rise,300);if(dialog.open){by('water-total').textContent=count.textContent;by('water-area').textContent=by('mw-coverage')?.textContent||'';by('water-date').textContent=by('mw-generated')?.textContent||''}}).observe(count,{childList:true})
let previous=active
const transition=()=>{
 if(previous===active)return;previous=active
 if(active){
 play($('title'),rise,310)
 const view=$(active===1?'analytics':'dss')
 Array.from(view.querySelectorAll('section')).slice(0,6).forEach((n,i)=>play(n,rise,340,i*32))
 }else play(by('mw-summary'),rise)
}
new MutationObserver(transition).observe($('title'),{childList:true})
function charts(node){
 for(const bar of node.querySelectorAll('.bar b'))play(bar,[{transform:'scaleX(0)',transformOrigin:'left'},{transform:'scaleX(1)',transformOrigin:'left'}],470)
 for(const curve of node.querySelectorAll('svg polyline,svg path[stroke-width]'))play(curve,[{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0 0 0 0)'}],540)
}
for(const n of [$('out'),$('levels'),$('ages'),$('history')]){
 let timer
 new MutationObserver(()=>{clearTimeout(timer);timer=setTimeout(()=>charts(n),100)}).observe(n,{childList:true})
}
}
assessment();tab(0);mobile();studio()
let prior
window.addEventListener('mw-station',event=>{prior=event.detail;if(prior?.latest){choose(prior);$('state').value=prior.state;districts();$('district').value=prior.district;$('query').value='';render()}})
;(async()=>{
 try{
 const loader=window.__mwGetData||(async()=>{for(const url of ['/api/v1/india/latest','/data/national-wells.json']){try{const r=await fetch(url);if(!r.ok)continue;const d=await r.json();if(d.stations?.length)return {...d,__endpoint:url}}catch{}}return null})
 const d=await loader()
 if(d?.stations?.length){
 all=d.stations.filter(s=>s.name&&Number.isFinite(s.latest?.levelMeters)).sort((a,b)=>Date.parse(b.latest.observedAt)-Date.parse(a.latest.observedAt))
 if(all.length){
 const flagged=all.filter(s=>s.quality==='outlier_extreme'||Math.abs(s.latest.levelMeters)>200).length
 const origin=d.__endpoint==='/api/v1/india/latest'?'Live API':'Static snapshot'
 $('notice').textContent='NWDP ('+origin+') · '+(d.complete===false?'Partial coverage · ':'')+(d.stale?'Cached · ':'')+(flagged?flagged+' extreme '+(flagged===1?'value':'values')+' flagged (>200 m) · ':'')+'Imported '+date(d.importedAt)+' IST · Raw signed levels preserved (block field absent in most states)'
 options('state',all.map(s=>s.state));if(prior)$('state').value=prior.state;districts();if(prior)$('district').value=prior.district;render();return
 }
 }
 }catch{}
 $('notice').textContent='National data unavailable. The scenario calculator remains usable.'
})()
})()
})();