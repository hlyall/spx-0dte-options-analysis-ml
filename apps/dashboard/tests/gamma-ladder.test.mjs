import test from 'node:test';
import assert from 'node:assert/strict';
import {buildLadder,ladderMarkup,ladderSummary} from '../public/gamma-ladder.js';
const cutoffIso='2026-10-01T14:30:00Z',date='2026-10-01';
const q=right=>({strike:5200,right,expiration:date,timestamp:cutoffIso,openInterestAsOf:'2026-09-30T21:00:00Z',openInterest:100,gamma:.01});
const input={chain:[q('CALL'),q('PUT')],spot:5200,spotTime:cutoffIso,cutoffIso,date};
test('gamma signs, units and complete pairs',()=>{const v=buildLadder(input);assert.equal(v.rows[0].call,.01*100*100*5200**2*.01);assert.equal(v.rows[0].put,-v.rows[0].call);assert.equal(v.rows[0].net,0);assert.equal(v.complete,1);});
test('OI remains available without gamma or cash anchor',()=>{const v=buildLadder({...input,spot:null,mode:'oi',chain:input.chain.map(q=>({...q,gamma:undefined}))});assert.equal(v.rows[0].net,200);assert.equal(v.spot,null);});
test('missing or duplicate legs do not invent combined values',()=>{for(const chain of [[q('CALL')],[q('CALL'),q('CALL'),q('PUT')]]){const v=buildLadder({...input,chain});assert.equal(v.rows[0].net,null);assert.match(ladderMarkup(v),/—/);}});
test('future OI and stale or future Greeks are withheld',()=>{for(const patch of [{openInterestAsOf:'2026-10-02T00:00:00Z'},{timestamp:'2026-10-01T14:20:00Z'},{greeksTimestamp:'2026-10-01T14:31:00Z'}]){assert.equal(buildLadder({...input,chain:[{...q('CALL'),...patch},q('PUT')]}).rows[0].call,null);}assert.equal(buildLadder({...input,spotTime:'2026-10-01T14:20:00Z'}).rows[0].call,null);});
test('descending viewport is limited to 21 strikes and has only gamma and OI',()=>{const chain=Array.from({length:40},(_,i)=>({...q('CALL'),strike:5100+i*5}));const v=buildLadder({...input,chain});assert.equal(v.rows.length,21);assert.ok(v.rows.every((r,i)=>!i||r.strike<v.rows[i-1].strike));assert.equal(buildLadder({...input,mode:'vanna'}).mode,'gamma');});

test('summary distinguishes missing combined exposure from an observed zero',()=>{
 const missing=ladderSummary(buildLadder({...input,chain:[q('CALL')]}));
 assert.equal(missing.value,null);assert.equal(missing.sign,'unknown');assert.equal(missing.complete,0);assert.equal(missing.partial,true);
 const balanced=ladderSummary(buildLadder(input));
 assert.equal(balanced.value,0);assert.equal(balanced.sign,'balanced');assert.equal(balanced.partial,false);
 assert.match(balanced.interpretation,/does not establish a quiet market/);
});
test('summary signs follow eligible complete-pair exposure and disclose their assumption',()=>{
 for(const [callOi,putOi,sign,description] of [[200,100,'positive','dampening'],[100,200,'negative','amplification']]){
  const view=buildLadder({...input,chain:[{...q('CALL'),openInterest:callOi},{...q('PUT'),openInterest:putOi}]});
  const summary=ladderSummary(view);
  assert.equal(summary.value,view.rows[0].net);assert.equal(summary.sign,sign);
  assert.match(summary.interpretation,new RegExp(description));assert.match(summary.interpretation,/assumed dealer sign/);
  assert.match(summary.coverage,/displayed strike pairs eligible/);assert.match(summary.coverage,/full-chain coverage unverified/);
 }
});
test('partial summary excludes a known one-sided leg and warns omitted pairs could change the reading',()=>{
 const view=buildLadder({...input,chain:[q('CALL'),q('PUT'),{...q('CALL'),strike:5205,openInterest:1000000}]});
 const summary=ladderSummary(view);
 assert.equal(summary.value,0);assert.equal(summary.complete,1);assert.equal(summary.total,2);assert.equal(summary.partial,true);
 assert.match(ladderMarkup(view),/Ineligible pairs are omitted; their exposure could change this reading/);
 assert.equal(ladderSummary({rows:[{call:100,put:null,net:0}]}).value,null,'a fabricated combined zero cannot qualify without both legs');
});
test('OI summary remains unsigned even with zero inventory and no gamma anchor',()=>{
 for(const openInterest of [0,100]){
  const view=buildLadder({...input,spot:null,mode:'oi',chain:input.chain.map(row=>({...row,openInterest,gamma:null}))});
  const summary=ladderSummary(view);
  assert.equal(summary.value,2*openInterest);assert.equal(summary.sign,'unsigned');assert.equal(summary.mode,'oi');
  assert.doesNotMatch(summary.interpretation,/dampening|amplification/);assert.match(summary.interpretation,/does not establish buyer direction/);
 }
});
test('summary covers only the selected window rather than pretending to include the full chain',()=>{
 const chain=Array.from({length:40},(_,i)=>['CALL','PUT'].map(right=>({...q(right),strike:5100+i*5,openInterest:right==='CALL'?200:100}))).flat();
 const view=buildLadder({...input,chain}),summary=ladderSummary(view);
 assert.equal(summary.total,21);assert.equal(summary.complete,21);
 assert.equal(summary.value,view.rows.reduce((sum,row)=>sum+row.net,0));
 assert.match(summary.coverage,/observed window only/);assert.match(ladderMarkup(view),/Displayed-window net gamma proxy/);
});
test('spot and strike labels retain full price units while source text remains escaped',()=>{
 const view=buildLadder({...input,spot:10520.12,chain:['CALL','PUT'].map(right=>({...q(right),strike:10520}))});
 const markup=ladderMarkup({...view,cutoffIso:'<img src=x onerror=alert(1)>'});
 assert.match(markup,/SPX 10,520\.12/);assert.match(markup,/10,520\.00/);
 assert.doesNotMatch(markup,/<img/);assert.match(markup,/&lt;img/);
});
test('nonfinite aggregate cannot turn into a positive or negative summary',()=>{
 const summary=ladderSummary({rows:[{call:1e308,put:0,net:1e308},{call:1e308,put:0,net:1e308}]});
 assert.equal(summary.value,null);assert.equal(summary.sign,'unknown');
});
