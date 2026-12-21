const practice = document.body.dataset.app === 'practice';
const $ = id => document.getElementById(id);
const scene = $('scene');
const subjects = [
  ['MTH 101','Mathematics','Linear equations','Sequences',
    ['Solve 2x + 3 = 11.', '4','5','7'],
    ['Solve 5x − 10 = 15.', '5','1','3'],
    ['What follows 3, 6, 9, 12?', '15','16','18'],
    ['What follows 2, 4, 8, 16?', '32','24','30']],
  ['CS 101','Computing','Binary numbers','Data structures',
    ['What is binary 101 in decimal?', '5','3','6'],
    ['Which binary number represents decimal 8?', '1000','111','1001'],
    ['Which structure is first in, first out?', 'Queue','Stack','Set'],
    ['Which operation removes the top item of a stack?', 'Pop','Push','Peek']],
  ['ENG 101','English','Parts of speech','Vocabulary',
    ['Which word is a verb in “Birds fly south”?', 'fly','Birds','south'],
    ['Which word describes the book in “a heavy book”?', 'heavy','a','book'],
    ['Which word means the opposite of ancient?', 'Modern','Old','Historic'],
    ['Which word means almost the same as rapid?', 'Swift','Quiet','Late']],
  ['PHY 101','Physics','Motion','Forces',
    ['How fast is 60 m in 10 s on average?', '6 m/s','10 m/s','60 m/s'],
    ['At 4 m/s, how far do you travel in 3 s?', '12 m','7 m','1 m'],
    ['Which unit measures force?', 'Newton','Watt','Joule'],
    ['What net force accelerates 2 kg at 3 m/s²?', '6 N','5 N','3 N']],
  ['BIO 101','Biology','Cells','Plants',
    ['What surrounds every living cell?', 'Cell membrane','Cell wall','Shell'],
    ['Which structure makes proteins?', 'Ribosome','Vacuole','Cell wall'],
    ['Which pigment makes most leaves green?', 'Chlorophyll','Melanin','Hemoglobin'],
    ['Which gas do plants take in for photosynthesis?', 'Carbon dioxide','Helium','Oxygen']],
  ['CHM 101','Chemistry','Elements','Compounds',
    ['Which symbol represents iron?', 'Fe','Ir','In'],
    ['Which element has atomic number 1?', 'Hydrogen','Helium','Oxygen'],
    ['Which formula represents water?', 'H₂O','CO₂','H₂O₂'],
    ['How many atoms are in one CO₂ molecule?', '3','2','1']],
  ['ECO 101','Economics','Markets','Costs',
    ['What is a market with a single seller called?', 'Monopoly','Duopoly','Perfect competition'],
    ['What occurs when quantity demanded exceeds quantity supplied?', 'Shortage','Surplus','Equilibrium'],
    ['Total cost is 100 for 5 units. What is average cost?', '20','50','5'],
    ['Fixed costs are 40 and variable costs are 25. What is total cost?', '65','15','40']],
  ['ART 101','Art','Color','Perspective',
    ['What do blue and yellow make in traditional paint mixing?', 'Green','Orange','Red'],
    ['What do artists call a color mixed with white?', 'Tint','Shade','Hue'],
    ['Where do receding parallel lines appear to meet?', 'Vanishing point','Foreground','Border'],
    ['How many vanishing points define one-point perspective?', 'One','Two','Three']]
];
const drawings = [
  'M10 59 39 6 70 59Z M39 6V59 M10 59 54 32 M34 59V54H39 M21 59Q21 52 16 49 M16 14H28 M22 8V20 M56 9L66 19 M56 19L66 9',
  'M10 6H70V46H10Z M16 12H64V39H16Z M32 46V52H48V46 M12 52H68L74 60H6Z M26 20L33 26 26 32 M39 32H51',
  'M40 17Q24 6 7 10V50Q24 46 40 57Q56 46 73 50V10Q56 6 40 17V57 M14 20Q24 19 33 24 M14 28Q24 27 33 32 M14 36Q24 35 33 40 M47 24Q56 19 66 20 M47 32Q56 27 66 28 M47 40Q56 35 66 36',
  'M40 29a4 4 0 1 0 .1 0 M8 33a32 11 0 1 0 64 0a32 11 0 1 0-64 0 M24 5a32 11 60 1 0 32 56a32 11 60 1 0-32-56 M56 5a32 11 120 1 0-32 56a32 11 120 1 0 32-56',
  'M12 59L60 11M21 50Q6 15 67 6Q65 63 21 50M33 38V23M42 29H54M27 44H44',
  'M30 6H50M34 6V26L13 56Q11 61 18 61H62Q69 61 67 56L46 26V6M24 41Q35 35 43 41T56 41M33 50H35M45 53H47',
  'M9 6V58H73M16 49V36H26V49ZM35 49V28H45V49ZM54 49V21H64V49ZM17 27L36 15L44 18L65 5H55M65 5V14',
  'M43 6C5 4 1 50 30 58C52 64 34 42 53 42C78 43 73 9 43 6ZM23 28a4 4 0 1 0 .1 0M36 16a4 4 0 1 0 .1 0M54 19a4 4 0 1 0 .1 0M22 42a4 4 0 1 0 .1 0'
];
let subject=0, paper=0, stage, questions=[], answers=[], index=0;
const sub=()=>subjects[subject];
const name=()=>practice ? ['Mixed review','Topic drill'][paper] : sub()[2+paper];
$('app').textContent=practice?'Practice exams':'Assessments';
$('theme').onclick=()=> {
  const dark=document.body.classList.toggle('dark');
  $('theme').textContent=dark?'☀ Light mode':'☾ Dark mode';
};
$('zoom').onclick=()=>{
  const wide=document.querySelector('main').classList.toggle('large');
  $('zoom').textContent=wide?'❐':'□';
  $('zoom').ariaLabel=wide?'Restore':'Maximize';
};
function draw(next,html){
  stage=next;
  $('back').hidden=next==='home'||next==='quiz'||next==='results';
  scene.innerHTML=html;
  scene.scrollTop=0;
  scene.focus({preventScroll:true});
}
function rows(){
  return [0,1].map(i=>`<button class="row" data-paper="${i}">${practice?['Mixed review','Topic drill'][i]:sub()[2+i]}<span>${practice?['4 available','Choose a topic'][i]:'2 questions'} →</span></button>`).join('');
}
function home(){
  const files=subjects.map(([code,title],i)=>`<button class="folder" data-sub="${i}" data-code="${code}"><span class="sticker"><svg aria-hidden="true" viewBox="0 0 80 66"><path d="${drawings[i]}"/></svg><strong>${title}</strong><small>2 papers</small></span></button>`).join('');
  const tabs=subjects.map(([,title],i)=>`<button data-sub="${i}" aria-pressed="${i===subject}">${title}</button>`).join('');
  draw('home',`<div class="home"><div class="plaque"><small>First year · Sample collection</small><h1>${practice?'Practice card box':'Examination papers'}</h1></div>
    ${practice?`<div class="box"><div class="tabs">${tabs}</div><div class="tray"><div class="card"><small>${sub()[0]} / 02 sets</small><h2>${sub()[1]}</h2>${rows()}</div></div><div class="front"><small>Practice exams</small></div></div>`
    :`<div class="files">${files}</div>`}</div>`);
}
function sheet(title,html){
  return `<article class="sheet"><small>${sub()[0]} · ${sub()[1]} / ${practice?'Practice':'Assessment'}</small><h1>${title}</h1>${html}</article>`;
}
function folder(){
  if(practice) return home();
  draw('folder',sheet('Choose a paper',rows()));
}
function setup(){
  draw('setup',sheet(name(),practice?`<div class="options"><div><strong>Include topics</strong>
    ${[0,1].map(i=>`<label><input type="${paper?'radio':'checkbox'}" name="topic" value="${i}" ${!paper||!i?'checked':''}>${sub()[2+i]}</label>`).join('')}</div>
    <div class="slip"><small>Request slip</small><label>Questions <input id="count" type="number" min="1" max="4" value="2"></label><p role="status" id="status"></p></div></div>`
    :'<p>2 questions · 1 point each · 75% to pass</p><p>Choose one answer per question. You can review your answers before submitting. Your score appears after submission.</p>') .replace('</article>',`<button class="action" id="begin">Start ${practice?'practice':'assessment'} →</button></article>`));
  function refresh(){
    if(practice){
      const pool=[...scene.querySelectorAll('input:checked')].flatMap(el=>sub().slice(4+2*el.value,6+2*el.value));
      const count=$('count').valueAsNumber;
      const ok=Number.isInteger(count)&&count>0&&count<=pool.length;
      $('status').textContent=pool.length+' available.'+(ok?'':pool.length?' Choose 1–'+pool.length+' or add a topic.':' Select a topic.');
      $('begin').disabled=!ok;
      questions=pool;
    }else questions=sub().slice(4+paper*2,6+paper*2);
  }
  scene.querySelector('.sheet').oninput=refresh;
  refresh();
  $('begin').onclick=()=>{
    if(practice){
      for(let i=questions.length-1;i>0;i--){
        const j=Math.floor(Math.random()*(i+1));
        [questions[i],questions[j]]=[questions[j],questions[i]];
      }
      questions=questions.slice(0,$('count').valueAsNumber);
    }
    index=0; answers=[]; quiz();
  };
}
function quiz(){
  const q=questions[index];
  const order=[1,2,3].map(n=>1+(n+index+subject)%3);
  draw('quiz',sheet(name(),`<small>Question ${index+1} of ${questions.length}</small><h2>${q[0]}</h2>
  <div>${order.map(i=>`<label class="choice"><input type="radio" name="answer" value="${i}" ${answers[index]===i?'checked':''}>${q[i]}</label>`).join('')}</div>
  <div style="display:flex;justify-content:space-between"><button id="prev">${index?'← Previous':'Exit demo'}</button><button class="action" id="next" ${answers[index]?'':'disabled'}>${index+1===questions.length?'Submit':'Next →'}</button></div>`));
  scene.querySelector('.sheet').onchange=e=>{answers[index]=Number(e.target.value);$('next').disabled=false};
  $('prev').onclick=()=>{if(index){index--;quiz()}else home()};
  $('next').onclick=()=>{if(++index<questions.length) quiz();else results()};
}
function results(){
  const score=answers.filter(a=>a===1).length;
  draw('results',sheet('Marked paper',`<div class="stamp">${score} / ${questions.length} · ${score/questions.length>=.75?'Passed':'Review'}</div>
    ${questions.map((q,i)=>`<p><b>${i+1}. ${q[0]}</b><br>${answers[i]===1?'✓ Correct': 'Your answer was '+q[answers[i]]+'. Correct answer'} — ${q[1]}</p>`).join('')}
    <button class="action" id="done">Return to ${practice?'card box':'desk'}</button>`));
  $('done').onclick=home;
}
$('back').onclick=()=>stage==='setup'?folder():home();
scene.onclick=e=>{
  const button=e.target.closest('button');
  if(!button)return;
  if(button.dataset.sub!==undefined){
    subject=Number(button.dataset.sub);
    folder();
    if(practice)scene.querySelector('[aria-pressed=true]').focus();
  }
  if(button.dataset.paper!==undefined){paper=Number(button.dataset.paper);setup()}
};
home();
