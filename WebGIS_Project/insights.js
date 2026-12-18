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
 $('metrics').innerHTML=cards([['Station IDs',fmt(n)],['Median level',n?fmt(median)+' m':'—'],['Within 12 h',fmt(counts[0])],['Older than 48 h',fmt(counts[2])]])
 $('levels').innerHTML=bars(['Below −20','−20 to −10','−10 to −5','−5 to 0','Zero','Above 0'],bins)
 $('ages').innerHTML=bars(['Up to 12 h','12–48 h','Over 48 h','Unknown'],counts)
 page=0;table()
}
function table(){
 $('rows').replaceChildren()
 for(const s of filtered.slice(page*8,page*8+8)){
 const tr=$('rows').insertRow(),b=document.createElement('button');b.textContent=s.name;b.onclick=()=>{choose(s);$('chosen').scrollIntoView({block:'center'})};tr.insertCell().append(b)
 for(const v of [s.district,s.state,fmt(s.latest.levelMeters),date(s.latest.observedAt)])tr.insertCell().textContent=v
 }
 $('page').textContent=filtered.length?`${page+1} / ${Math.ceil(filtered.length/8)}`:'No matching stations'
 $('prev').disabled=!page;$('next').disabled=(page+1)*8>=filtered.length
}
$('prev').onclick=()=>{page--;table()};$('next').onclick=()=>{page++;table()}
$('state').onchange=()=>{districts();render()};$('district').onchange=$('query').oninput=render
$('reset').onclick=()=>{$('state').value=$('query').value='';districts();render()}
$('download').onclick=()=>{
 const quote=v=>'"'+String(v).replace(/"/g,'""').replace(/^[\s]*[=+@-]/,m=>typeof v==='number'?m:"'"+m)+'"'
 const lines=filtered.map(s=>[s.id,s.name,s.district,s.state,s.latitude,s.longitude,s.latest.observedAt,s.latest.levelMeters].map(quote).join(','))
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['id,name,district,state,latitude,longitude,observedAt,levelMeters\n'+lines.join('\n')],{type:'text/csv'}));a.download='MapMyWater-stations.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
function assessment(){
const groups=[["Assessment area and rainfall",["area","Assessment area (km²)",1,0.000001],["sy","Specific yield (%)",5,0.001,100],["rain","Annual rainfall (mm)",1000],["threshold","Annual threshold (mm)",100],["factor","Rainfall infiltration (%)",12,0,100],["loss","Natural discharge (%)",10,0,100],["share","90-day share of non-return recharge (%)",25,0,100],["wtf","Normalised annual WTF estimate (m³)",0]],["Other recharge · annual",["canalArea","Wetted canal area (m²)",0],["seep","Seepage (mm/day)",0],["days","Canal days",0,0,365],["pond","Average pond area (ha)",0],["wet","Pond days",0,0,365],["rate","Pond recharge (mm/day)",1.4],["storage","Conservation storage (m³)",0],["struct","Storage recharge (%)",40,0,100],["surface","Surface irrigation applied (m³)",0],["srf","Surface return (%)",0,0,100],["gwr","Groundwater return (%)",10,0,100],["stream","Stream recharge (m³)",0]],["Groundwater demand",["pump","Base irrigation pumping (m³/day)",150],["ha","Additional irrigated area (ha)",2],["need","Net crop need (mm/year)",400],["eff","Current efficiency (%)",60,0.01,100],["people","People served",250],["lpcd","Groundwater (L/person/day)",70],["ind","Industrial withdrawal (m³/day)",10],["animals","Livestock count",0],["animalRate","L/head/day",0],["reserve","Future domestic allocation (m³/year, 0 uses current)",0]],["Policy and climate changes",["change","Pumping change (%)",-10,-100,500],["climate","Rainfall change (%)",0,-100,500],["effNew","Proposed efficiency (%)",75,0.01,100],["cropSave","Crop shift savings (%)",0,0,100],["reuse","Industrial reuse (%)",0,0,100],["growth","Population growth (%)",0,-100,500],["mar","Additional managed recharge (m³/year)",0],["harvest","Harvest potential (m³/year)",0],["adopt","Harvest adoption (%)",0,0,100],["target","Target stage (%)",70,0,100]]]
const fields=groups.flatMap(x=>x.slice(1))
const roleNames=['Government officials','Planners','Researchers','Industries','Farmers']
$('dss').innerHTML=`<p>Define an assessment area below. Map filters provide context only. All starting values are examples, independent of the selected well.</p>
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
assessment();tab(0);mobile()
let prior
window.addEventListener('mw-station',event=>{prior=event.detail;if(prior?.latest){choose(prior);$('state').value=prior.state;districts();$('district').value=prior.district;$('query').value='';render()}})
;(async()=>{
 for(const url of ['/api/v1/india/latest','/data/national-wells.json']){
 try{
 const r=await fetch(url);if(!r.ok)continue
 const d=await r.json();if(!d.stations?.length)continue
 all=d.stations.filter(s=>s.name&&Number.isFinite(s.latest?.levelMeters)).sort((a,b)=>Date.parse(b.latest.observedAt)-Date.parse(a.latest.observedAt))
 if(!all.length)continue
 $('notice').textContent='NWDP · '+(d.complete===false?'Partial coverage · ':'')+'Imported '+date(d.importedAt)+' IST'
 options('state',all.map(s=>s.state));if(prior)$('state').value=prior.state;districts();if(prior)$('district').value=prior.district;render();return
 }catch{}
 }
 $('notice').textContent='National data unavailable. The scenario calculator remains usable.'
})()
})()
})();