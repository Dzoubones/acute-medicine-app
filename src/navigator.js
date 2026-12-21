const niGuide = 'https://niformulary.hscni.net/download/80/palliative-care/16901/guidance-for-the-management-of-symptoms-in-adults-in-the-last-days-of-life';
const examples = [
  ['24-hour total','Oral morphine','Oral morphine',15,'×',2,'Two scheduled administrations in this example. No extra doses.'],
  ['Syringe pump • 24 h','Oral morphine','Subcutaneous morphine',30,'÷',2,'This is the amount over the entire day. It is neither an hourly rate nor a volume. Never use this exercise to program a pump.'],
  ['Oral breakthrough','Oral morphine','Oral morphine',30,'÷',6,'The guide also discusses a tenth. Choosing a fraction requires individual clinical review.'],
  ['SC breakthrough','Subcutaneous morphine','Subcutaneous morphine',15,'÷',6,'Important distinction — the published case uses 2 mg after clinical rounding. The arithmetic result alone is not a prescription. Do not generalise this rounding.'],
  ['Oxycodone route','Oral oxycodone','Subcutaneous oxycodone',10,'÷',2,'Table 1 route conversion for the same opioid.'],
  ['Change opioid','Oral morphine','Subcutaneous diamorphine',30,'÷',3,'Table 1 approximate equivalence only. It does not establish a safe starting dose for a switch.']
];
function practicePanel(){
  return '<details class="ni"><summary>NI opioid calculations · Practice</summary><p>Fixed adult training cases only. No assessment data is used. SC means subcutaneous. All quantities are in milligrams.</p>'+
    '<p class="warn">Renal safety check — the NI guide advises against starting morphine below eGFR 60 mL/min. Changing renal function, toxicity, patches or mixed opioids are outside these exercises. Seek specialist review. Do not infer that an existing opioid must be stopped.</p>'+
    examples.map(([title,from,to,amount,op,factor,note],i)=>
      '<details><summary>'+title+'</summary><p>'+from+' · '+amount+' mg '+(i?'over 24 hours':'twice daily')+'</p><p>Find the '+(i===2||i===3?'example breakthrough amount':'24-hour total')+' for '+to.toLowerCase()+'.</p><button data-action="ni'+i+'">Show calculation</button><div role="status" aria-live="polite"></div><p>'+note+'</p></details>').join('')+
    '<button class="ref" data-action="ni-source">Northern Ireland Formulary · March 2023 · Tables and worked examples, pp. 4–5 ↗</button></details>';
}
function workedExample(i){
  const [,from,to,amount,op,factor]=examples[i];
  const value=op==='×'?amount*factor:amount/factor;
  return 'Training arithmetic only — '+from+' '+amount+' mg '+op+' '+factor+' = '+value+' mg ('+to.toLowerCase()+(i===2||i===3?', example fraction only':', total over 24 hours')+').';
}
const stages = ['Clinical assessment','Reversible causes','Goals of care','Symptom review','Anticipatory prescribing','Comfort care plan','Clinical documentation'];
const features = ['Deterioration despite treatment','Reduced consciousness','Increasing weakness','Reduced intake','Difficulty swallowing','Changed breathing','Mottling','Increasing dependence','Reduced urine output'];
const causes = ['Infection or sepsis','Hypoglycaemia','Hypercalcaemia','Opioid toxicity','Urinary retention','Constipation','Dehydration','Medication toxicity','Acute kidney injury','Hypoxia'].map(name=>'Cause • '+name);
const goals = ['Capacity for this decision','Wishes and priorities','Advance care plan','Advance decisions','CPR decision','Treatment escalation plan','People to involve','Spiritual and cultural needs','Preferred place of care'];
const comfort = ['Mouth and lip care','Pressure area care','Hydration','Nutrition and oral intake','Medication review','Observations and investigations','Bladder and bowel care','Psychological care','Spiritual support','Family support','Specialist referral'];
const symptoms = ['Pain','Breathlessness','Agitation','Nausea or vomiting','Respiratory secretions','Suspected opioid toxicity','Catastrophic bleeding','Seizures','Constipation','Urinary retention','Anxiety','Dry mouth'];
const prompts = ['Location, intensity, pattern and previous response','Distress, onset and reversible factors','Delirium, pain and unmet needs','Recent medicines, bowel function and obstruction risk','Distress to the person and concerns of those present','Respiration, consciousness and opioid exposure','Immediate safety, help and existing emergency plan','Duration, recovery and existing rescue plan','Bowel history and obstruction risk','Bladder symptoms and catheter function','Fears, communication needs and preferred support','Oral discomfort and swallowing safety'];
const links = ['Rapid palliative assessment and goals of care','Care in the last days of life and anticipatory prescribing','Palliative pain crisis and opioid safety','Breathlessness in advanced illness','Agitation, delirium and psychological distress at end of life','Nausea, vomiting, bowel obstruction and secretions','Syringe driver prescribing and troubleshooting'];
const linkMap = [0,0,0,1,6,1,1];
const talk = ['What do you understand about what has changed?', 'I am worried time may be short. There is some uncertainty. What matters most to you now?', 'Can we discuss CPR separately from the other treatments and care we can offer?', 'What benefits and burdens of this treatment matter most to you?', 'What concerns you about changes in eating or drinking?', 'Would it help to talk about changes you might notice?', 'Can we go through each concern together with the senior team?'];
const css = `
*{box-sizing:border-box}section{max-width:720px;margin:auto;padding:20px 16px 50px;font:16px/1.45 system-ui;color:#132f49}
header,footer{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
small{color:#096660;letter-spacing:1.4px;font-weight:750;font-size:12px}
h2{font-size:26px;line-height:1.2;margin:16px 0 10px}h3{font-size:17px;margin:18px 0 8px}
p{margin:10px 0;color:#40596d}article,details{background:white;padding:16px;border:1px solid #d6e4e7;border-radius:16px;margin:12px 0}
summary{cursor:pointer;font-weight:650;padding:6px}
button,select,input,textarea{font:inherit;color:inherit;min-height:44px;background:white;border:1px solid #bed2d8;border-radius:11px;padding:10px;max-width:100%}
button{font-weight:650;cursor:pointer}button:hover{border-color:#00766f}button.primary{background:#006e67;color:white;border:0;padding:13px 18px}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(145px,100%),1fr));gap:8px}
label{display:block;margin:10px 0;font-weight:550}label.check{display:flex;align-items:center;gap:10px;min-height:44px;margin:0}
select,textarea,input:not([type=checkbox]){display:block;width:100%;margin:5px 0;font-weight:400}input[type=checkbox]{width:20px;min-height:20px;accent-color:#00756d}
textarea{min-height:92px}#draft{min-height:320px}progress{width:100%;accent-color:#00756d}
.warn,.urgent{border-radius:10px;background:#fff1d6;color:#704200;padding:12px}.urgent{color:#922737;background:#fff0f0}
.hero{background:#102e4a;color:white;padding:20px;border-radius:18px;margin:14px 0}.hero p,.hero small{color:#c0ece6}
footer{margin:18px 0}.ref{font-size:14px;text-align:left;color:#00665e;width:100%;margin-top:6px}
@media print{header,footer,button,details,section>*:not(pre){display:none}pre{white-space:pre-wrap}}
`;
const esc = v => String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
export function mountNavigator(root, pro, openURL, close, upgrade) {
  let data={}, page=-1, mode='Clinical note', drafts={}, focus=-1;
  const field=(k,options)=>'<label>'+esc(k)+(options?'<select data-key="'+k+'"><option value="">Choose…</option>'+options.map(o=>'<option '+(data[k]===o?'selected':'')+'>'+esc(o)+'</option>').join('')+'</select>':'<textarea autocomplete="off" data-key="'+k+'">'+esc(data[k])+'</textarea>')+'</label>';
  const checks=items=>items.map(k=>'<label class="check"><input type="checkbox" data-key="'+k+'" '+(data[k]?'checked':'')+'>'+k+'</label>').join('');
  const btn=(label,id,cls='')=>'<button class="'+cls+'" data-action="'+id+'">'+label+'</button>';
  const ref=i=>btn(links[i]+' ↗','ref'+i,'ref');
  const list=(items,opts)=>items.map(k=>field(k,opts)).join('');
  const risk=()=>[5,6,7].some(i=>data[symptoms[i]]==='Active')?'<p class="urgent">Active emergency flagged. Seek immediate clinical help and follow the local emergency protocol and agreed escalation plan. Do not delay for this form.</p>':'';
  function warning(){
    const impression=data['Clinical impression'];
    if(data['Change since review']==='Death reported')return 'Death reported. Follow local verification policy. Do not use this plan for treatment.';
    if(causes.some(k=>data[k]==='Possible contributor') || data['Change since review']==='Improving' || impression==='Improving' || data['Reversible factors']==='Possible') return 'Reassess the diagnosis and appropriate active treatment with the senior team. Revisit whether this plan is still appropriate.';
    if(causes.some(k=>!data[k]||data[k]==='Uncertain') || !impression || impression==='Uncertain' || data['Reversible factors']!=='None apparent') return 'Assessment incomplete or uncertain. Seek senior or specialist review. Do not assume the person is dying.';
    return 'Review for improvement or deterioration at least every 24 hours and sooner if needed. No treatment changes are automatic.';
  }
  function generate(){
    if(mode==='Family leaflet')return 'Information for families and those close to the person\n\nAsk the team what has changed and what remains uncertain. Sleep, appetite and breathing can change. Please tell staff if you notice discomfort or distress. Ask how you can help with comfort and mouth care, and share any important personal or spiritual wishes.\n\nWho to contact day or night: __________\nNext discussion: __________';
    const groups=[['Situation',['Clinical impression','Current concerns','Change since review']],['Background',['Relevant history',...features]],['Assessment',[...causes,'Reversible factors','Findings and treatment options',...goals,'Discussion and decisions',...symptoms,...symptoms.map(s=>s+' plan'), 'Medication context','Renal function','Swallow','Opioid exposure','Allergies and contraindications','Prescribing review']],['Recommendation',[...comfort,'Agreed actions','Reviewer and next review']]];
    return 'DRAFT • '+mode+' • Check before use\n'+warning()+'\n'+groups.map(([h,keys],i)=>'\n'+(mode==='SBAR'?h:['Current review','History and observed signs','Clinical findings and discussions','Individualised plan'][i])+'\n'+(keys.filter(k=>data[k]).map(k=>k+': '+(data[k]===true?'Present':data[k])).join('\n')||'[Not recorded]')).join('\n')+'\n\nUnrecorded items have not been inferred.';
  }
  function content(){
    switch(page){
      case -1:return '<div class="hero"><small>ADULTS · LAST DAYS OF LIFE</small><h2>Palliative Care Navigator</h2><p>Start with what has changed, or go straight to a symptom.</p>'+btn(Object.keys(data).length?'Continue assessment':'Start assessment',0,'primary')+'</div><div class="grid">'+btn('Review current plan',7)+btn('Emergency symptoms',3,'urgent')+btn('Anticipatory prescribing',4)+btn('Syringe driver guide','ref6')+btn('Comfort plan · Pro',5)+btn('Draft notes · Pro',6)+'</div>'+practicePanel()+'<details><summary>All seven AMT pathways</summary>'+links.map((_,i)=>ref(i)).join('')+'</details>'+btn('Clear session and start again','reset');
      case 0:return field('Current concerns')+field('Relevant history')+'<h3>Observed features</h3>'+checks(features)+field('Clinical impression',['Improving','Uncertain','Possibly entering the last days of life']);
      case 1:return list(causes,['Possible contributor','Reviewed • unlikely','Uncertain','Not applicable'])+field('Reversible factors',['Possible','Uncertain','None apparent'])+field('Findings and treatment options');
      case 2:return '<p>Record CPR decisions separately from other treatment decisions. Check local law and policy.</p><details><summary>Conversation prompts</summary>'+talk.map(t=>'<p>'+t+'</p>').join('')+'</details>'+list(goals,['Discussed','Reviewed','Pending','Not applicable'])+field('Discussion and decisions');
      case 3:return '<p class="urgent">For an emergency, call for immediate clinical help and follow local protocols now.</p><div class="grid">'+symptoms.map((s,i)=>btn(s+(data[s]?' · '+data[s]:''),'sym'+i,i===focus?'primary':'')).join('')+'</div>'+(focus<0?'': '<article id="selected"><h3>'+symptoms[focus]+'</h3><p>'+prompts[focus]+'</p>'+field(symptoms[focus],['Active','Controlled','Absent','Uncertain'])+field(symptoms[focus]+' plan')+ref([2,3,4,5,5,2,1,1,5,0,4,1][focus])+'</article>');
      case 4:return '<p>Review individual need, route, current symptoms and risks before administration. Check the local formulary and seek specialist advice where needed.</p>'+field('Medication context')+field('Renal function',['Impairment or changing function','Unknown','Reviewed • stable'])+field('Swallow',['Oral route available','Oral route unreliable','Unknown'])+field('Opioid exposure',['Naïve','Current or recent use','Unknown'])+field('Allergies and contraindications')+'<div id="med"></div>'+field('Prescribing review')+practicePanel()+ref(2);
      case 5:return list(comfort,['Reviewed','Action required','Pending','Not applicable'])+field('Agreed actions')+field('Reviewer and next review');
      case 6:return '<div class="grid">'+['Clinical note','SBAR','Family leaflet'].map(m=>btn(m,m,m===mode?'primary':'')).join('')+'</div><p>Edits are kept until assessment data changes. Check omissions before copying to an approved record.</p><textarea id="draft" aria-label="Editable draft">'+esc(drafts[mode]??generate())+'</textarea><div class="grid">'+btn('Copy draft','copy')+btn('Print / PDF','print')+'</div><p role="status"></p>';
      case 7:return '<p>Only this open session is available. Review changes at least every 24 hours or sooner if needed.</p>'+field('Change since review',['Improving','Stable','Deteriorating','Uncertain','Death reported'])+'<div id="review"></div>'+[...symptoms,...comfort].filter(s=>data[s]).map(s=>'<p>'+s+' · '+esc(data[s])+'</p>').join('')+btn('Reassess from the beginning',0,'primary');
    }
  }
  function alerts(){
    root.querySelector('#alert').innerHTML=risk()+(page>=0?'<p class="warn">'+warning()+'</p>':'');
    if(page===4)root.querySelector('#med').innerHTML=['Renal function','Swallow','Opioid exposure','Allergies and contraindications'].some(k=>!data[k]||data[k]==='Unknown')||data['Renal function']!=='Reviewed • stable'||data.Swallow!=='Oral route available'?'<p class="warn">Check missing information, renal suitability, route and opioid history with the prescriber or pharmacist before proceeding.</p>':'';
    if(page===7)root.querySelector('#review').textContent=data['Change since review']==='Death reported'?'Use the local verification of death policy. This tool cannot verify death.':'Recheck earlier findings and update the plan.';
  }
  function render(){
    root.innerHTML='<style>'+css+'</style><section><header>'+btn('AMT  /  Home',-1)+btn('Symptoms',3)+btn('Close','close')+'</header><p>Training preview · Fictional cases only. Do not use for patient care or enter personal data. Entries clear on close or reload.</p><div id="alert" aria-live="polite"></div>'+(page>=0?'<small>'+(page===7?'REVIEW':'STEP '+(page+1)+' OF 7')+'</small><h2>'+(stages[page]||'Review current plan')+'</h2><progress max="7" value="'+(page+1)+'"></progress>':'')+content()+(page>=0&&page<7?'<footer>'+btn('← Back',page-1)+btn(page===6?'Review plan':page===4&&!pro?'Review assessment': 'Next →',page===4&&!pro?7:page+1,'primary')+'</footer>'+ref(linkMap[page]):'')+btn('NICE NG31 · Recommendations ↗','nice','ref')+'</section>';
    alerts();
    root.host.scrollTop=0;root.host.parentElement.scrollTop=0;
    if(page===3&&focus>=0)root.querySelector('#selected').scrollIntoView({block:'nearest'});
  }
  root.addEventListener('input',e=>{
    const el=e.target,k=el.dataset.key;
    if(el.id==='draft')drafts[mode]=el.value;
    if(!k)return;
    data[k]=el.type==='checkbox'?el.checked:el.value;
    drafts={};
    alerts();
  });
  root.addEventListener('click',async e=>{
    const id=e.target.dataset.action;
    if(!id)return;
    if(id==='ni-source')return openURL(niGuide+'#page=4');
    if(/^ni[0-5]$/.test(id)){
      const output=e.target.nextElementSibling;
      output.textContent=output.textContent?'':workedExample(Number(id.slice(2)));
      e.target.textContent=output.textContent?'Hide calculation':'Show calculation';
      return;
    }
    if(id==='close')return close();
    if(id==='nice')return openURL('https://www.nice.org.uk/guidance/ng31/chapter/Recommendations');
    if(id.startsWith('ref'))return openURL('https://www.acutemedicaltake.org/?condition='+encodeURIComponent(links[+id.slice(3)])+'#pathways');
    if(id==='reset'){
      if(!confirm('Clear all entries and edits?'))return;
      data={};drafts={};focus=-1;mode='Clinical note';page=0;
    }else if(id.startsWith('sym'))focus=+id.slice(3);
    else if(id==='copy'){
      const area=root.querySelector('#draft'),status=root.querySelector('[role=status]');
      try{await navigator.clipboard.writeText(area.value);status.textContent='Copied';}
      catch{area.select();status.textContent='Use your device’s Copy command.';}
      return;
    }else if(id==='print'){
      const pre=document.createElement('pre');
      pre.textContent=root.querySelector('#draft').value;
      root.querySelector('section').append(pre);
      window.addEventListener('afterprint',()=>pre.remove(),{once:true});window.print();return;
    }else if(Number.isFinite(+id)){
      if(!pro&&[5,6].includes(+id))return upgrade();
      page=+id;focus=-1;
    }else mode=id;
    render();
  });
  render();
}
export function showNavigator(pro,openURL,upgrade){
  const dialog=document.createElement('dialog');
  dialog.style.cssText='padding:0;border:0;width:100%;max-width:800px;height:100dvh;max-height:100%;margin:auto;background:#f4f8fa;overflow:auto;overscroll-behavior:contain';
  document.body.append(dialog);
  dialog.onclose=()=>dialog.remove();
  const close=()=>{if(confirm('Close and clear this session?'))dialog.close();};
  dialog.oncancel=e=>{e.preventDefault();close();};
  const host=document.createElement('div');dialog.append(host);
  const printStyle=document.createElement('style');
  printStyle.textContent='@media print{body:has(dialog.amt-care) > :not(dialog.amt-care){display:none!important}dialog.amt-care[open]{position:static!important;height:auto!important;max-height:none!important;overflow:visible!important}}';
  dialog.className='amt-care';dialog.setAttribute('aria-label','Palliative Care Navigator');dialog.append(printStyle);
  mountNavigator(host.attachShadow({mode:'open'}),pro,openURL,close,()=>{if(confirm('Open AMT Pro? This clears the current session.')){dialog.close();upgrade();}});
  dialog.showModal();
}
