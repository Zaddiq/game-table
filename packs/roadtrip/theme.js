"use strict";
/* Private names for games that support them. Names live only in this browser (localStorage); they are never sent to the table or to GitHub.
   Games store numbers; each device shows the numbers with its own names. Edit them in theme.html. */
(function(root){
const DEFS={
  mystery:{title:"Manor Mystery",label:"Manor Mystery (deduction game)",lists:[
    {key:"suspects",label:"Characters (6)",n:6,defaults:["Ada Thorne","Baron Kessler","Dr. Sable","Lady Fenwick","Mr. Cobb","Nurse Alder"]},
    {key:"weapons",label:"Weapons (6)",n:6,defaults:["Crossbow","Poisoned tea","Garden shears","Heavy atlas","Silk scarf","Fireplace poker"]},
    {key:"rooms",label:"Rooms (9)",n:9,defaults:["Observatory","Wine cellar","Greenhouse","Gallery","Music room","Chapel","Pantry","Boathouse","Attic"]}]},
  seabattle:{title:"Sea Battle",label:"Sea Battle (ships on a grid)",lists:[
    {key:"ships",label:"Ships, in the order they are placed (5)",n:5,defaults:["Carrier","Cruiser","Submarine","Destroyer","Patrol boat"]},
    {key:"terms",label:"Words: a hit, a miss, and the phrase before a sunk ship's name (3)",n:3,defaults:["HIT!","miss.","sunk the"]}]},
  fief:{title:"Fiefdom",label:"Fiefdom (siege and conquest board game)",lists:[
    {key:"pieces",label:"Men, in this order: King, Prince, Duke, Knight, Archer, Sergeant, Pikeman, Squire (8)",n:8,defaults:["King","Prince","Duke","Knight","Archer","Sergeant","Pikeman","Squire"]},
    {key:"sides",label:"The two sides, first mover first (2)",n:2,defaults:["Gold","Silver"]}]},
  drag:{cap:2000,title:"Drag Racing",label:"Drag Racing (bodies, engines, carburettors, gearboxes, tyres)",lists:[
    {key:"bodies",label:"Car bodies, in the garage order (14)",n:14,defaults:["Featherweight roadster", "Rear-engine economy sedan", "Front-drive mini hatch", "Pony coupe", "Compact coupe", "Mid-size muscle coupe", "Full-size sedan", "Fibreglass sports coupe", "Roadster with a big engine bay", "Hot-rod gasser coupe", "Compact pickup", "Light 1980s coupe", "Late-1990s sports coupe", "Front-engine dragster"]},
    {key:"engines",label:"Engines, in the garage order (19)",n:19,defaults:["1.6 L twin-cam four", "1.6 L air-cooled flat-four", "1.3 L transverse four", "225 cu in slant six", "289 V8, two-barrel", "289 V8, high performance", "302 V8, high-winder", "327 V8, hot", "350 V8, solid-lifter", "350 V8, emissions era", "5.0 L V8, fuel-injected", "5.7 L aluminium V8", "428 V8, street big-block", "429 V8, ram-air", "440 V8, triple two-barrel", "426 V8, hemispherical heads", "427 V8, competition", "454 V8, high-compression", "Blown race V8, alcohol"]},
    {key:"cams",label:"Camshafts, in the garage order (4)",n:4,defaults:["Stock camshaft", "Mild performance cam", "Hot street cam", "Full race cam"]},
    {key:"intakes",label:"Carburettors and intakes, in the garage order (4)",n:4,defaults:["Stock carburettor and manifold", "Performance four-barrel and manifold", "Dual carbs or tunnel-ram", "Fuel injection"]},
    {key:"exhausts",label:"Exhausts, in the garage order (4)",n:4,defaults:["Stock exhaust", "Free-flow mufflers", "Headers and dual pipes", "Open race headers"]},
    {key:"adders",label:"Power adders, in the garage order (4)",n:4,defaults:["Naturally aspirated", "Roots supercharger", "Turbocharger", "Nitrous oxide (+125 hp)"]},
    {key:"trans",label:"Gearboxes, in the garage order (7)",n:7,defaults:["Three-speed manual", "Four-speed manual, wide ratio", "Four-speed manual, close ratio", "Five-speed manual, overdrive", "Two-speed automatic", "Three-speed automatic", "Four-speed automatic, overdrive"]},
    {key:"tires",label:"Tyres, in the garage order (7)",n:7,defaults:["Bias-ply street tyres", "Wide performance tyres", "Performance radials", "Cheater slicks", "Drag radials", "Drag slicks, 28 in", "Drag slicks, 32 in"]}]},
  starrun:{title:"Starship Run",label:"Starship Run (the game name only; type your own title)",lists:[]},
  reversi:{title:"Reversi",label:"Reversi (the game title only)",lists:[]},
  aces:{title:"Aces Over Europe",label:"Aces Over Europe (the game title only)",lists:[]},
  yacht:{title:"Yacht Sea Dice",label:"Yacht Sea Dice (five dice, thirteen boxes)",lists:[
    {key:"boxes",label:"Score boxes, in the order on the card (13)",n:13,defaults:["Ones","Twos","Threes","Fours","Fives","Sixes","3 of a kind","4 of a kind","Full house","Small straight","Large straight","Yacht","Chance"]}]}
};
const KEY=id=>"gt-theme-"+id, clean=s=>String(s==null?"":s).replace(/[\u0000-\u001f<>]/g,"").trim().slice(0,28);
function stored(id){ try{ const o=JSON.parse(root.localStorage.getItem(KEY(id))||"null"); return o&&typeof o==="object"?o:null; }catch(e){ return null; } }
/* build() is the one gate every name passes through, from this device or from a table's host: short plain strings only, no links, a total size cap */
function build(id,obj){ const d=DEFS[id]; if(!d||!obj||typeof obj!=="object") return null; const out={title:clean(obj.title)||d.title}; let total=out.title.length;
  for(const l of d.lists){ const a=Array.isArray(obj[l.key])?obj[l.key]:[]; out[l.key]=l.defaults.map((x,i)=>{ let s=clean(a[i]); if(/https?:|www\.|\.(com|net|org)\b/i.test(s)) s=""; total+=s.length; return s||x; }); }
  return total>(d.cap||900)?null:out; }
const get=id=>build(id,stored(id)||{});
const defaultsOf=id=>build(id,{});
const hasCustom=id=>!!stored(id)&&JSON.stringify(get(id))!==JSON.stringify(defaultsOf(id));
const exportOne=id=>hasCustom(id)?get(id):null;
function set(id,obj){ const d=DEFS[id]; if(!d) return false; const out={title:clean(obj.title)}; for(const l of d.lists) out[l.key]=l.defaults.map((x,i)=>clean((obj[l.key]||[])[i])||""); try{ root.localStorage.setItem(KEY(id),JSON.stringify(out)); return true; }catch(e){ return false; } }
function reset(id){ try{ root.localStorage.removeItem(KEY(id)); }catch(e){} }
function exportAll(){ const o={}; for(const id in DEFS){ const s=stored(id); if(s) o[id]=s; } return JSON.stringify({gtThemes:1,modules:o},null,1); }
function importAll(text){ let j; try{ j=JSON.parse(text); }catch(e){ return "That file is not valid JSON."; } if(!j||j.gtThemes!==1||typeof j.modules!=="object") return "That is not a names file from this table.";
  let n=0; for(const id in j.modules) if(DEFS[id]&&set(id,j.modules[id])) n++; return n?"":"Nothing in that file matched a game here."; }
/* ---- helpers every game with private names uses ---- */
const CURS={};
function use(gameId,v){ CURS[gameId]=v&&v.safe?"safe":v&&v.theme?v.theme:null; }                 /* call at the start of each screen render */
function names(gameId){ const c=CURS[gameId]; if(c==="safe") return defaultsOf(gameId); if(c) return build(gameId,c)||defaultsOf(gameId); return get(gameId); }
function fields(g){ const safe=!!(g.opts&&g.opts.names===0); return {safe,theme:safe?null:(g.theme||null),themeBy:g.themeBy||null}; }   /* put these in the table's public view */
function command(g,gameId,id,c,people){ if(!c||c.a!=="theme") return undefined;                      /* only the first player (the table's owner) can share, and only plain names go through */
  if(!people.length||people[0].id!==id) return false; if(c.t===null){ g.theme=null; g.themeBy=null; g.n++; return true; }
  const th=build(gameId,c.t); if(!th) return false; g.theme=th; g.themeBy=people[0].name; g.n++; return true; }
const escH=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function block(v,id,gameId){ const own=v.seats&&v.seats[0]&&v.seats[0].id===id, arg=o=>'data-cmd="'+escH(JSON.stringify(o))+'"'; let h="";
  if(v.safe) return '<p class="dim" id="themenote">Safe mode: the original names for everyone.</p>';
  if(v.theme) return '<p class="dim" id="themenote">Names shared by '+escH(v.themeBy||"the host")+' for this table only. They are not saved on your device.</p>'+(own?'<button id="unshare" class="plain" '+arg({a:"theme",t:null,n:v.n})+'>Stop sharing my names</button>':"");
  if(own&&hasCustom(gameId)) h+='<button id="share" class="plain" '+arg({a:"theme",t:exportOne(gameId),n:v.n})+'>Share my names with this table</button><p class="dim">Everyone at this table sees them, only while the table is open. They are not saved on their devices and cannot be exported from here.</p>';
  return h+'<p><a href="theme.html" target="_blank" rel="noopener">Change the names (private to this device)</a></p>'; }
const NAMES_OPTION={key:"names",label:"Names",choices:[["1","Shared or private names"],["0","Safe mode (original names for everyone)"]]};
root.Theme={defs:DEFS,use,names,fields,command,block,NAMES_OPTION,get,set,reset,exportAll,importAll,clean,build,defaultsOf,hasCustom,exportOne};
})(typeof window!=="undefined"?window:globalThis);
