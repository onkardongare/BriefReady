import {test} from 'node:test';
import assert from 'node:assert/strict';
import {analyze,formatBrief,validateEvidence,EXAMPLES,MAX_REQUEST} from '../engine.js';
test('bakery: supported facts, ambiguous date and missing delivery details',()=>{let r=analyze(EXAMPLES[0].text);let confirmed=r.items.filter(i=>i.status==='confirmed').map(i=>i.text);for(let v of ['4-page website','contact form','₹20,000','I’ll send menu photos'])assert.ok(confirmed.includes(v),v);assert.ok(r.items.some(i=>i.text==='ASAP'&&i.status==='unclear'));assert.ok(r.items.some(i=>i.label==='Form destination'&&i.status==='missing'));assert.ok(r.items.some(i=>i.label==='Page names'&&i.status==='missing'));assert.equal(r.deliverables.length,2);assert.ok(validateEvidence(r));});
test('clinic: exact evidence and conflicting relative dates',()=>{let r=analyze(EXAMPLES[1].text);for(let value of ['in 2 weeks','by next month','secure','affordable'])assert.ok(r.items.some(x=>x.text===value&&x.status==='unclear'),value);for(let label of ['Patient data and privacy','Cancellation policy','Booking rules','Budget ceiling','Staff access'])assert.ok(r.items.some(x=>x.label===label&&x.status==='missing'),label);assert.ok(validateEvidence(r));});
test('date and budget can be confirmed when exact and non-conflicting',()=>{let r=analyze(EXAMPLES[2].text);assert.ok(r.items.some(i=>i.text==='by 15 January 2027'&&i.status==='confirmed'));assert.ok(r.items.some(i=>i.text==='INR 35,000'&&i.status==='confirmed'));assert.ok(validateEvidence(r));});
test('negation and uncertainty are not confirmed',()=>{let r=analyze('Need a website without payment integration. Maybe online booking.');assert.ok(r.items.some(i=>i.text==='payment integration'&&i.status==='unclear'));assert.ok(r.items.some(i=>i.text==='online booking'&&i.status==='unclear'));assert.ok(!r.deliverables.some(i=>i.text==='payment integration'));});
test('multiple budgets are downgraded',()=>{let r=analyze('Website. Budget ₹20,000 or ₹25,000.');assert.equal(r.items.filter(i=>i.category==='budget'&&i.status==='unclear').length,2);});
test('empty, whitespace and huge requests rejected',()=>{assert.throws(()=>analyze('  '));assert.throws(()=>analyze('x'.repeat(MAX_REQUEST+1)));assert.throws(()=>analyze(null));});
test('preserve exact whitespace and source offsets; treats markup as data',()=>{let s='  Need a website. <script>alert(1)</script>\n Budget ₹1,000.  ';let r=analyze(s);assert.equal(r.source,s);assert.ok(validateEvidence(r));assert.ok(formatBrief(r).includes('₹1,000'));});
test('questions unique and prioritized; only work goes to checklist',()=>{let r=analyze(EXAMPLES[0].text);assert.equal(new Set(r.questions.map(x=>x.text)).size,r.questions.length);assert.deepEqual(r.questions.map(x=>x.priority),r.questions.map(x=>x.priority).sort());assert.ok(!r.deliverables.some(i=>i.text.includes('₹')));});
test('manual review support for requests with no recognized features',()=>{let r=analyze('Something different please');assert.ok(r.items.some(x=>x.label==='Project type and goal'&&x.status==='missing'));assert.equal(r.deliverables.length,0);assert.ok(validateEvidence(r));});
test('reviewed live request: no payment gateway is excluded and fast is subjective',()=>{
 const r=analyze('We need a website with a contact form and online booking. Budget INR 35,000. No payment gateway. It should be fast.');
 for(const v of ['website','contact form','online booking'])assert.ok(r.deliverables.some(i=>i.text===v),v);
 const payment=r.items.find(i=>i.text==='payment gateway');
 assert.equal(payment.status,'unclear');assert.equal(payment.quotes[0].quote,'No payment gateway');
 assert.ok(!r.deliverables.some(i=>i.text==='payment gateway'));
 assert.ok(r.items.some(i=>i.text==='fast'&&i.category==='performance'&&i.status==='unclear'));
 assert.ok(r.items.some(i=>i.text==='INR 35,000'&&i.status==='confirmed'));
 assert.ok(validateEvidence(r));
});
test('direct and post-match exclusions preserve exact qualifier evidence',()=>{
 for(const s of ['Exclude payment gateway.','Payment gateway is not needed.','Payment gateway out of scope.','Payment gateway isn\'t required.','Do not include payment gateway.','No need for a payment gateway.','Without payment gateway.']){
   const r=analyze(s);const item=r.items.find(i=>i.label==='Payments');
   assert.equal(item.status,'unclear',s);assert.equal(item.quotes[0].quote.toLowerCase(),s.slice(0,-1).toLowerCase(),s);
   assert.ok(!r.deliverables.some(i=>i.label==='Payments'),s);assert.ok(validateEvidence(r));
 }
});
test('negation does not leak across prior sentence or contrastive clause',()=>{
 for(const s of ['No payment gateway. We need a contact form.','No payment gateway, but contact form is required.','We need a website without payment gateway; add online booking.']){
   const r=analyze(s);assert.ok(r.items.some(i=>i.label==='Payments'&&i.status==='unclear'),s);
   assert.ok(r.deliverables.some(i=>i.label==='Contact form'||i.label==='Online booking'),s);
 }
});
test('coordinated negative lists and contradictory same-item repeats are not confirmed',()=>{
 const r=analyze('No payment gateway or online booking. Contact form needed. Payment gateway needed.');
 assert.ok(r.items.some(i=>i.label==='Payments'&&i.status==='unclear'&&i.quotes.length===2));
 assert.ok(r.items.some(i=>i.label==='Online booking'&&i.status==='unclear'));
 assert.ok(r.deliverables.some(i=>i.label==='Contact form'));
 assert.ok(!r.deliverables.some(i=>i.label==='Payments'||i.label==='Online booking'));
 assert.ok(validateEvidence(r));
});
test('FastAPI is not a subjective fast requirement',()=>{
 assert.ok(!analyze('Build a website using FastAPI.').items.some(i=>i.category==='performance'));
});

test('applied client reply remains visible in the brief even if the engine cannot interpret it',()=>{
 const original='Need a website. Budget INR 20,000.';
 const answer={question:'What must be demonstrated for the client to accept the finished work?',text:'Our owner will inspect the final site in person on Tuesday.'};
 const r=analyze(original+'\n\n'+answer.text);
 const draft=formatBrief(r,[answer]);
 assert.ok(draft.includes('CLIENT-CONFIRMED CLARIFICATIONS (recorded by reviewer)'));
 assert.ok(draft.includes('Reply: '+answer.text));
 assert.ok(draft.includes('do not automatically resolve a detected gap'));
 assert.ok(!r.deliverables.some(x=>x.text.includes(answer.text)));
 assert.ok(draft.includes('previous reply recorded; review whether this remains unresolved'));
});
test('edited or withdrawn replies do not appear as recorded client evidence unless explicitly included',()=>{
 const r=analyze('Need a website.');
 const original=formatBrief(r,[]);
 assert.ok(!original.includes('CLIENT-CONFIRMED CLARIFICATIONS'));
 assert.ok(!original.includes('Some withdrawn client answer'));
});
test('brief preserves exact evidence for unclear and conflicting negative mentions',()=>{
 const r=analyze('A payment gateway is required. No payment gateway.');
 const draft=formatBrief(r);
 assert.ok(draft.includes('“payment gateway”'));
 assert.ok(draft.includes('“No payment gateway”'));
 assert.ok(!r.deliverables.some(i=>i.label==='Payments'));
});
