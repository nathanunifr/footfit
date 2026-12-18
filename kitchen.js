'use strict';
const aisles=['Autres','Fruits et légumes','Viande et poisson','Féculents','Produits laitiers','Boissons','Épicerie','Surgelés'];
const meals=['Petit-déjeuner','Repas','Collation','Shaker','Autre'];
const nutrients={kcal:'kcal',protein:'g protéines',carbs:'g glucides',fat:'g lipides'};
const fields={prep:'Préparation (min)',cook:'Cuisson (min)',...nutrients};
let groceryQuery='',personalQuery='',onlyStars=false;
const options=(list,current)=>list.map(n=>`<option ${n===current?'selected':''}>${n}</option>`).join('');
const uid=()=>crypto.randomUUID();
function validKitchen(data){
  const validId=x=>typeof x==='string'&&/^[a-f0-9-]{36}$/.test(x);
  const validList=(list,check)=>Array.isArray(list)&&list.every(x=>x&&validId(x.id)&&check(x))&&new Set(list.map(x=>x.id)).size===list.length;
  const number=v=>typeof v==='string'&&(v===''||Number.isFinite(+v)&&+v>=0);
  const product=p=>p&&typeof p.name==='string'&&p.name.trim()&&number(p.qty)&&typeof p.unit==='string';
  return (data.version===undefined||data.version===2)&&
    validList(data.version?data.shopping:data.shopping??[],x=>product(x)&&aisles.includes(x.aisle)&&typeof x.bought==='boolean')&&
    validList(data.version?data.personal:data.personal??[],r=>typeof r.name==='string'&&r.name.trim()&&meals.includes(r.category)&&
      typeof r.star==='boolean'&&Number.isFinite(r.portions)&&r.portions>0&&Array.isArray(r.ingredients)&&r.ingredients.every(product)&&
      (!r.photo||mediaId(r.photo))&&Object.keys(fields).every(k=>number(r[k]))&&['notes','method'].every(k=>typeof r[k]==='string'));
}
function kitchenSave(change){
  const next=structuredClone(settings);
  change(next);
  try{writeSettings(next)}catch{alert('Stockage insuffisant. Modifications non enregistrées.');return false}
  settings=next;
  render();
  return true;
}
function ingredient(x={},transfer=false){
  return `<div class="ingredient">
    <input aria-label="Produit" name="name" placeholder="Produit" value="${esc(x.name)}" required pattern=".*\\S.*">
    <input aria-label="Quantité" type="number" min="0" step="any" name="qty" placeholder="Qté" value="${esc(x.qty)}">
    <input aria-label="Unité" name="unit" placeholder="Unité" value="${esc(x.unit)}">
    ${transfer?'<input type="checkbox" aria-label="Inclure" checked>':'<button type="button" aria-label="Retirer" data-k="minus">×</button>'}</div>`;
}
function products(form,transfer){
  return [...form.querySelectorAll('.ingredient')].filter(row=>!transfer||row.querySelector('[type=checkbox]').checked)
    .map(row=>Object.fromEntries([...row.querySelectorAll('[name]')].map(x=>[x.name,x.value.trim()])));
}
function productForm(p={}){
  return `<form id="productForm" class="card" data-id="${p.id||''}">
    ${ingredient(p).replace(/<button.*?<\/button>/,'')}
    <div class="row"><select style="flex:1" name="aisle" aria-label="Rayon">${options(aisles,p.aisle)}</select>
    <button class="primary">${p.id?'Enregistrer':'+ Ajouter'}</button></div></form>`;
}
const button=(key,label,id='')=>`<button type="button" data-k="${key}" data-id="${id}">${label}</button>`;
function shopping(){
  return `<h1>Liste de courses</h1>${productForm()}
    <input id="productSearch" type="search" aria-label="Recherche" placeholder="Produit ou rayon" value="${esc(groceryQuery)}">
    <div id="products">${shoppingRows()}</div>${button('clear','Supprimer les produits cochés')}`;
}
function shoppingRows(){
  return settings.shopping.filter(x=>(x.name+' '+x.aisle).toLowerCase().includes(groceryQuery.toLowerCase())).map(x=>
    `<div class="card"><label class="row"><input type="checkbox" data-buy="${x.id}" ${x.bought?'checked':''}>
    <strong style="flex:1;${x.bought?'text-decoration:line-through':''}">${esc(x.name)} · ${esc(x.qty)} ${esc(x.unit)}</strong></label>
    <div class="row"><small style="flex:1">${x.aisle}</small>${button('up','↑',x.id)}${button('down','↓',x.id)}${button('edit','Modifier',x.id)}${button('delete','×',x.id)}</div></div>`).join('')||'<p>Aucun produit.</p>';
}
function mine(){
  return `<h1>Mes recettes</h1><div class="row">${button('recipe','+ Nouvelle recette')}${button('stars',onlyStars?'Tout afficher':'★ Favoris')}</div>
    <input type="search" id="personalSearch" placeholder="Recette ou ingrédient" value="${esc(personalQuery)}">
    <div id="personalRows">${personalRows()}</div>`;
}
function personalRows(){
  return settings.personal.filter(r=>(!onlyStars||r.star)&&[r.name,r.category,...r.ingredients.map(x=>x.name)].join(' ').toLowerCase().includes(personalQuery.toLowerCase()))
    .map(r=>`<article class="card" data-recipe="${r.id}"><div class="row between"><small>${r.category}</small>${button('star',r.star?'★':'☆',r.id)}</div>
      <h2>${esc(r.name)}</h2>${r.photo?thumbnail(r.photo):''}
      <p>${r.prep?'Préparation '+esc(r.prep)+' min':''} ${r.cook?'Cuisson '+esc(r.cook)+' min':''}</p>
      <label>Portions (base ${r.portions})<input type="number" step="any" min="0.01" value="${r.portions}" data-portions="${r.id}"></label>
      <div class="amounts">${amounts(r,r.portions)}</div>
      <p class="personal">${esc(r.method)}</p><p class="muted">${esc(r.notes)}</p>
      <div class="row">${button('transfer','Choisir pour les courses',r.id)}${button('recipe','Modifier',r.id)}${button('copy','Dupliquer',r.id)}${button('erase','Supprimer',r.id)}</div></article>`).join('')||'<p>Aucune recette.</p>';
}
const quantity=n=>String(Math.round(n*1000)/1000);
const scaled=(r,n)=>r.ingredients.map(x=>({...x,qty:x.qty===''?'':quantity(x.qty*n/r.portions)}));
function amounts(r,n){
  return `<ul>${scaled(r,n).map(x=>`<li>${esc(x.qty)} ${esc(x.unit)} ${esc(x.name)}</li>`).join('')}</ul>`+
    Object.entries(nutrients).filter(([k])=>r[k]!=='').map(([k,u])=>quantity(n*r[k])+' '+u).join(' · ');
}
function recipeForm(r={}){
  return `<form id="personalForm" class="stack" data-id="${r.id||''}">
    <label>Nom<input name="title" required pattern=".*\\S.*" value="${esc(r.name)}"></label>
    <label>Catégorie<select name="category">${options(meals,r.category)}</select></label>
    <label>Portions de base<input name="portions" type="number" min=".01" step="any" required value="${r.portions||1}"></label>
    <div id="ingredients">${(r.ingredients||[{}]).map(x=>ingredient(x)).join('')}</div>${button('plus','+ Ingrédient')}
    <label>Instructions<textarea name="method">${esc(r.method)}</textarea></label>
    <label>Notes et conservation<textarea name="notes">${esc(r.notes)}</textarea></label>
    <label>Photo<input type="file" accept="image/*"></label>${r.photo?'<label><span><input name="remove" type="checkbox"> Retirer la photo</span></label>':''}
    <details ${r.id?'open':''}><summary>Temps et valeurs par portion (facultatifs)</summary>
    <div class="grid">${Object.entries(fields).map(([k,label])=>`<label>${label}<input name="${k}" type="number" min="0" step="any" value="${esc(r[k])}"></label>`).join('')}</div></details>
    <button class="primary">Enregistrer</button></form>`;
}
function kitchenDialog(content){
  const dialog=document.createElement('dialog');
  dialog.className='exerciseEditor';
  dialog.innerHTML='<button class="dismiss">Annuler</button><h2>Fuel</h2>'+content;
  dialog.querySelector('button').onclick=()=>dialog.close();
  dialog.onclose=()=>dialog.remove();
  document.body.append(dialog);
  dialog.showModal();
}
document.addEventListener('input',e=>{
  const x=e.target;
  if(x.id==='productSearch'){groceryQuery=x.value;$('#products').innerHTML=shoppingRows()}
  if(x.id==='personalSearch'){personalQuery=x.value;$('#personalRows').innerHTML=personalRows()}
  if(x.dataset.portions)x.closest('article').querySelector('.amounts').innerHTML=x.validity.valid&&+x.value>0?
    amounts(settings.personal.find(r=>r.id===x.dataset.portions),+x.value):'Nombre de portions invalide';
});
document.addEventListener('change',e=>{
  const x=e.target;
  if(x.dataset.buy)kitchenSave(s=>s.shopping.find(p=>p.id===x.dataset.buy).bought=x.checked);
});
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-k]');
  if(!b)return;
  const {k,id}=b.dataset,r=settings.personal.find(x=>x.id===id),i=settings.shopping.findIndex(x=>x.id===id);
  if(k==='edit')kitchenDialog(productForm(settings.shopping[i]));
  if(k==='delete')kitchenSave(s=>s.shopping.splice(i,1));
  if(k==='clear'&&confirm('Retirer tous les achats cochés ?'))kitchenSave(s=>s.shopping=s.shopping.filter(x=>!x.bought));
  if(k==='up'||k==='down'){
    const j=i+(k==='up'?-1:1);
    if(settings.shopping[j])kitchenSave(s=>s.shopping.splice(j,0,s.shopping.splice(i,1)[0]));
  }
  if(k==='recipe')kitchenDialog(recipeForm(r));
  if(k==='plus')$('#ingredients').insertAdjacentHTML('beforeend',ingredient());
  if(k==='minus')b.closest('.ingredient').remove();
  if(k==='stars'){onlyStars=!onlyStars;render()}
  if(k==='star')kitchenSave(s=>s.personal.find(x=>x.id===id).star=!r.star);
  if(k==='copy')kitchenSave(s=>s.personal.unshift({...structuredClone(r),name:r.name+' (copie)',id:uid()}));
  if(k==='erase'&&confirm('Supprimer cette recette ?'))kitchenSave(s=>s.personal=s.personal.filter(x=>x.id!==id));
  if(k==='transfer'){
    const count=+b.closest('article').querySelector('[data-portions]').value;
    if(!(count>0))return alert('Vérifie les portions.');
    kitchenDialog('<form id="transferForm"><p>Coche les ingrédients à ajouter et ajuste les quantités.</p>'+
      scaled(r,count).map(x=>ingredient(x,true)).join('')+'<button class="primary">Ajouter aux courses</button></form>');
  }
});
document.addEventListener('submit',async e=>{
  const f=e.target,id=f.dataset.id;
  if(!['productForm','personalForm','transferForm'].includes(f.id))return;
  e.preventDefault();
  const d=Object.fromEntries(new FormData(f)),dialog=f.closest('dialog');
  const submit=f.querySelector('.primary');
  submit.disabled=true;
  try{
    let saved;
    if(f.id==='personalForm'){
      const old=settings.personal.find(x=>x.id===id),file=f.querySelector('[type=file]').files[0];
      const photo=file?await saveImage(file):d.remove?null:old?.photo||null;
      if(!dialog.open)return;
      const recipe={id:id||uid(),name:d.title.trim(),category:d.category,ingredients:products(f),portions:+d.portions,
        notes:d.notes,method:d.method,photo,star:old?.star||false};
      for(const key of Object.keys(fields))recipe[key]=d[key];
      personalQuery='';onlyStars=false;
      saved=kitchenSave(s=>{if(id)s.personal[s.personal.findIndex(x=>x.id===id)]=recipe;else s.personal.unshift(recipe)});
    }else{
      const items=products(f,f.id==='transferForm');
      if(!items.length)return alert('Choisis au moins un produit.');
      groceryQuery='';
      saved=kitchenSave(s=>{
        if(id)Object.assign(s.shopping.find(x=>x.id===id),items[0],{aisle:d.aisle});
        else for(const item of items)s.shopping.push({...item,aisle:d.aisle||aisles[0],bought:false,id:uid()});
      });
    }
    if(saved){dialog?.close();if(!dialog)$('#productForm [name=name]').focus()}
  }catch(err){alert(err.message)}finally{submit.disabled=false}
});
