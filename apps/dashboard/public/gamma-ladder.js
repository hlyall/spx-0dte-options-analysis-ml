/* Display-only ladder. OI is unsigned; gamma uses an assumed call+/put− sign. */
const finite=Number.isFinite;
const stamp=value=>typeof value==='string'&&finite(Date.parse(value))?Date.parse(value):NaN;
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function buildLadder({chain=[],spot,spotTime,cutoffIso,date,mode='gamma'}={}) {
 mode=mode==='oi'?'oi':'gamma';
 const cutoff=stamp(cutoffIso),anchorTime=stamp(spotTime);
 const anchor=finite(spot)&&spot>0&&anchorTime<=cutoff&&cutoff-anchorTime<=120000?spot:null;
 const contracts=chain.filter(q=>q.expiration===date&&finite(q.strike)&&q.strike>0&&['CALL','PUT'].includes(q.right));
 const strikes=[...new Set(contracts.map(q=>q.strike))].sort((a,b)=>a-b);
 const centre=anchor===null?strikes[Math.floor(strikes.length/2)]:Math.round(anchor/25)*25;
 const selected=strikes.sort((a,b)=>Math.abs(a-centre)-Math.abs(b-centre)||a-b).slice(0,21).sort((a,b)=>b-a);
 function leg(strike,right){
  const matches=contracts.filter(q=>q.strike===strike&&q.right===right);
  if(matches.length!==1)return null;
  const q=matches[0],oiTime=stamp(q.openInterestTimestamp||q.openInterestAsOf),quoteTime=stamp(q.timestamp),greekTime=q.greeksTimestamp?stamp(q.greeksTimestamp):quoteTime;
  if(!finite(cutoff)||!finite(q.openInterest)||q.openInterest<0||!finite(oiTime)||oiTime>cutoff||!finite(quoteTime)||quoteTime>cutoff)return null;
  if(mode==='oi')return q.openInterest;
  if(anchor===null||cutoff-quoteTime>120000||!finite(greekTime)||greekTime>cutoff||Math.abs(greekTime-quoteTime)>60000||!finite(q.gamma)||q.gamma<0)return null;
  const value=q.gamma*q.openInterest*100*anchor*anchor*.01;
  return finite(value)?value*(right==='PUT'?-1:1):null;
 }
 const rows=selected.map(strike=>{const call=leg(strike,'CALL'),put=leg(strike,'PUT');return {strike,call,put,net:finite(call)&&finite(put)?call+put:null};});
 return {mode,rows,spot:anchor,cutoffIso,complete:rows.filter(r=>finite(r.net)).length};
}
const format=value=>!finite(value)?'—':value.toLocaleString('en-US',{notation:Math.abs(value)>=10000?'compact':'standard',maximumFractionDigits:1});
const price=value=>!finite(value)?'—':value.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});

/** Summarize only complete displayed pairs; omitted contracts can change the sign. */
export function ladderSummary(view={}) {
 const mode=view.mode==='oi'?'oi':'gamma',rows=Array.isArray(view.rows)?view.rows:[];
 const included=rows.filter(row=>finite(row.call)&&finite(row.put)&&finite(row.net));
 const total=rows.length,complete=included.length,partial=complete<total;
 const sum=included.reduce((value,row)=>value+row.net,0);
 const value=complete&&finite(sum)?sum:null;
 const sign=value===null?'unknown':mode==='oi'?'unsigned':value>0?'positive':value<0?'negative':'balanced';
 const label=mode==='oi'?'Displayed-window total OI':'Displayed-window net gamma proxy';
 const interpretation=value===null?'No complete eligible strike pairs; the combined value is unavailable.'
  :mode==='oi'?'Unsigned contract inventory; it does not establish buyer direction or dealer gamma.'
   :sign==='positive'?'Positive proxy: potential dampening under the assumed dealer sign; not a price forecast.'
    :sign==='negative'?'Negative proxy: potential amplification under the assumed dealer sign; not a price forecast.'
     :'Balanced proxy: included call and put exposure offsets; this does not establish a quiet market.';
 const coverage=`${complete}/${total} displayed strike pairs eligible · observed window only; full-chain coverage unverified.`;
 return {mode,value,sign,label,interpretation,complete,total,partial,coverage};
}
export function ladderMarkup(view){
 const {rows,mode}=view,oi=mode==='oi',units=oi?'contracts':'$ / 1% SPX move';
 if(!rows.length)return '<div class="empty">No eligible same-expiry option chain. Select Synthetic demo to explore the ladder.</div>';
 const summary=ladderSummary(view),signedValue=summary.value===null?'—':`${!oi&&summary.value>0?'+':''}${format(summary.value)}`;
 const max=Math.max(1,...rows.flatMap(r=>[r.call,r.put,r.net]).filter(finite).map(Math.abs));
 const cell=value=>`<td class="ladder-cell" style="background:${!finite(value)?'var(--input)':`color-mix(in srgb, ${oi?'var(--gold)':value<0?'var(--red)':'var(--cyan)'} ${Math.round(12+48*Math.sqrt(Math.abs(value)/max))}%, var(--panel))`}" title="${finite(value)?esc(value+' '+units):'Missing, duplicate or ineligible input'}">${format(value)}</td>`;
 const nearest=view.spot===null?null:rows.reduce((best,r)=>Math.abs(r.strike-view.spot)<Math.abs(best.strike-view.spot)?r:best).strike;
 return `<div class="ladder-summary ${summary.sign}"><div><span class="ladder-summary-label">${summary.label}</span><strong class="ladder-summary-value">${signedValue} <small>${units}</small></strong></div><span class="ladder-spot-price">${view.spot===null?'SPX anchor unavailable':`SPX ${price(view.spot)}`}</span><p class="ladder-summary-note">${summary.interpretation}${summary.partial?' Ineligible pairs are omitted; their exposure could change this reading.':''}</p></div><p class="quiet">${summary.coverage}</p><div class="table-scroll ladder-scroll"><table aria-label="${oi?'Open interest':'Gamma proxy'} ladder by descending strike"><thead><tr><th>Strike</th><th>${oi?'Call OI':'Call +'}</th><th>${oi?'Total OI':'Net proxy'}</th><th>${oi?'Put OI':'Put −'}</th></tr></thead><tbody>${rows.map(r=>`<tr class="${r.strike===nearest?'ladder-spot':''}"><td>${price(r.strike)}${r.strike===nearest?' ◂ SPX':''}</td>${cell(r.call)}${cell(r.net)}${cell(r.put)}</tr>`).join('')}</tbody></table></div><p class="footnote">${oi?'Unsigned open interest; not buyer direction.':'Call-positive / put-negative gamma × OI × 100 × SPX² × 1%. This is an assumed exposure proxy, not observed dealer inventory.'} Up to 21 nearest strikes; shaded cells scale within this view. — means unknown, never zero. Snapshot cutoff: ${esc(view.cutoffIso||'unavailable')}.</p>`;
}
