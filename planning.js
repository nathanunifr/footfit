'use strict';
const full=(title,legs,press,pull)=>({
  title,type:'lift',minutes:65,focus:'Force et hypertrophie',alt:'bodyFull',
  notes:'Échauffement progressif. Garde 2–3 répétitions en réserve. Superset A si les postes sont libres. Allège les jambes autour des matchs.',
  ex:[set(legs,3,'6–10',150,3),set(press,4,'8–12',120),set(pull,4,'8–12',120),
    set(legs==='rdl'?'split':'legcurl',2,'10–12',90,3),set('lateral',2,'12–15',75,2,'A'),
    set('curl',2,'10–12',75,2,'A'),set('plank',2,'30 s',60,3)]
});
Object.assign(T,{
  fullA:full('Full Body A','goblet','bench','row'),
  fullB:full('Full Body B','rdl','incline','lat'),
  clubFull:{...full('Full Body · saison','goblet','bench','row'),ex:[
    set('jump',2,'3',120,4),set('goblet',3,'6–8',150,3),set('bench',3,'6–8',150,2),
    set('row',3,'8–10',120,2),set('rdl',2,'8',120,3),set('pallof',2,'10 / côté',60,3)]},
  legsB:{...T.lower,title:'Lower B',ex:[set('rdl',4,'8',150),set('split',3,'8 / côté',120),
    set('legcurl',3,'10–12',90),set('legext',2,'12',90),set('calf',3,'15'),set('plank',3,'30 s')]},
  bodyFull:{type:'lift',title:'Full Body · sans matériel',minutes:35,notes:'Garde deux répétitions en réserve.',
    ex:[set('bodysquat',3,'15'),set('pushup',3,'8–15'),set('prone',3,'12'),set('bridge',3,'12'),set('sideplank',2,'25 s / côté')]},
  reminder:{...T.upperLight,title:'Rappel facultatif · bras, épaules et gainage',
    ex:[set('lateral',2,'15',75,3),set('curl',2,'12',75,3,'A'),set('triceps',2,'12',75,3,'A'),set('deadbug',2,'8 / côté',60,3)]}
});
const routines=[
  ['Hors saison · Push / Pull / Legs / Upper',{0:'push',1:'pull',3:'lower',5:'upper'}],
  ['Hors saison · Upper / Lower A et B',{0:'upperClub',1:'lower',3:'upper',4:'legsB'}],
  ['Saison · football mardi, jeudi et samedi à conserver',{0:'clubFull',2:'upperClub',4:'reminder'}],
  ['Deux Full Body',{0:'fullA',3:'fullB'}],
  ['Trois Full Body',{0:'fullA',2:'fullB',4:'fullA'}],
  ['Deux séances sans matériel',{0:'bodyFull',3:'bodyFull'}]
];
let editingModel=null;
const allModels=()=>({...T,...state.templates});
const modelItems=key=>state.models[key]??T[key]?.ex??[];
const untouched=e=>e.status==='planned'&&!e.started&&!e.note&&!e.polar&&!Object.keys(e.logs||{}).length;
const monday=d=>plus(d,-weekday(d));
function trainV2(data){
  if(data.version!==undefined&&data.version!==2)throw Error('Version Train incompatible');
  return {templates:{},models:{},details:{},exercises:{},...data,version:2};
}
function persist(next,message){
  try{writeState(next)}catch(err){alert(err.message);return false}
  state=next;
  loadExercises(state);
  notify(message);
  return true;
}
const control=(action,label,key='')=>`<button type="button" data-plan="${action}" data-key="${esc(key)}">${label}</button>`;
function orderTools(id){
  return control('up','↑',id)+control('down','↓',id);
}
function modelsPage(){
  const model=state.templates[editingModel];
  if(model)return `<h1>${esc(model.title)}</h1>
    <div class="row">${control('back','‹ Mes modèles')}${control('schedule','Programmer',editingModel)}</div>
    <form class="card stack" id="modelForm"><label>Nom<input name="title" value="${esc(model.title)}" required pattern=".*\\S.*"></label>
    <label>Durée (min)<input name="minutes" type="number" min="1" required value="${model.minutes}"></label>
    <button>Enregistrer le nom et la durée</button></form>
    <button class="primary" data-editor="add">+ Ajouter un exercice</button>
    ${modelItems(editingModel).map((x,i)=>`<div class="card"><h3>${i+1}. ${esc(EX[x.id].name)}</h3>
      <p>${x.sets} × ${esc(x.reps)} · ${x.rest} s · RIR ${x.rir} ${esc(x.group)} ${x.drop?'· dégressif':''}</p>
      <div class="row">${orderTools(x.id)}<button data-editor="edit" data-id="${x.id}">Modifier</button>
      <button data-editor="replace" data-id="${x.id}">Remplacer</button><button data-editor="remove" data-id="${x.id}">Retirer</button></div></div>`).join('')}`;
  return `<h1>Mes modèles</h1>${control('new','+ Créer un modèle')}
    <p>Duplique un modèle proposé pour le personnaliser. Les séances déjà programmées gardent leur contenu.</p>
    ${Object.entries({...state.templates,...T}).map(([key,t])=>`<details class="card"><summary>${esc(t.title)} · ${t.minutes} min ${t.archived?'(archivé)':''}</summary>
      <p>${esc(t.notes)}</p>${modelItems(key).map(x=>`<p>${esc(EX[x.id].name)} · ${x.sets} × ${esc(x.reps)}</p>`).join('')}
      <div class="row">${t.archived?'':control('schedule','Programmer',key)}${control('clone','Dupliquer',key)}
      ${state.templates[key]?control('edit','Modifier',key)+control('archive',t.archived?'Réactiver':'Archiver',key):''}</div></details>`).join('')}`;
}
function addModel(source,items){
  const title=prompt('Nom du modèle',source?source.title+' (copie)':'')?.trim();
  if(!title)return;
  const key='model_'+crypto.randomUUID(),next=structuredClone(state);
  next.templates[key]={title,type:source?.type||'lift',minutes:source?.minutes||60,archived:false};
  next.models[key]=structuredClone(items);
  editingModel=key;page='models';
  persist(next,'Modèle créé');
}
function planner(){
  return `<details class="card"><summary>Copier une semaine ou planifier une période</summary>
  <form id="weekForm" class="stack"><label>Semaine à copier<input type="date" name="from" value="${selected}" required></label>
  <label>Semaine de destination<input type="date" name="to" min="${today()}" required></label><button>Copier sans les performances</button></form>
  <hr class="sep"><form id="routineForm" class="stack">
  <label>Organisation<select name="routine">${routines.map(([name],i)=>`<option value="${i}">${name}</option>`).join('')}</select></label>
  <p>Repère hors saison · 8 à 12 séries directes par semaine pour les groupes prioritaires. Réduis selon ta récupération. Préserve 48 h entre jambes lourdes et match. Le rappel du vendredi reste facultatif.</p>
  <label>Du<input type="date" min="${plus(today(),1)}" name="from" required></label>
  <label>Au<input type="date" name="to" required></label>
  <label><span><input type="checkbox" name="replace"> Remplacer la musculation non commencée de cette période</span></label>
  <button>Prévisualiser</button></form><div id="preview"></div></details>`;
}
function scheduled(key,date,source){
  const e={id:crypto.randomUUID(),key,date,originalDate:date,status:'planned',optional:true,custom:true,logs:{}};
  if(source){
    e.optional=source.optional;
    if(source.title)e.title=source.title;
    if(source.activity)e.activity=source.activity;
    if(source.scale)e.scale=source.scale;
  }
  if(source?plan(source):state.models[key])e.plans={[key]:structuredClone(source?plan(source):modelItems(key))};
  if(state.templates[key])e.title??=state.templates[key].title;
  return e;
}
function addDates(next,items){
  const added=[];
  for(const item of items){
    if(next.events.some(e=>e.date===item.date&&modelKey(e)===item.key&&e.status!=='excused'&&
      (item.key!=='custom'||item.title===e.title)))continue;
    next.events.push(item);
    added.push(item);
  }
  return added;
}
function scheduleForm(d){
  const next=structuredClone(state),items=[];
  if(d.until&&(!validDate(d.until)||d.until<d.date)||!validDate(d.date))return alert('Vérifie la date de fin.');
  let recurring;
  if(d.key==='custom'&&d.until){
    recurring='model_'+crypto.randomUUID();
    next.templates[recurring]={title:d.title.trim()||typeNames[d.activity],type:d.activity,minutes:60,archived:false};
    next.models[recurring]=[];
  }
  for(let day=d.date;day<=(d.until||d.date);day=plus(day,7)){
    const e=scheduled(d.key,day);
    if(d.title.trim())e.title=d.title.trim();
    if(d.key==='custom')e.activity=d.activity;
    if(recurring){e.key=recurring;e.plans={[recurring]:[]}}
    e.optional=!d.mandatory;
    items.push(e);
    if(!d.until||day===d.until||plus(day,7)<=day)break;
  }
  const added=addDates(next,items);
  if(!added.length)return alert('Séance déjà prévue.');
  activeId=added[0].id;selected=added[0].date;month=selected.slice(0,7);page='session';
  persist(next,added.length+' séance(s) ajoutée(s)');
}
function preview(d){
  if(!validDate(d.to)||!validDate(d.from)||d.to<d.from||d.from<=today())return alert('Vérifie la période.');
  const original=state,next=structuredClone(state),items=[],removed=[];
  if(d.replace)next.events=next.events.filter(e=>{
    if(e.date>=d.from&&e.date<=d.to&&kind(e)==='lift'&&untouched(e)&&!e.scenario&&!state.profile.blocks.some(b=>b.kind==='off'&&e.date>=b.start&&e.date<=b.end)){removed.push(e);return false}
    return true;
  });
  for(let day=d.from;day<=d.to;day=plus(day,1)){
    const key=routines[d.routine][1][weekday(day)];
    if(key&&!state.profile.blocks.some(b=>b.kind==='off'&&day>=b.start&&day<=b.end))items.push(scheduled(key,day));
    if(day===d.to)break;
  }
  const added=addDates(next,items);
  const lines=list=>list.map(e=>`<p>${esc(e.date)} · ${esc(title(e))}${next.events.some(z=>z!==e&&z.date===e.date&&kind(z)!=='mobility')?' · autre activité prévue':''}</p>`).join('');
  $('#preview').innerHTML=`<h3>Retraits · ${removed.length}</h3>${lines(removed)}<h3>Ajouts · ${added.length}</h3>${lines(added)}<button class="primary">Appliquer cette sélection</button>`;
  $('#preview button').onclick=()=>{
    if(original!==state)return alert('Actualise la prévisualisation.');
    if(confirm('Confirmer '+removed.length+' retrait(s) et '+added.length+' ajout(s) ?'))persist(next,'Planning enregistré');
  };
}
document.addEventListener('submit',e=>{
  const f=e.target;
  if(!['modelForm','weekForm','routineForm'].includes(f.id))return;
  e.preventDefault();
  const d=Object.fromEntries(new FormData(f)),next=structuredClone(state);
  if(f.id==='modelForm'){
    Object.assign(next.templates[editingModel],{title:d.title.trim(),minutes:+d.minutes});
    persist(next,'Modèle enregistré');
  }else if(f.id==='weekForm'){
    const items=evs().filter(e=>monday(e.date)===monday(d.from)&&!['excused','missed'].includes(e.status))
      .map(e=>scheduled(modelKey(e),plus(monday(d.to),weekday(e.date)),e)).filter(e=>e.date>=today());
    persist(next,addDates(next,items).length+' séance(s) copiée(s)');
  }else preview(d);
});
document.addEventListener('input',e=>{if(e.target.closest('#routineForm'))$('#preview').replaceChildren()});
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-plan]');
  if(!b)return;
  const {plan:action,key}=b.dataset, next=structuredClone(state),current=getEvent();
  if(action==='start'){
    next.events.find(x=>x.id===activeId).started=true;
    persist(next,'Séance commencée');
  }
  if(action==='new')addModel(null,[]);
  if(action==='clone')addModel(allModels()[key],modelItems(key));
  if(action==='from')addModel({...template(current),title:title(current)},(plan(current)||[]).map(x=>({...x,sets:actualSets(current,x),fixed:true})));
  if(action==='back'||action==='edit'){editingModel=key;render();window.scrollTo(0,0)}
  if(action==='archive'){next.templates[key].archived=!next.templates[key].archived;persist(next,'Modèle mis à jour')}
  if(action==='schedule'){page='calendar';render();addDialog(selected);$('#addForm [name=key]').value=key}
  if(action==='duplicate'){
    const day=$('#duplicateDate').value;
    if(!validDate(day)||day<today())return alert('Choisis une date à venir.');
    const items=addDates(next,[scheduled(modelKey(current),day,current)]);
    persist(next,items.length?'Séance copiée':'Séance déjà prévue');
  }
  if(action==='up'||action==='down'){
    const model=page==='models',ev=next.events.find(x=>x.id===activeId);
    const list=[...(model?modelItems(editingModel):plan(ev))],i=list.findIndex(x=>x.id===key),j=i+(action==='up'?-1:1);
    if(!list[j])return;
    [list[i],list[j]]=[list[j],list[i]];
    if(model)next.models[editingModel]=list;
    else ev.plans={...ev.plans,[modelKey(ev)]:list};
    persist(next,'Ordre enregistré');
    document.querySelector('[data-plan="up"][data-key="'+key+'"]')?.scrollIntoView({block:'center'});
  }
});
