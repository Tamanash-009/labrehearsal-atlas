export const CLASSES = ['clear','browser_login','connectivity','quota_environment'];
export const LABELS = {clear:'No blocker',browser_login:'Browser / sign-in',connectivity:'Connectivity',quota_environment:'Quota / environment'};
export const CHECKS = {clear:'Repeat a complete timed dry run; keep your normal fallback.',browser_login:'Test an approved browser, sign-in path, and redirect before attendees arrive.',connectivity:'Rehearse on the actual venue network; prepare an offline exercise fallback.',quota_environment:'Confirm sandbox availability, region, quota and prerequisites with the provider manually.'};
export const FEATURES = {
  browser:['current','older','mixed'],
  login:['verified','untested','mixed'],
  network:['stable','variable','unknown'],
  quota:['verified','limited','unknown'],
  environment:['ready','fresh','mixed'],
  devices:['uniform','mixed','unknown'],
  guidance:['rehearsed','draft','none']
};
export const TITLES = {browser:'Browser fleet',login:'Sign-in route',network:'Venue network',quota:'Quota check',environment:'Lab environment',devices:'Device mix',guidance:'Facilitator guide'};
export const HEADERS=['rehearsal',...Object.keys(FEATURES),'outcome'];
const keys=Object.keys(FEATURES);
export const titleCase = s=>s[0].toUpperCase()+s.slice(1);
export function parseCSV(raw){
  const lines=raw.replace(/^\uFEFF/,'').trim().split(/\r?\n/).filter(x=>x.trim());
  if(lines.length<2) throw Error('CSV must contain a header and labeled rows.');
  if(lines.length>5001) throw Error('Maximum 5,000 rows.');
  const split=line=>{let row=[], value='', quoted=false;
    for(let i=0;i<line.length;i++){const c=line[i]; if(c==='"'){if(quoted&&line[i+1]==='"'){value+='"';i++;}else quoted=!quoted;} else if(c===','&&!quoted){row.push(value.trim());value='';}else value+=c;} if(quoted) throw Error('Unclosed quote.'); row.push(value.trim());return row;};
  const header=split(lines[0]); if(header.join(',')!==HEADERS.join(',')) throw Error('Use the exact anonymized CSV columns in the template.');
  const rows=lines.slice(1).map((line,i)=>{
    const cols=split(line); if(cols.length!==HEADERS.length) throw Error('Wrong column count at row '+(i+2)+'.');
    const row=Object.fromEntries(HEADERS.map((k,j)=>[k,cols[j]]));
    if(!/^R[0-9]{1,6}$/.test(row.rehearsal)) throw Error('Use anonymous rehearsal codes R1–R999999; row '+(i+2)+'.');
    for(const k of keys) if(!FEATURES[k].includes(row[k])) throw Error('Invalid '+k+' at row '+(i+2)+'.');
    if(!CLASSES.includes(row.outcome)) throw Error('Unknown outcome at row '+(i+2)+'.');
    return row;
  });return rows;
}
export function toCSV(rows){return [HEADERS.join(','),...rows.map(r=>HEADERS.map(k=>r[k]).join(','))].join('\n')+'\n';}
function rng(seed){let s=seed>>>0;return()=>{s=(1664525*s+1013904223)>>>0;return s/4294967296;};}
export function demoRows(){const random=rng(42032),rows=[];for(let g=1;g<=40;g++){
    const latent=g%5;const pick=(arr)=>arr[Math.floor(random()*arr.length)];
    for(let i=0;i<8;i++){
      const x={rehearsal:'R'+g,...Object.fromEntries(keys.map(k=>[k,pick(FEATURES[k])]))};
      // Simulated observations, not actual cloud usage: categorical priors + noisy independent event.
      const score=[1.7+(x.login==='verified')+(x.network==='stable')+(x.environment==='ready')+(x.guidance==='rehearsed'),
        0.5+2.1*(x.login==='untested')+1.5*(x.browser==='older')+0.7*(x.devices==='mixed')+0.5*(x.guidance==='none'),
        0.5+2.7*(x.network==='variable')+1.1*(x.network==='unknown')+0.4*(latent===1),
        0.5+2.2*(x.quota==='limited')+1.4*(x.environment==='fresh')+0.9*(x.quota==='unknown')+0.5*(latent===4)];
      let z=random()*score.reduce((a,b)=>a+b,0),j=0;while(j<score.length-1&&z>score[j]){z-=score[j++];}
      rows.push({...x,outcome:CLASSES[j]});
    }}
  return rows;
}
function hash(s){let h=2166136261;for(const ch of s){h^=ch.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0}
export function groupedSplit(rows){
  const groups=[...new Set(rows.map(r=>r.rehearsal))].sort((a,b)=>hash(a)-hash(b)||a.localeCompare(b));
  if(rows.length<24||groups.length<6)throw Error('Need at least 24 labeled rows across 6 anonymous rehearsal groups.');
  const holdoutGroups=new Set(groups.slice(0,Math.max(2,Math.round(groups.length*.25))));
  const train=rows.filter(r=>!holdoutGroups.has(r.rehearsal)),test=rows.filter(r=>holdoutGroups.has(r.rehearsal));
  if(train.length<16||test.length<6)throw Error('Training requires 16 rows and held-out groups require at least 6 rows.');
  if(new Set(train.map(r=>r.outcome)).size<CLASSES.length)throw Error('Training split must contain all four outcome classes. Add diverse examples across groups.');
  return {train,test,holdoutGroups:[...holdoutGroups],trainGroups:groups.filter(g=>!holdoutGroups.has(g))};
}
export function fit(rows){
  if(!rows.length)throw Error('No training data.');
  const counts=Object.fromEntries(CLASSES.map(c=>[c,0])), conditional=Object.fromEntries(CLASSES.map(c=>[c,Object.fromEntries(keys.map(k=>[k,Object.fromEntries(FEATURES[k].map(v=>[v,0]))]))]));
  for(const r of rows){if(!CLASSES.includes(r.outcome))throw Error('Invalid label.');counts[r.outcome]++;for(const k of keys){if(!FEATURES[k].includes(r[k]))throw Error('Invalid feature.');conditional[r.outcome][k][r[k]]++;}}
  return {n:rows.length,counts,conditional};
}
export function predict(model,features){
  const log=CLASSES.map(c=>Math.log((model.counts[c]+1)/(model.n+CLASSES.length))+keys.reduce((s,k)=>{
    const val=features[k];if(!FEATURES[k].includes(val))throw Error('Invalid feature '+k+'.');
    return s+Math.log((model.conditional[c][k][val]+1)/(model.counts[c]+FEATURES[k].length));
  },0));
  const m=Math.max(...log), exp=log.map(x=>Math.exp(x-m)),den=exp.reduce((a,b)=>a+b,0);
  const ranking=CLASSES.map((c,i)=>({label:c,p:exp[i]/den})).sort((a,b)=>b.p-a.p);
  const top=ranking[0],second=ranking[1], support=keys.map(k=>({key:k,value:features[k],count:CLASSES.reduce((s,c)=>s+model.conditional[c][k][features[k]],0)}));
  const unknown=top.p<.52||top.p-second.p<.12||support.some(x=>x.count<3);
  const factors=keys.map(k=>({key:k,value:features[k],delta:Math.log((model.conditional[top.label][k][features[k]]+1)/(model.counts[top.label]+FEATURES[k].length))-Math.log((model.conditional[second.label][k][features[k]]+1)/(model.counts[second.label]+FEATURES[k].length))})).sort((a,b)=>Math.abs(b.delta)-Math.abs(a.delta));
  return {label:top.label,p:top.p,ranking,unknown,factors};
}
export function evaluate(model,rows,baseRows){
  const confusion=Object.fromEntries(CLASSES.map(c=>[c,Object.fromEntries(CLASSES.map(d=>[d,0]))]));
  const base=CLASSES.slice().sort((a,b)=>baseRows.filter(r=>r.outcome===b).length-baseRows.filter(r=>r.outcome===a).length)[0];
  let correct=0,baseline=0,loss=0,coverage=0,coveredCorrect=0;
  for(const r of rows){const p=predict(model,r);confusion[r.outcome][p.label]++;correct+=p.label===r.outcome;baseline+=r.outcome===base;loss-=Math.log(Math.max(1e-12,p.ranking.find(x=>x.label===r.outcome).p));if(!p.unknown){coverage++;coveredCorrect+=p.label===r.outcome;}}
  const f1=CLASSES.map(c=>{const tp=confusion[c][c],fp=CLASSES.reduce((n,d)=>n+(d===c?0:confusion[d][c]),0),fn=CLASSES.reduce((n,d)=>n+(d===c?0:confusion[c][d]),0);const d=2*tp+fp+fn;return d?2*tp/d:0;}).reduce((a,b)=>a+b,0)/CLASSES.length;
  return {n:rows.length,accuracy:correct/rows.length,baseline:baseline/rows.length,baselineLabel:base,coverage:coverage/rows.length,coveredAccuracy:coverage?coveredCorrect/coverage:null,macroF1:f1,logLoss:loss/rows.length,confusion};
}
export function prepare(rows,corrections=[]){const split=groupedSplit(rows);const initial=fit(split.train),model=fit([...split.train,...corrections]);return {split,initial,model,baseline:evaluate(initial,split.test,split.train),metrics:evaluate(model,split.test,split.train)}}
