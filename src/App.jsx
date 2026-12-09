import React, { useEffect, useMemo, useState } from 'react';

const API='/api';
const moods=[['🥰','Loved'],['😄','Happy'],['😊','Good'],['😌','Calm'],['🥳','Excited'],['😐','Meh'],['😴','Sleepy'],['😔','Sad'],['😰','Anxious'],['😤','Annoyed'],['😣','In pain'],['🤒','Unwell']];
const symptoms=['Cramps','Bloating','Nausea','Fatigue','Joint pain','Mouth sores','Fever','Gas','Heartburn','Brain fog'];
const feels=['Fine','Bloated','Cramps','Nausea','Urgent','Bad flare'];
const quiz=[['How many hearts does an octopus have?',['1','3','8'],1,'Three! 🐙'],['What is a group of flamingos called?',['A flamboyance','A pinkle','A flock-tail'],0,'A flamboyance 🦩'],['Which is botanically a berry?',['Strawberry','Raspberry','Banana'],2,'Bananas are berries 🍌'],['Does honey ever spoil?',['After a year','Basically never','After 10 years'],1,'Sealed honey can last an incredibly long time 🍯'],['What is the biggest animal ever to live?',['Blue whale','T. rex','Elephant'],0,'The blue whale 🐋']];
const ideas=['🎮 Play a game you love','📺 Watch a comfort show','🎧 Put on your favourite songs','☕ Make a warm drink','📞 Call someone you love','🛁 Take a warm shower','🎨 Doodle or write three good things','😂 Watch something funny','🐶 Look at cute animal pictures','🌿 Take a slow walk if you feel up to it'];
const today=()=>new Date().toLocaleDateString('en-CA');
const fmt=d=>new Date(d).toLocaleString([], {month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});
const initial={kind:'bathroom',type:4,pain:0,urgent:false,blood:false,night:false};
export default function App(){
  const [token,setToken]=useState(localStorage.getItem('gutcheck-token')||'');
  const [accessCode,setAccessCode]=useState('');
  const [user,setUser]=useState(null),[authMode,setAuthMode]=useState('login'),[authForm,setAuthForm]=useState({name:'',email:'',password:''});
  const [entries,setEntries]=useState([]),[tab,setTab]=useState('checkin'),[busy,setBusy]=useState(false),[error,setError]=useState('');
  const [mood,setMood]=useState(''),[moodName,setMoodName]=useState(''),[energy,setEnergy]=useState(3),[pain,setPain]=useState(0),[note,setNote]=useState('');
  const [bm,setBm]=useState(initial),[sym,setSym]=useState([]),[stress,setStress]=useState(''),[sleep,setSleep]=useState('');
  const [food,setFood]=useState(''),[feel,setFeel]=useState(''),[medName,setMedName]=useState(''),[dose,setDose]=useState('');
  const [q,setQ]=useState(0),[score,setScore]=useState(0),[answer,setAnswer]=useState(null);
  const [partnerNumber,setPartnerNumber]=useState('');
  const request=async(path,opts={})=>{const r=await fetch(API+path,{...opts,headers:{'Content-Type':'application/json',...(token?{Authorization:`Bearer ${token}`}:{}) ,...(opts.headers||{})}});const data=await r.json().catch(()=>({}));if(!r.ok)throw new Error(data.message||'Request failed');return data};
  const refresh=async()=>{const [me,rows]=await Promise.all([request('/auth/me'),request('/entries')]);setUser(me.user);setEntries(rows);};
  useEffect(()=>{if(token)refresh().catch(e=>{setError(e.message);setToken('');localStorage.removeItem('gutcheck-token')})},[token]);
  const save=async(kind,data,occurredAt)=>{await request('/entries',{method:'POST',body:JSON.stringify({kind,data,occurredAt})});await refresh();};
  const act=async fn=>{setBusy(true);setError('');try{await fn()}catch(e){setError(e.message)}finally{setBusy(false)}};
  const logout=()=>{localStorage.removeItem('gutcheck-token');setToken('');setUser(null);setEntries([])};
  const logs=entries.filter(e=>['bathroom','symptoms','food'].includes(e.kind));
  const meds=entries.filter(e=>e.kind==='medication');
  const checkins=entries.filter(e=>e.kind==='checkin');
  const flares=entries.filter(e=>e.kind==='flare'&&e.data.active);
  const recent=useMemo(()=>[...logs].sort((a,b)=>new Date(b.occurredAt)-new Date(a.occurredAt)),[entries]);
  const addCheckin=()=>act(async()=>{if(!mood)throw Error('Pick a mood first 🙂');await save('checkin',{mood,moodName,energy,pain,note,date:today()});setNote('')});
  const addBathroom=()=>act(async()=>{await save('bathroom',bm);setBm(initial)});
  const addSymptoms=()=>act(async()=>{if(!sym.length&&!pain&&!stress&&!sleep)throw Error('Add at least one symptom or detail.');await save('symptoms',{list:sym,pain,stress,sleep});setSym([]);setStress('');setSleep('');setPain(0)});
  const addFood=()=>act(async()=>{if(!food.trim())throw Error('Enter what you ate or drank.');await save('food',{items:food,feel});setFood('');setFeel('')});
  const addMed=()=>act(async()=>{if(!medName.trim())throw Error('Enter a medication name.');await save('medication',{name:medName,dose,taken:false,date:today()});setMedName('');setDose('')});
  const toggleMed=e=>act(async()=>{await request(`/entries/${e._id}`,{method:'DELETE'});await save('medication',{...e.data,taken:!e.data.taken,date:today()})});
  const remove=e=>act(async()=>{await request(`/entries/${e._id}`,{method:'DELETE'});await refresh()});
  const share=()=>{const c=checkins.find(x=>x.data.date===today());if(!c){setError('Save today’s check-in first.');return}const d=c.data;const message=`Hi 💛 Today's check-in\nMood: ${d.mood} ${d.moodName||''}\nEnergy: ${d.energy}/5\nPain: ${d.pain}/10\nNote: ${d.note||'—'}`;window.open(`https://wa.me/${partnerNumber.replace(/\D/g,'')}?text=${encodeURIComponent(message)}`,'_blank')};
  const summary=()=>{const last=entries.filter(e=>new Date(e.occurredAt)>Date.now()-30*864e5);const b=last.filter(e=>e.kind==='bathroom');return `Gut symptom summary – last 30 days\nBathroom visits: ${b.length}\nLoose stools (6–7): ${b.filter(e=>e.data.type>=6).length}\nUrgent: ${b.filter(e=>e.data.urgent).length}\nBlood noted: ${b.filter(e=>e.data.blood).length}\nNight wake-ups: ${b.filter(e=>e.data.night).length}\nMedication list: ${meds.map(m=>m.data.name).join(', ')||'none listed'}\n\nEntries:\n${last.map(e=>`${fmt(e.occurredAt)} – ${e.kind}: ${JSON.stringify(e.data)}`).join('\n')}`};
  const copySummary=async()=>{await navigator.clipboard.writeText(summary());setError('Doctor summary copied to clipboard.')};
  const chip=(label,active,onClick)=><button key={label} className={`chip ${active?'selected':''}`} onClick={onClick}>{label}</button>;
  if(!token)return (
  <main className="auth">
    <div className="brand">🌿 Gutcheck</div>
    <p className="subtitle">
      Your private space to check in and feel supported.
    </p>

    <section className="card">
      <h2>Welcome to Gutcheck 💛</h2>
      <label>Enter your secret code</label>
      <input
        type="password"
        value={accessCode}
        onChange={e=>setAccessCode(e.target.value)}
        placeholder="Enter secret code"
        autoComplete="current-password"
      />

      {error&&<p className="error">{error}</p>}

      <button
        className="primary full"
        disabled={busy || !accessCode.trim()}
        onClick={()=>act(async()=>{
          const data=await request('/auth/code',{
            method:'POST',
            body:JSON.stringify({code:accessCode})
          });
          localStorage.setItem('gutcheck-token',data.token);
          setToken(data.token);
          setAccessCode('');
        })}
      >
        {busy?'Please wait…':'Unlock Gutcheck'}
      </button>
    </section>

    <p className="tiny">Your health journal is protected by a secret code.</p>
  </main>
);
  if(!user)return <main className="loading">Loading your private space…</main>;
  const nav=[['checkin','💌','Check-in'],['log','🚽','Log'],['food','🍽️','Food'],['meds','💊','Meds'],['insights','📈','Insights'],['quiz','🎯','Quiz'],['history','📋','History']];
  return <><header><div><div className="brand">Gutcheck <span>💛</span></div><p className="subtitle">A little check-in goes a long way.</p></div><button className="quiet" onClick={logout}>Sign out</button></header><main className="app">
    {error&&<div className="notice" onClick={()=>setError('')}>{error}　×</div>}
    <nav>{nav.map(([id,icon,label])=><button className={tab===id?'active':''} key={id} onClick={()=>setTab(id)}><span>{icon}</span>{label}</button>)}</nav>
    {tab==='checkin'&&<><h1>Hi {user.name} <span>✨</span></h1><p className="subtitle">Your daily check-in. No pressure, just a moment for you.</p><div className="hero"><b>{checkins.some(c=>c.data.date===today())?'💛 You checked in today':'✨ Start your check-in streak'}</b><p>Small updates can help you notice how you're doing over time.</p></div><section className="card"><h2>How are you feeling?</h2><div className="moods">{moods.map(([emoji,name])=><button className={mood===emoji?'chosen':''} key={name} onClick={()=>{setMood(emoji);setMoodName(name)}}>{emoji}<small>{name}</small></button>)}</div><label>Energy</label><div className="chips">{['Drained','Low','OK','Good','Great'].map((x,i)=>chip(x,energy===i+1,()=>setEnergy(i+1)))}</div><label>Pain today: {pain}/10</label><input type="range" min="0" max="10" value={pain} onChange={e=>setPain(+e.target.value)}/><label>A note (optional)</label><textarea rows="2" value={note} onChange={e=>setNote(e.target.value)} placeholder="Anything you want to remember…"/><button className="primary full" disabled={busy} onClick={addCheckin}>Save check-in 💌</button><div className="divider"/><h3>Share a check-in on WhatsApp</h3><input value={partnerNumber} onChange={e=>setPartnerNumber(e.target.value)} placeholder="Partner's number with country code"/><button className="secondary full" onClick={share}>Prepare WhatsApp update</button></section><section className="card"><h2>Lift your mood 🌈</h2>{ideas.slice(0,4).map(x=><p className="idea" key={x}>{x}</p>)}</section></>}
    {tab==='log'&&<><h1>Log 🚽</h1><p className="subtitle">Keep track of bathroom visits and symptoms.</p><section className="card"><h2>Bathroom visit</h2><label>Stool type · Bristol scale</label><div className="bristol">{[1,2,3,4,5,6,7].map(n=><button className={bm.type===n?'selected':''} key={n} onClick={()=>setBm({...bm,type:n})}>{n}</button>)}</div><p className="tiny">1–2 hard · 3–4 usual · 5–7 loose to watery</p><label>Pain: {bm.pain}/10</label><input type="range" min="0" max="10" value={bm.pain} onChange={e=>setBm({...bm,pain:+e.target.value})}/><div className="chips">{[['Urgent','urgent'],['Blood seen','blood'],['Woke me at night','night']].map(([x,k])=>chip(x,bm[k],()=>setBm({...bm,[k]:!bm[k]})))}</div>{bm.blood&&<p className="warning">Blood in stool: tell your care team. Seek urgent care for heavy bleeding or faintness.</p>}<button className="primary full" onClick={addBathroom}>Save visit</button></section><section className="card"><h2>Other symptoms</h2><div className="chips">{symptoms.map(s=>chip(s,sym.includes(s),()=>setSym(sym.includes(s)?sym.filter(x=>x!==s):[...sym,s])))}</div><label>Overall pain: {pain}/10</label><input type="range" min="0" max="10" value={pain} onChange={e=>setPain(+e.target.value)}/><label>Stress</label><div className="chips">{['Low','Medium','High'].map(s=>chip(s,stress===s,()=>setStress(s)))}</div><label>Sleep (hours)</label><input value={sleep} onChange={e=>setSleep(e.target.value)} placeholder="e.g. 7"/><button className="primary full" onClick={addSymptoms}>Save symptoms</button></section><section className="card"><h2>Recent entries</h2><EntryList entries={recent.slice(0,6)} remove={remove}/></section></>}
    {tab==='food'&&<><h1>Food diary 🍽️</h1><p className="subtitle">Notice patterns without labelling foods as definitely good or bad.</p><section className="card"><label>What did you eat or drink?</label><input value={food} onChange={e=>setFood(e.target.value)} placeholder="e.g. coffee, eggs, toast"/><label>How did you feel after?</label><div className="chips">{feels.map(f=>chip(f,feel===f,()=>setFeel(feel===f?'':f)))}</div><button className="primary full" onClick={addFood}>Save meal</button></section><section className="card"><h2>Recent meals</h2><EntryList entries={entries.filter(e=>e.kind==='food').slice(0,12)} remove={remove}/></section></>}
    {tab==='meds'&&<><h1>Meds 💊</h1><p className="subtitle">A checklist to record medications. It does not send reminders.</p><section className="card"><h2>Medication list</h2><EntryList entries={meds} remove={remove}/><label>Add medication</label><input value={medName} onChange={e=>setMedName(e.target.value)} placeholder="Medication name"/><input value={dose} onChange={e=>setDose(e.target.value)} placeholder="Dose / time (optional)"/><button className="primary full" onClick={addMed}>Add medication</button></section></>}
    {tab==='insights'&&<Insights entries={entries}/>}
    {tab==='quiz'&&<><h1>Quiz 🎯</h1>{q>=quiz.length?<section className="hero center"><h2>{score>=4?'🎉 Trivia champ!':'🌟 Nicely done!'}</h2><b>{score} / {quiz.length}</b><button className="primary full" onClick={()=>{setQ(0);setScore(0);setAnswer(null)}}>Play again</button></section>:<section className="card"><p className="tiny">Question {q+1} of {quiz.length} · Score {score}</p><h2>{quiz[q][0]}</h2>{quiz[q][1].map((x,i)=><button key={x} className={`option ${answer!==null?(i===quiz[q][2]?'correct':i===answer?'wrong':''):''}`} disabled={answer!==null} onClick={()=>{setAnswer(i);if(i===quiz[q][2])setScore(score+1)}}>{x}</button>)}{answer!==null&&<><p>{quiz[q][3]}</p><button className="primary full" onClick={()=>{setQ(q+1);setAnswer(null)}}>Next</button></>}</section>}</>}
    {tab==='history'&&<><h1>History 📋</h1><p className="subtitle">A concise summary to take to an appointment.</p><section className="card"><button className="primary" onClick={()=>act(copySummary)}>Copy 30-day doctor summary</button><button className="secondary" onClick={()=>act(async()=>{await navigator.clipboard.writeText(JSON.stringify(entries));setError('Backup copied.')})}>Copy data backup</button><EntryList entries={entries} remove={remove}/></section><section className="card"><b>Important</b><p className="tiny">Gutcheck records information; it does not diagnose or replace medical advice. Seek urgent care for heavy bleeding, severe abdominal pain, fever with diarrhoea, or fainting.</p><button className="danger" onClick={()=>act(async()=>{if(confirm('Delete every entry in this account?')){await request('/entries',{method:'DELETE'});await refresh()}})}>Erase all my entries</button></section></>}
    <footer>Private health journal · Not a medical device</footer>
  </main></>;
}
function EntryList({entries,remove}){if(!entries.length)return <p className="tiny">Nothing here yet.</p>;return entries.map(e=><div className="entry" key={e._id}><div><b>{e.kind==='bathroom'?`Bathroom · type ${e.data.type}`:e.kind==='food'?`Ate: ${e.data.items}`:e.kind==='symptoms'?'Symptoms':e.kind==='medication'?e.data.name:e.kind==='checkin'?`Check-in ${e.data.mood||''}`:e.kind}</b><small>{fmt(e.occurredAt)}{e.data.dose?` · ${e.data.dose}`:''}{e.data.feel?` · Felt: ${e.data.feel}`:''}{e.data.list?.length?` · ${e.data.list.join(', ')}`:''}{e.data.pain?` · pain ${e.data.pain}/10`:''}</small></div><button className="delete" onClick={()=>remove(e)}>×</button></div>)}
function Insights({entries}){const week=entries.filter(e=>new Date(e.occurredAt)>Date.now()-7*864e5),bm=week.filter(e=>e.kind==='bathroom'),pain=week.map(e=>e.data.pain).filter(x=>x>0),flare=entries.filter(e=>e.kind==='flare'&&e.data.active&&new Date(e.occurredAt)>Date.now()-30*864e5);const foods=entries.filter(e=>e.kind==='food');return <><h1>Insights 📈</h1><p className="subtitle">A simple overview of your recent entries.</p><div className="stats"><div className="card"><b>{(bm.length/7).toFixed(1)}</b><small>Bathroom visits/day</small></div><div className="card"><b>{pain.length?(pain.reduce((a,b)=>a+b,0)/pain.length).toFixed(1):'–'}</b><small>Average logged pain</small></div><div className="card"><b>{flare.length}</b><small>Flare entries (30d)</small></div><div className="card"><b>{bm.filter(e=>e.data.night).length}</b><small>Night wake-ups (7d)</small></div></div><section className="card"><h2>Recent moods</h2><p className="moodstrip">{entries.filter(e=>e.kind==='checkin').slice(0,7).map(e=>e.data.mood).join(' ')||'No check-ins yet'}</p></section><section className="card"><h2>Possible food patterns</h2><p className="tiny">This first version stores your food and symptom records, but does not infer a trigger from limited data. Discuss repeated patterns with your care team before excluding foods.</p><p>{foods.length} meals logged</p></section></>}
