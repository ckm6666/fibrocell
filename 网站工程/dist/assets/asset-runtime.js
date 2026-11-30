/* Resolve embedded release assets without issuing authenticated subresource requests. */
(function(root){
'use strict';
const payload=typeof document!=='undefined'?document.getElementById('fibro-resource-payload'):null;
const files=payload?JSON.parse(payload.textContent):{},cache=new Map();
const origin='https://fibrocell-lab-2026.thankfultetra4.chatgpt.site/';
function resolve(path){
 const key=String(path).replace(/^\.\//,'').replace(/^\//,'').split('?')[0].split('#')[0];
 if(cache.has(key))return cache.get(key);
 const item=files[key];
 if(item){
  if(item.element){const element=document.getElementById(item.element);if(!element)throw new Error('Missing embedded image: '+key);cache.set(key,element.src);return element.src;}
  const binary=atob(item.base64),bytes=new Uint8Array(binary.length);for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);
  const url=URL.createObjectURL(new Blob([bytes],{type:item.mime}));cache.set(key,url);return url;
 }
 return new URL(path,payload?origin:document.baseURI).href;
}
root.FibroAssetURL=resolve;
root.FibroAssetDiagnostics={embedded:!!payload,embeddedFiles:Object.keys(files).length,externalDisplayDependencies:payload?0:null};
if(payload)document.querySelectorAll('[data-fibro-href]').forEach(a=>{a.href=resolve(a.dataset.fibroHref);if(a.hasAttribute('download')&&!a.getAttribute('download'))a.download=a.dataset.fibroHref.split('/').pop();});
})(typeof window!=='undefined'?window:globalThis);
