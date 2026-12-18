'use strict';
// Les sauvegardes sont autonomes. Les états locaux ne contiennent que des identifiants.
const mediaId=id=>typeof id==='string'&&/^img_[a-f0-9-]{36}$/.test(id);
function mediaRefs(data){
  return [...new Set([...Object.values(data.details||{}).flatMap(d=>d.photos),
    ...(data.personal||[]).map(r=>r.photo).filter(Boolean)])];
}
async function mediaStore(mode,operation){
  const db=await new Promise((resolve,reject)=>{
    const request=indexedDB.open('performance-photos',1);
    request.onupgradeneeded=()=>request.result.createObjectStore('photos');
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error);
  });
  try{
    return await new Promise((resolve,reject)=>{
      const tx=db.transaction('photos',mode);
      const result=operation(tx.objectStore('photos'));
      tx.oncomplete=()=>resolve(result);
      tx.onabort=()=>reject(Error('Photos non enregistrées. Vérifie l’espace disponible.'));
    });
  }finally{db.close()}
}
async function saveImage(file){
  const bitmap=await createImageBitmap(file);
  const canvas=document.createElement('canvas'), ratio=Math.min(1,1024/Math.max(bitmap.width,bitmap.height));
  canvas.width=Math.max(1,Math.round(bitmap.width*ratio));
  canvas.height=Math.max(1,Math.round(bitmap.height*ratio));
  canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);
  bitmap.close();
  const id='img_'+crypto.randomUUID(), value=canvas.toDataURL('image/jpeg',.78);
  if(!value.startsWith('data:image/jpeg;base64,'))throw Error('Compression impossible');
  await mediaStore('readwrite',store=>store.put(value,id));
  return id;
}
async function backupWithImages(data){
  const copy=structuredClone(data),ids=mediaRefs(copy);
  copy.images={};
  if(ids.length){
    const reads=await mediaStore('readonly',store=>ids.map(id=>store.get(id)));
    reads.forEach((request,i)=>{
      if(!request.result)throw Error('Export interrompu. Une photo est introuvable.');
      copy.images[ids[i]]=request.result;
    });
  }
  return copy;
}
async function restoreImages(next,images){
  const ids=mediaRefs(next);
  if(!ids.length)return;
  const map=new Map();
  for(const id of ids){
    const value=images?.[id];
    if(!mediaId(id)||typeof value!=='string'||!/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(value))
      throw Error('Sauvegarde incomplète. Photo absente ou invalide.');
    const img=new Image();
    img.src=value;
    await img.decode();
    map.set(id,'img_'+crypto.randomUUID());
  }
  // Écrire de nouvelles clés pour préserver les anciennes données en cas d’échec.
  await mediaStore('readwrite',store=>map.forEach((key,id)=>store.put(images[id],key)));
  for(const d of Object.values(next.details||{}))d.photos=d.photos.map(id=>map.get(id));
  for(const r of next.personal||[])if(r.photo)r.photo=map.get(r.photo);
}
function thumbnail(id){
  return `<img tabindex="0" class="movement" alt="Photo personnelle · agrandir" data-image="${esc(id)}">`;
}
new MutationObserver(async records=>{
  const nodes=[];
  for(const record of records)for(const node of record.addedNodes){
    if(node.nodeType!==1)continue;
    if(node.matches('img[data-image]'))nodes.push(node);
    nodes.push(...node.querySelectorAll('img[data-image]'));
  }
  if(!nodes.length)return;
  try{
    const reads=await mediaStore('readonly',s=>nodes.map(n=>s.get(n.dataset.image)));
    nodes.forEach((n,i)=>{if(reads[i].result)n.src=reads[i].result;else n.alt='Photo introuvable'});
  }catch{nodes.forEach(n=>n.alt='Stockage photo inaccessible')}
}).observe(document.body,{childList:true,subtree:true});
document.addEventListener('click',e=>{
  if(!e.target.matches('img[data-image][src]'))return;
  const dialog=document.createElement('dialog'), image=new Image();
  image.src=e.target.src;
  dialog.className='zoomPhoto';
  dialog.append(image);
  dialog.onclick=()=>dialog.close();
  dialog.onclose=()=>dialog.remove();
  document.body.append(dialog);
  dialog.showModal();
});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('img[data-image]'))e.target.click()});

// Évite de remplacer silencieusement une ancienne base illisible au démarrage.
function readLocal(key,fallback){
  try{
    const value=localStorage.getItem(key);
    if(value===null)return fallback;
    const data=JSON.parse(value);
    if(!data||typeof data!=='object'||Array.isArray(data)||data.version!==undefined&&data.version!==2)throw Error();
    return data;
  }catch(err){
    document.querySelector('#app').textContent='Stockage inaccessible ou version incompatible. Les données locales restent intactes. Vérifie les autorisations et la version de l’application.';
    throw err;
  }
}
function removePhotos(ids){
  if(ids.length)mediaStore('readwrite',store=>ids.forEach(id=>store.delete(id)))
    .catch(()=>alert('Impossible de libérer l’espace des anciennes photos.'));
}
function storeLocal(key,next){
  const old=readLocal(key,{}),keep=new Set(mediaRefs(next));
  const removed=mediaRefs(old).filter(id=>!keep.has(id));
  localStorage.setItem(key,JSON.stringify(next));
  removePhotos(removed);
}
