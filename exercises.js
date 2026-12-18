'use strict';
const originalExercises = {...EX};
const modelKey = e => e.altKey || e.key;
const plan = e => e.plans?.[modelKey(e)] ?? T[modelKey(e)]?.ex;
function loadExercises(data){
  for(const id of Object.keys(EX)) delete EX[id];
  Object.assign(EX,originalExercises,data.exercises);
}
function validExercises(data){
  const exercises=data.exercises ?? {}, known=id=>text(id)&&(has(originalExercises,id)||has(exercises,id));
  const validItem=x=>record(x)&&known(x.id)&&Number.isInteger(x.sets)&&x.sets>0&&x.sets<=100&&
    text(x.reps)&&Number.isFinite(x.rest)&&x.rest>=0&&Number.isFinite(x.rir)&&
    text(x.group)&&typeof x.drop==='boolean'&&optional(x.load,text)&&optional(x.fixed,v=>typeof v==='boolean');
  const plans=obj=>record(obj)&&Object.entries(obj).every(([key,list])=>
    (has(T,key)||has(data.templates||{},key)||key==="custom")&&Array.isArray(list)&&list.every(validItem)&&new Set(list.map(x=>x.id)).size===list.length);
  return record(exercises)&&Object.entries(exercises).every(([id,x])=>
    /^user_[a-f0-9-]+$/.test(id)&&record(x)&&id===x.id&&!has(x,'poses')&&!has(x,'primary')&&['kg','sec','PDC','reps'].includes(x.unit)&&
    ['name','muscle','secondary','equipment','cue','warning'].every(k=>text(x[k])))&&
    optional(data.details,d=>record(d)&&Object.entries(d).every(([id,v])=>known(id)&&record(v)&&
      text(v.comment)&&Array.isArray(v.photos)&&v.photos.every(mediaId)&&
      optional(v.captions,c=>Array.isArray(c)&&c.every(text)&&c.length===v.photos.length)&&
      optional(v.star,x=>typeof x==='boolean')&&
      optional(v.defaults,x=>validItem(x)&&x.id===id)))&&
    optional(data.models,plans)&&Array.isArray(data.events)&&data.events.every(e=>record(e)&&
      optional(e.plans,plans)&&optional(e.started,b=>typeof b==='boolean')&&Object.keys(e.logs||{}).every(known));
}
function changeList(list,oldId,item){
  if(item && item.id!==oldId && list.some(x=>x.id===item.id))return list.filter(x=>x.id!==oldId);
  if(!oldId)return [...list,item];
  return list.flatMap(x=>x.id!==oldId?[x]:item?[item]:[]);
}
function applyExercise(next,current,oldId,item,scope){
  const key=modelKey(current);
  function update(e){
    e.plans={...e.plans,[key]:changeList(plan(e)||[],oldId,item)};
  }
  update(current);
  if(current.date<=today())current.started=true;
  if(scope===1)return 0;
  if(key==='custom'){
    const id='model_'+crypto.randomUUID();
    next.templates[id]={title:title(current),type:kind(current),minutes:60,archived:false};
    next.models[id]=structuredClone(current.plans.custom);
    current.plans[id]=current.plans.custom;
    delete current.plans.custom;
    current.key=id;
    return 0;
  }
  next.models??={};
  next.models[key]=changeList(next.models[key]??T[key]?.ex??[],oldId,item);
  let count=0;
  if(scope===3)for(const e of next.events){
    if(e===current||modelKey(e)!==key||e.date<=current.date||e.date<today()||
       !untouched(e))continue;
    update(e);
    count++;
  }
  return count;
}
function detailsView(id){
  const d=state.details?.[id];
  return (EX[id].secondary?'<p>Secondaires · '+esc(EX[id].secondary)+'</p>':'')+
    (d?.comment?'<p class="personal">'+esc(d.comment)+'</p>':'')+
    (d?.photos||[]).map((p,i)=>thumbnail(p)+(d.captions?.[i]?'<p>'+esc(d.captions[i])+'</p>':'')).join('');
}
function exerciseDialog(action,oldId){
  const pending=[];
  const dialog=document.createElement('dialog'), model=page==='models', event=model?{key:editingModel,plans:state.models}:getEvent(), libraryOnly=page==='library'||action==='details';
  dialog.className='exerciseEditor';
  document.body.append(dialog);
  dialog.onclose=()=>{
    const keep=new Set(mediaRefs(state));
    removePhotos(pending.filter(id=>!keep.has(id)));
    dialog.remove();
  };
  function show(content){
    dialog.innerHTML='<button class="dismiss">Annuler</button>'+content+'<p role="alert"></p>';
    dialog.querySelector('.dismiss').onclick=()=>dialog.close();
    dialog.scrollTop=0;
  }
  function choose(){
    const used=new Set((plan(event)||[]).map(x=>x.id));
    show(`<h2>${oldId?'Remplacer '+esc(EX[oldId].name):'Ajouter un exercice'}</h2>
      <button class="primary">+ Créer un exercice</button>
      <label>Bibliothèque<input type="search" placeholder="Nom, muscle ou matériel"></label>
      <div class="stack"></div>`);
    dialog.querySelector('.primary').onclick=()=>edit();
    const search=dialog.querySelector('input'), list=dialog.querySelector('.stack');
    (search.oninput=()=>{
      list.replaceChildren();
      for(const x of Object.values(EX)){
        if(x.archived||used.has(x.id)||![x.name,x.muscle,x.secondary,x.equipment].join(' ').toLowerCase().includes(search.value.toLowerCase()))continue;
        const b=document.createElement('button');
        b.textContent=x.name+' · '+x.muscle;
        b.onclick=()=>edit(x.id);
        list.append(b);
      }
    })();
  }
  function edit(id){
    const create=!id,custom=create||page==='library'&&!!state.exercises[id];
    if(create)id='user_'+crypto.randomUUID();
    const x=EX[id]||{}, d=state.details?.[id]||{}, photos=d.photos||[];
    const base=action==='edit'?plan(event).find(z=>z.id===id):d.defaults||Object.values(T).flatMap(t=>t.ex||[]).find(z=>z.id===id)||set(id,3,'8–12');
    const field=(key,label,value='',attrs='')=>`<label>${label}<input name="${key}" value="${esc(value)}" ${attrs}></label>`;
    show(`<h2>${esc(x.name||'Nouvel exercice')}</h2><form class="stack">
      ${custom?field('name','Nom',x.name,'required pattern=".*\\S.*"')+
        '<label>Groupe principal<select name="muscle" required><option value="">Choisir…</option>'+groups.map(g=>'<option '+(g===x.muscle?'selected':'')+'>'+g+'</option>').join('')+'</select></label>'+
        '<details><summary>Muscles secondaires</summary>'+groups.map(g=>'<label><span><input type="checkbox" name="secondary" value="'+g+'" '+(x.secondary?.includes(g)?'checked':'')+'> '+g+'</span></label>').join('')+'</details>'+
        field('equipment','Matériel',x.equipment,'list="gear"')+'<datalist id="gear">'+equipment.map(g=>'<option>'+g+'</option>').join('')+'</datalist>'+
        '<label>Consignes<textarea name="cue">'+esc(x.cue)+'</textarea></label>'+field('warning','Erreurs à éviter',x.warning)+
        '<label>Suivi<select name="unit" '+(!create?'disabled':'')+'>'+Object.entries(units).map(([label,u])=>'<option value="'+u+'" '+(x.unit===u?'selected':'')+'>'+label+'</option>').join('')+'</select></label>':''}
      <label>Commentaire permanent<textarea name="comment">${esc(d.comment)}</textarea></label>
      ${photos.map((p,i)=>`<label>${thumbnail(p)}<input name="caption${i}" placeholder="Légende" value="${esc(d.captions?.[i])}"><span><input type="checkbox" name="remove${i}"> Retirer cette photo</span></label>`).join('')}
      <label>Ajouter des photos<input type="file" accept="image/*" multiple></label><label>Prendre une photo<input type="file" accept="image/*" capture="environment"></label>
      ${libraryOnly&&!custom?'':`<h3>Objectifs de séance</h3><div class="grid">
        ${field('sets','Séries',action==='edit'?actualSets(event,base):base.sets,'required type="number" min="1" max="100"')}
        ${field('reps','Répétitions ou durée (s)',base.reps,'required')}
        ${field('load','Charge cible',base.load)}
        ${field('rir','RIR',base.rir,'required type="number" min="0" max="10" step="0.5"')}
        ${field('rest','Repos (s)',base.rest,'required type="number" min="0"')}
        ${field('group','Superset · même code pour le groupe',base.group)}</div>
        <label><span><input name="drop" type="checkbox" ${base.drop?'checked':''}> Séries dégressives</span></label>`}
      <button class="primary">${libraryOnly?'Enregistrer':'Continuer'}</button></form>`);
    const form=dialog.querySelector('form');
    form.onsubmit=async ev=>{
      ev.preventDefault();
      const values=Object.fromEntries(new FormData(form)), submit=form.querySelector('button');
      submit.disabled=true;
      try{
        const images=photos.filter((_,i)=>!values['remove'+i]);
        const captions=photos.flatMap((_,i)=>values['remove'+i]?[]:[values['caption'+i]]);
        for(const input of form.querySelectorAll('[type=file]'))for(const file of input.files){
          const key=await saveImage(file);
          if(!dialog.open){removePhotos([key]);return}
          pending.push(key);
          images.push(key);
          captions.push('');
        }
        if(!dialog.open)return;
        const next=structuredClone(state);
        if(custom){
          next.exercises??={};
          const {name,muscle,equipment,cue,warning}=values;
          const unit=x.unit||values.unit,secondary=new FormData(form).getAll('secondary').filter(g=>g!==muscle).join(', ');
          next.exercises[id]={...x,id,name:name.trim(),muscle:muscle.trim(),secondary,equipment,cue,warning,unit};
        }
        next.details??={};
        const detail=next.details[id]={...d,comment:values.comment,photos:images,captions};
        if(libraryOnly&&!custom)return commit(next);
        const item={...set(id,+values.sets,values.reps,+values.rest,+values.rir,values.group,!!values.drop),load:values.load,fixed:true};
        if(custom)detail.defaults=item;
        if(libraryOnly)return commit(next);
        if(item.group&&(plan(event)||[]).filter(z=>z.id!==oldId&&z.group===item.group).length>=3)throw Error('Trois exercices maximum par superset.');
        scope(next,item);
      }catch(err){dialog.querySelector('[role=alert]').textContent=err.message}
      finally{submit.disabled=false}
    };
  }
  function scope(next,item){
    if(model){
      next.models[editingModel]=changeList(modelItems(editingModel),oldId,item);
      return commit(next);
    }
    const name=item?next.exercises?.[item.id]?.name||EX[item.id].name:EX[oldId].name;
    show(`<h2>${esc(name)}</h2><p>${item?'Appliquer les modifications':'Retirer cet exercice'} ? Les séries déjà saisies restent dans la séance. Photos et commentaires permanents sont partagés.</p>
      <div class="stack"><button>1 · Cette séance uniquement</button>
      ${has(allModels(),modelKey(event))?`<button>2 · Cette séance et son modèle</button>
      <button>3 · Cette séance, son modèle et toutes ses futures séances non commencées</button>`:'<p>Cette activité libre est indépendante. Les choix 2 et 3 créent un modèle sans rattacher les autres activités libres.</p><button>2 · Cette séance et un nouveau modèle</button><button>3 · Cette séance, son nouveau modèle et ses futures séances associées</button>'}</div>`);
    dialog.querySelectorAll('.stack button').forEach((b,i)=>b.onclick=()=>{
      const draft=structuredClone(next);
      const count=applyExercise(draft,draft.events.find(e=>e.id===event.id),oldId,item,i+1);
      commit(draft,item?.id,i===2?'Planning mis à jour · '+count+' séance(s) future(s)':'Séance mise à jour');
    });
  }
  function commit(next,id,message){
    try{writeState(next)}catch(err){dialog.querySelector('[role=alert]').textContent=err.message;return}
    state=next;
    loadExercises(state);
    dialog.close();
    notify(message||'Fiche enregistrée');
    if(id)document.querySelector('[data-log="'+id+'"]')?.closest('.card').scrollIntoView();
  }
  if(action==='remove')scope(structuredClone(state));
  else if(libraryOnly||action==='edit'||action==='details')edit(oldId);
  else choose();
  dialog.showModal();
}
document.addEventListener('click',ev=>{
  const b=ev.target.closest('[data-editor]');
  if(b)exerciseDialog(b.dataset.editor,b.dataset.id);
});

const groups=['Pectoraux','Dos','Épaules','Biceps','Triceps','Avant-bras','Quadriceps','Ischio-jambiers','Fessiers','Mollets','Adducteurs','Abdominaux et gainage','Explosivité','Prévention des blessures','Mobilité et étirements'];
const equipment=['FINNLO Bio Force Extreme','Poulie haute','Poulie basse','Corde triceps','Triangle de tirage','Poignées','Haltères réglables','Barre','Banc inclinable','Pupitre à biceps','Leg curl','Leg extension','Poids du corps'];
for(const [id,name,gear,index,cue,warning] of [
  ['legcurl','Leg curl au banc','Accessoire leg curl',7,'Aligne le genou sur l’axe. Fléchis puis freine le retour.','Utilise uniquement le montage prévu par le fabricant. Ne cambre pas.'],
  ['preacher','Curl au pupitre','Pupitre à biceps et haltère',3,'Pose le bras sur le support. Fléchis le coude puis descends lentement.','Évite de verrouiller brutalement le coude.'],
  ['wrist','Flexion des poignets','Haltères réglables et banc',5,'Avant-bras posés, paumes vers le haut, fléchis les poignets à charge légère.','Ne décolle pas les avant-bras.'],
  ['rope','Extension à la corde','FINNLO · poulie haute et corde triceps',4,'Coudes près du buste, tends les bras puis contrôle le retour.','Évite de balancer le tronc.'],
  ['triangle','Tirage prise serrée','FINNLO · poulie basse et triangle de tirage',1,'Assis en appui stable, tire vers le nombril, épaules basses.','Évite les à-coups et vérifie la fixation.'],
  ['cableRaise','Élévation latérale unilatérale','FINNLO · poulie basse et poignées',2,'Monte le bras légèrement en avant jusqu’à hauteur confortable.','Ne hausse pas les épaules.'],
  ['barCurl','Curl debout','Barre de musculation',3,'Paumes vers le haut, fléchis les coudes sans avancer les épaules.','Évite l’élan et la cambrure.']
])exercise(id,name,gear,groups[index],cue,warning);
const primaryGroups=['bench incline fly pushup','lat row dbrow prone triangle','shoulder lateral facepull cableRaise',
  'curl hammer cablecurl preacher barCurl','triceps closepush rope','wrist','goblet split legext bodylunge bodysquat',
  'rdl slider legcurl','bridge','calf soleus','copenhagen','plank sideplank deadbug pallof','jump pogo','balance',
  'ankle hipflex hamstretch cheststretch calfstretch adductor'];
const secondaryGroups={bench:[4,2],incline:[4,2],pushup:[4,2],closepush:[0],shoulder:[4],lat:[3],row:[3,2],dbrow:[3],triangle:[3],hammer:[5],facepull:[1],goblet:[8],split:[8],rdl:[8],bridge:[7],bodylunge:[8],bodysquat:[8],pogo:[9],copenhagen:[13],slider:[13],soleus:[13],pallof:[13]};
for(const x of Object.values(EX)){
  x.primary=groups[primaryGroups.findIndex(ids=>ids.split(' ').includes(x.id))]||x.muscle;
  x.secondary=(secondaryGroups[x.id]||[]).map(i=>groups[i]).join(', ');
}
Object.assign(originalExercises,EX);
function categories(x){
  return [x.primary||x.muscle,...groups.filter(g=>g!==(x.primary||x.muscle)&&x.secondary?.toLowerCase().split(', ').includes(g.toLowerCase()))];
}
const filters={group:'',gear:'',unit:'',mode:''};
function catalog(){
  const select=(id,label,values)=>`<select aria-label="${label}" data-filter="${id}"><option value="">${label}</option>${values.map(v=>`<option ${filters[id]===v?'selected':''}>${esc(v)}</option>`).join('')}</select>`;
  return `<h1>Exercices</h1><button class="primary" data-editor="create">+ Créer un exercice</button>
    <div class="card stack"><input id="libSearch" type="search" value="${esc(libFilter)}" placeholder="Nom, muscle, matériel…">
    <div class="grid">${select('group','Groupe musculaire',groups)}${select('gear','Matériel',[...new Set(Object.values(EX).map(x=>x.equipment).filter(Boolean))].sort())}
    ${select('unit','Type de mesure',Object.keys(units))}${select('mode','Tous les exercices',['Favoris','Récents','Personnels','Archivés'])}</div></div>
    <div id="libResults">${results()}</div>`;
}
const units={'Charge':'kg','Poids du corps':'PDC','Durée':'sec','Répétitions':'reps'};
function results(){
  const recent=new Set(state.events.filter(e=>e.date>=plus(today(),-30)&&e.date<=today()).flatMap(e=>Object.keys(e.logs||{}).filter(id=>e.logs[id].some(r=>r.checked))));
  const ids=Object.keys(EX).filter(id=>{
    const x=EX[id],mode=filters.mode;
    return !!x.archived===(mode==='Archivés')&&(!filters.group||categories(x).includes(filters.group))&&
      (!filters.gear||x.equipment===filters.gear)&&(!filters.unit||x.unit===units[filters.unit])&&
      (mode!=='Favoris'||state.details[id]?.star)&&(mode!=='Récents'||recent.has(id))&&
      (mode!=='Personnels'||state.exercises[id])&&[x.name,x.muscle,x.secondary,x.equipment].join(' ').toLowerCase().includes(libFilter.toLowerCase());
  });
  return [...new Set([...groups,...ids.map(id=>EX[id].primary||EX[id].muscle)])].map(g=>{
    const list=ids.filter(id=>(EX[id].primary||EX[id].muscle)===g);
    return list.length?'<h2>'+esc(g)+'</h2>'+libCards(list):'';
  }).join('')||'<p>Aucun résultat.</p>';
}
document.addEventListener('change',e=>{
  const f=e.target.dataset.filter;
  if(f){filters[f]=e.target.value;$('#libResults').innerHTML=results()}
});
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-exercise]');
  if(!b)return;
  const {exercise:action,id}=b.dataset;
  if(action==='history'){
    progressEx=id;page='progress';render();$('#progressEx').scrollIntoView({block:'center'});return;
  }
  const next=structuredClone(state);
  if(action==='archive')next.exercises[id].archived=!next.exercises[id].archived;
  if(action==='star'){
    const d=next.details[id]??={comment:'',photos:[]};
    d.star=!d.star;
  }
  persist(next,'Bibliothèque mise à jour');
});
let volumeWeek;
function weeklyVolume(){
  const week=monday(volumeWeek||today());
  const rows=groups.map(()=>({direct:0,secondary:0,sessions:new Set(),remaining:0,past:0,older:0}));
  for(const e of evs()){
    const when=monday(e.date);
    if(![week,plus(week,-7),plus(week,-14)].includes(when))continue;
    for(const [id,logs] of Object.entries(e.logs||{})){
      const n=logs.filter(r=>r.checked&&!r.warm).length;
      if(!n)continue;
      categories(EX[id]).forEach((g,i)=>{
        const row=rows[groups.indexOf(g)];
        if(!row)return;
        if(when===week){row[i?'secondary':'direct']+=n;row.sessions.add(e.id)}
        else if(!i)row[when===plus(week,-7)?'past':'older']+=n;
      });
    }
    if(when===week&&e.status==='planned'&&e.date>=today())for(const x of plan(e)||[]){
      const row=rows[groups.indexOf(categories(EX[x.id])[0])];
      if(row)row.remaining+=Math.max(0,actualSets(e,x)-(e.logs?.[x.id]||[]).filter(r=>r.checked&&!r.warm&&!r.drop).length);
    }
  }
  return `<div class="card"><h2>Volume hebdomadaire</h2><label>Semaine du lundi<input type="date" id="volumeDate" value="${week}"></label>
  <p>Travail validé, hors échauffement. S−1 et S−2 comparent les séries directes. Le reste correspond aux séries directes prévues.</p>
  <div class="tablewrap"><table><thead><tr><th>Groupe</th><th>Directes</th><th>Secondaires</th><th>Séances</th><th>Reste</th><th>S−1</th><th>S−2</th></tr></thead><tbody>
  ${rows.map((r,i)=>`<tr><td>${groups[i]}</td><td>${r.direct}</td><td>${r.secondary}</td><td>${r.sessions.size}</td><td>${r.remaining}</td><td>${r.past}</td><td>${r.older}</td></tr>`).join('')}</tbody></table></div></div>`;
}
