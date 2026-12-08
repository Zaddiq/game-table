"use strict";
/* Private names for games that support them. Names live only in this browser (localStorage); they are never sent to the table or to GitHub.
   Games store numbers; each device shows the numbers with its own names. Edit them in theme.html. */
(function(root){
const DEFS={
  mystery:{title:"Manor Mystery",label:"Manor Mystery (deduction game)",lists:[
    {key:"suspects",label:"Characters (6)",n:6,defaults:["Ada Thorne","Baron Kessler","Dr. Sable","Lady Fenwick","Mr. Cobb","Nurse Alder"]},
    {key:"weapons",label:"Weapons (6)",n:6,defaults:["Crossbow","Poisoned tea","Garden shears","Heavy atlas","Silk scarf","Fireplace poker"]},
    {key:"rooms",label:"Rooms (9)",n:9,defaults:["Observatory","Wine cellar","Greenhouse","Gallery","Music room","Chapel","Pantry","Boathouse","Attic"]}]}
};
const KEY=id=>"gt-theme-"+id, clean=s=>String(s==null?"":s).replace(/[\u0000-\u001f<>]/g,"").trim().slice(0,28);
function stored(id){ try{ const o=JSON.parse(root.localStorage.getItem(KEY(id))||"null"); return o&&typeof o==="object"?o:null; }catch(e){ return null; } }
/* build() is the one gate every name passes through, from this device or from a table's host: short plain strings only, no links, a total size cap */
function build(id,obj){ const d=DEFS[id]; if(!d||!obj||typeof obj!=="object") return null; const out={title:clean(obj.title)||d.title}; let total=out.title.length;
  for(const l of d.lists){ const a=Array.isArray(obj[l.key])?obj[l.key]:[]; out[l.key]=l.defaults.map((x,i)=>{ let s=clean(a[i]); if(/https?:|www\.|\.(com|net|org)\b/i.test(s)) s=""; total+=s.length; return s||x; }); }
  return total>900?null:out; }
const get=id=>build(id,stored(id)||{});
const defaultsOf=id=>build(id,{});
const hasCustom=id=>!!stored(id)&&JSON.stringify(get(id))!==JSON.stringify(defaultsOf(id));
const exportOne=id=>hasCustom(id)?get(id):null;
function set(id,obj){ const d=DEFS[id]; if(!d) return false; const out={title:clean(obj.title)}; for(const l of d.lists) out[l.key]=l.defaults.map((x,i)=>clean((obj[l.key]||[])[i])||""); try{ root.localStorage.setItem(KEY(id),JSON.stringify(out)); return true; }catch(e){ return false; } }
function reset(id){ try{ root.localStorage.removeItem(KEY(id)); }catch(e){} }
function exportAll(){ const o={}; for(const id in DEFS){ const s=stored(id); if(s) o[id]=s; } return JSON.stringify({gtThemes:1,modules:o},null,1); }
function importAll(text){ let j; try{ j=JSON.parse(text); }catch(e){ return "That file is not valid JSON."; } if(!j||j.gtThemes!==1||typeof j.modules!=="object") return "That is not a names file from this table.";
  let n=0; for(const id in j.modules) if(DEFS[id]&&set(id,j.modules[id])) n++; return n?"":"Nothing in that file matched a game here."; }
root.Theme={defs:DEFS,get,set,reset,exportAll,importAll,clean,build,defaultsOf,hasCustom,exportOne};
})(typeof window!=="undefined"?window:globalThis);
