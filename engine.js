// BriefReady: deterministic, local-first analysis. Input is data, never code.
export const MAX_REQUEST = 10000;
export const EXAMPLES = [
  {name:'Bakery website', detail:'Clear scope, unclear deadline', text:'Build a modern 4-page website for my bakery with a contact form. Budget ₹20,000. Need it ASAP. I’ll send menu photos.'},
  {name:'Clinic appointment app', detail:'Conflicting dates, privacy gaps', text:'Need an appointment app for our clinic. Patients can book online. Launch in 2 weeks, ideally by next month. Make it secure and affordable.'},
  {name:'Local service portal', detail:'Rich request with handover', text:'Build a booking website for our salon with online booking and payment integration. The budget is INR 35,000. Launch by 15 January 2027. We will provide logos and service photos. It should be user-friendly.'}
];

const rules = [
  ['scope','Project type',/\b(?:\d+[- ]page\s+)?(?:appointment\s+app|booking\s+website|e[- ]?commerce\s+(?:website|store|app)|mobile\s+app(?:lication)?|web\s+app(?:lication)?|website|dashboard|portal|landing\s+page|online\s+store|application|app)\b/gi],
  ['feature','Contact form',/\bcontact\s+form\b/gi],
  ['feature','Online booking',/\b(?:patients\s+can\s+book\s+online|book\s+online|online\s+(?:appointment\s+)?booking|appointment\s+scheduling|booking\s+system)\b/gi],
  ['feature','Payments',/\b(?:online\s+payments?|payment\s+(?:gateway|integration)|checkout|payment\s+processing)\b/gi],
  ['feature','Authentication',/\b(?:user\s+login|sign[- ]?up|authentication|registration\s+form|account\s+creation|login)\b/gi],
  ['feature','Admin dashboard',/\b(?:admin\s+(?:panel|dashboard)|staff\s+dashboard)\b/gi],
  ['feature','Search',/\b(?:search\s+(?:bar|function|feature)|product\s+search|search\s+and\s+filter)\b/gi],
  ['feature','Notifications',/\b(?:email\s+notifications?|push\s+notifications?|sms\s+notifications?|appointment\s+reminders?)\b/gi],
  ['feature','Data export',/\b(?:csv\s+export|pdf\s+export|downloadable\s+reports?|data\s+export)\b/gi],
  ['feature','Catalog',/\b(?:product\s+catalog(?:ue)?|product\s+listings?|shopping\s+cart|service\s+listings?)\b/gi],
  ['feature','Localization',/\b(?:multilingual\s+support|multiple\s+languages|language\s+switcher)\b/gi],
  ['content','Client-supplied content',/\b(?:I(?:’|')ll|we(?:’|')ll|I\s+will|we\s+will|client\s+will|client\s+to)\s+(?:send|provide|supply|share)\s+[^.!?;\n]+/gi],
  ['budget','Stated budget',/(?:₹\s*\d[\d,]*(?:\.\d+)?|\b(?:INR|Rs\.?|USD|EUR|GBP)\s*\d[\d,]*(?:\.\d+)?|\$\s*\d[\d,]*(?:\.\d+)?|\b\d[\d,]*\s*(?:rupees|dollars)\b)/gi],
  ['deadline','Explicit deadline',/\b(?:by\s+\d{1,2}\s+(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)(?:\s+\d{4})?|\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{1,2}\/\d{4})\b/gi],
  ['deadline','Relative deadline',/\b(?:in\s+\d+\s+(?:days?|weeks?|months?)|(?:by\s+)?next\s+(?:week|month|year)|(?:by\s+)?tomorrow|ASAP|as\s+soon\s+as\s+possible|urgent(?:ly)?|soon)\b/gi],
  ['design','Design preference',/\b(?:modern|clean|professional|beautiful|minimalist|user[- ]friendly|easy\s+to\s+use|intuitive|attractive|sleek)\b/gi],
  ['performance','Performance preference',/\b(?:fast|responsive|high[- ]performance|scalable|quick[- ]loading|low[- ]latency)\b/gi],
  ['security','Security preference',/\b(?:secure|safe|privacy[- ]friendly|GDPR[- ]compliant|HIPAA[- ]compliant)\b/gi],
  ['budget','Budget preference',/\b(?:affordable|cheap|low[- ]cost|reasonable\s+budget|budget[- ]friendly)\b/gi],
];
const uncertain = new Set(['Relative deadline','Design preference','Security preference','Budget preference','Performance preference']);
const reason = {scope:'Project type explicitly stated',feature:'Feature explicitly mentioned',content:'Responsibility explicitly mentioned',budget:'Amount stated in the request',deadline:'Date stated in the request',design:'Subjective preference needs examples',security:'Security requirements are not specific',performance:'Performance targets are not specific'};
function quoteMatches(source, regex) {
  return Array.from(source.matchAll(regex), m=>({quote:m[0],start:m.index,end:m.index+m[0].length}));
}
// Inspect nearby clause boundaries, not the whole request. A negative
// or conditional mention is never promoted into a confirmed deliverable.
function qualifier(source, q) {
  const prefix = source.slice(Math.max(0, q.start - 110),q.start);
  const suffix = source.slice(q.end, Math.min(source.length,q.end+100));
  const left=prefix.split(/[.!?;\n]|\b(?:but|however|instead|yet)\b/gi).at(-1);
  const right=suffix.split(/[.!?;\n,]|\b(?:but|however|instead|yet)\b/gi)[0];
  // Direct exclusions and uncertainty. Limit contextual words and do not
  // carry negation over a new clause or contrastive conjunction.
  const direct=left.match(/\b(?:no(?:\s+need\s+for)?|without|not(?:\s+requiring)?|exclude|excluding|omit|skip|avoid|remove|do\s+not\s+(?:need|want|include|require|add)|don't\s+(?:need|want|include|require|add)|doesn't\s+(?:need|want|include|require)|must\s+not\s+(?:include|have|use)|out\s+of\s+scope\s*:?|maybe|might(?:\s+need)?|possibly|optional(?:ly)?|if\s+possible|would\s+like\s+to\s+consider|not\s+sure\s+(?:about|if\s+we\s+need))\s*(?:the|a|an|any|new|existing|additional)?\s*$/i);
  const after=right.match(/^\s*(?:(?:is|are|was|were|will\s+be|should\s+be)\s+)?(?:not\s+(?:needed|required|included|necessary|wanted|in\s+scope)|out\s+of\s+scope|excluded|optional|if\s+possible|not\s+for\s+now|isn't\s+(?:needed|required|necessary)|aren't\s+(?:needed|required|necessary))\b/i);
  // For a short coordinated list, retain its prior qualifier, but stop at
  // clearly positive verbs or a contrasting clause rather than assuming all
  // remaining sentence text is negated.
  const inherited= !direct && left.match(/\b(?:no|without|exclude|excluding|omit|skip|avoid|do\s+not\s+include|don't\s+need|maybe|possibly)\s+([^,;.!?\n]{1,50}?)\s+(?:and|or|nor)\s*$/i);
  const safeInherited=inherited&&!/\b(?:need|want|require|include|add|build|provide)\b/i.test(inherited[1]);
  if(!direct&&!after&&!safeInherited)return null;
  const before=direct||safeInherited&&inherited;
  const start=before?q.start-before[0].length:q.start;
  const end=after?q.end+after[0].length:q.end;
  return {quote:source.slice(start,end),start,end};
}
function makeItem(id,category,label,status,quotes,text,why) {return {id,category,label,status,quotes,text,why};}
function missing(id,category,label,question,priority) {return {...makeItem(id,category,label,'missing',[],label,'Not explicitly stated or recognized in the supplied request'),question,priority};}
function questionFor(item) {
  if(item.category==='deadline')return ['P1','What is the exact launch date, and which timing takes priority?'];
  if(item.category==='budget')return ['P1','What is the maximum budget and does it include hosting, maintenance or taxes?'];
  if(item.category==='security')return ['P1','Which users can access the system, and what data protection and security requirements must be met?'];
  if(item.category==='design')return ['P2','Can you share two design references and describe what you like about them?'];
  if(item.category==='performance')return ['P1','What measurable performance targets and expected traffic should the project meet?'];
  return ['P1', 'Is '+item.text.replace(/[.!?]+$/,'')+' required, optional or out of scope?'];
}
export function analyze(raw) {
  if(typeof raw!=='string')throw new TypeError('Request must be text.');
  if(!raw.trim())throw new Error('Paste a client request to begin.');
  if(raw.length>MAX_REQUEST)throw new Error('Please keep the request under 10,000 characters.');
  const items=[]; let serial=0; const id=()=> 'r'+(++serial);
  for(const [cat,label,regex] of rules){
    for(const q of quoteMatches(raw,regex)) {
      if(items.some(x=>x.category===cat&&x.quotes.some(y=>y.start===q.start&&y.end===q.end)))continue;
      const conditional=qualifier(raw,q);
      const vague=Boolean(conditional)||uncertain.has(label);
      items.push(makeItem(id(),cat,label,vague?'unclear':'confirmed',[conditional||q],q.quote,conditional?'Negative, exclusionary or conditional wording; confirm if this is out of scope':vague?({deadline:'Relative timing; confirm the calendar date',budget:'No concrete budget ceiling',design:'Subjective preference needs examples',security:'Security controls are unspecified',performance:'No measurable performance target or load specified'}[cat]||'Needs clarification'):reason[cat]||'Direct textual evidence'));
    }
  }
  for(const cat of ['budget','deadline']) {
    const candidates=items.filter(i=>i.category===cat && (cat==='deadline'||i.label==='Stated budget'));
    if(candidates.length>1 && new Set(candidates.map(i=>i.text.toLowerCase())).size>1) {
      for(const c of candidates){c.status='unclear';c.why='Multiple different '+cat+' mentions; verify which is authoritative.';}
    }
  }
  const deduplicated=new Map();
  for(const item of items){
    const key=item.category+'|'+item.text.toLowerCase();
    if(!deduplicated.has(key)){deduplicated.set(key,item);continue;}
    const previous=deduplicated.get(key);
    previous.quotes.push(...item.quotes);
    if(previous.status!==item.status){previous.status='unclear';previous.why='Conflicting positive and negative or conditional mentions; clarify scope.';}
  }
  const unique=[...deduplicated.values()];
  const has=(cat)=>unique.some(i=>i.category===cat);
  const web=/\b(?:website|landing page|online store|web app)\b/i.test(raw);
  const clinic=/\b(?:clinic|patients?|medical|healthcare|appointment)\b/i.test(raw);
  const add=(cat,label,q,p='P1')=>unique.push(missing(id(),cat,label,q,p));
  if(!has('scope'))add('scope','Project type and goal','What should be built, and what outcome should it achieve?');
  if(!has('feature'))add('feature','Required features','What minimum features are required for the first release?');
  if(!has('budget'))add('budget','Budget ceiling','What is the maximum approved budget?');
  if(!has('deadline'))add('deadline','Launch date','What is the exact target launch date?');
  if(web && !/\b(?:home\s+page|about\s+page|pages?\s*:\s*|home,\s*about|page names)\b/i.test(raw))add('scope','Page names','Which exact pages or screens must be included?');
  if(unique.some(i=>i.label==='Contact form'&&i.status==='confirmed')&&!/\b(?:send|email|deliver|recipient|inbox)\b[^.!?\n]{0,40}(?:@|enquir|inquir|form|submissions?)/i.test(raw))add('feature','Form destination','Where should the contact form send enquiries?');
  if(!has('content'))add('content','Content and responsibility','Who supplies text, media, logos and approvals?');
  else if(web&&!/\b(?:all\s+content|all\s+text|copywriting)\b/i.test(raw))add('content','Remaining content','Who provides page text, logos and other content beyond the named materials?');
  if(clinic){if(!/\b(?:booking\s+rules|appointment\s+duration|booking\s+slots)\b/i.test(raw))add('feature','Booking rules','What appointment durations, availability and booking limits apply?');if(!/\b(?:staff access|roles|permissions)\b/i.test(raw))add('security','Staff access','Which staff roles may view, edit or cancel appointments?');if(!/\b(?:cancel(?:lation)?\s+policy|rescheduling\s+policy)\b/i.test(raw))add('feature','Cancellation policy','What are the cancellation and rescheduling rules?');if(!/\b(?:patient data|data retention|privacy policy)\b/i.test(raw))add('security','Patient data and privacy','What patient data is necessary, and what privacy and retention constraints apply?');}
  if(!/\b(?:acceptance\s+criteria|accepted\s+when|approval\s+criteria|success\s+criteria)\b/i.test(raw))add('acceptance','Acceptance criteria','What must be demonstrated for the client to accept the finished work?','P2');
  if(!has('design'))add('design','Design references','Are there design examples or branding guidelines to follow?','P2');
  if(has('budget')&&!unique.some(i=>i.category==='budget'&&i.status==='confirmed')&&!unique.some(i=>i.category==='budget'&&i.status==='missing'))add('budget','Budget ceiling','What is the maximum approved budget?');
  for(const i of unique)if(i.status!=='missing'&&!i.quotes.every(q=>raw.slice(q.start,q.end)===q.quote)){i.status='missing';i.quotes=[];i.why='Evidence did not verify; clarify before using.';}
  const questions=[];const asked=new Set();
  for(const i of unique){
    if(i.status==='confirmed')continue;
    const [priority,text]=i.question?[i.priority,i.question]:questionFor(i);
    if(!asked.has(text)){asked.add(text);questions.push({id:'q'+(questions.length+1),priority,text,requirementId:i.id});}
  }
  questions.sort((a,b)=>a.priority.localeCompare(b.priority));
  const deliverables=unique.filter(i=>i.status==='confirmed'&&['scope','feature'].includes(i.category)).map(i=>({id:i.id,text:i.text,label:i.label}));
  return {source:raw,items:unique,questions,deliverables,engine:'Local evidence rules',summary:unique.filter(i=>i.status==='confirmed').length};
}
// User-confirmed replies are carried separately, never promoted just because
// a client reply was applied. The extraction engine still determines statuses.
export function formatBrief(result, appliedReplies = []) {
  const confirmed=result.items.filter(i=>i.status==='confirmed'), unclear=result.items.filter(i=>i.status==='unclear'), missing=result.items.filter(i=>i.status==='missing');
  const sourceRefs=item=>item.quotes.length?' [source: '+item.quotes.map(q=>'“'+q.quote+'”').join(' / ')+']':'';
  const lines=['PROJECT BRIEF — DRAFT (review before sharing)','',
    'CONFIRMED DELIVERABLES', ...result.deliverables.map(i=>'- [ ] '+i.text), ...(result.deliverables.length?[]:['- No confirmed deliverables detected; discuss scope.']),
    '', 'CONFIRMED REQUIREMENTS', ...confirmed.map(i=>'- '+i.label+': '+i.text+sourceRefs(i)),
    '', 'NEEDS CLARIFICATION', ...unclear.map(i=>'- '+i.label+': '+i.text+' ('+i.why+')'+sourceRefs(i)),
    '', 'MISSING DECISIONS', ...missing.map(i=>'- '+i.label)];
  if(appliedReplies.length) {
    lines.push('', 'CLIENT-CONFIRMED CLARIFICATIONS (recorded by reviewer)',
      'These replies are separately recorded as supplied. They do not automatically resolve a detected gap or become agreed deliverables.');
    for(const reply of appliedReplies)lines.push('- Question: '+reply.question,'  Reply: '+reply.text);
  }
  lines.push('', 'PRIORITY CLIENT QUESTIONS (review remaining ambiguities)',
    ...result.questions.map(q=>'- '+q.priority+' '+q.text+(appliedReplies.some(a=>a.question===q.text)?' [previous reply recorded; review whether this remains unresolved]':'')),
    '', 'Automated evidence-based analysis. Review interpretation and scope before sharing.');
  return lines.join('\n');
}
export function validateEvidence(result) {return result.items.every(i=>i.status==='missing'?i.quotes.length===0:i.quotes.length>0&&i.quotes.every(q=>result.source.slice(q.start,q.end)===q.quote));}
