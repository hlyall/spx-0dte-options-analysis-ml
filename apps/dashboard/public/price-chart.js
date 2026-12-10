/* Display-only candles. Source minute bars and analytical clocks stay unchanged. */
const finite = Number.isFinite;
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const number = value => value.toLocaleString('en-US', {minimumFractionDigits:2, maximumFractionDigits:2});
const eastern = new Intl.DateTimeFormat('en-CA', {
  timeZone:'America/New_York', year:'numeric', month:'2-digit', day:'2-digit',
  hour:'2-digit', minute:'2-digit', second:'2-digit', hourCycle:'h23',
});
const time = minute => `${String(Math.floor(minute / 60)).padStart(2,'0')}:${String(minute % 60).padStart(2,'0')}`;

/** Naive provider timestamps are Eastern; explicit offsets describe instants. */
function observationTime(value) {
  if (typeof value !== 'string') return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,3}))?(Z|[+-]\d{2}:\d{2})?$/.exec(value);
  if (!match) return null;
  const [year,month,day,hour,minute,second] = match.slice(1,7).map(Number);
  const check = new Date(Date.UTC(year,month-1,day));
  if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month-1 || check.getUTCDate() !== day || hour > 23 || minute > 59 || second > 59) return null;
  let date = `${match[1]}-${match[2]}-${match[3]}`, h=hour, m=minute, s=second;
  if (match[8]) {
    const instant = Date.parse(value);
    if (!finite(instant)) return null;
    const parts = Object.fromEntries(eastern.formatToParts(instant).map(part=>[part.type,part.value]));
    date = `${parts.year}-${parts.month}-${parts.day}`; h=Number(parts.hour); m=Number(parts.minute); s=Number(parts.second);
  }
  const milliseconds=Number((match[7] || '').padEnd(3,'0'));
  return {date, minute:h*60+m, second:s, milliseconds, key:`${date}T${time(h*60+m)}:${String(s).padStart(2,'0')}.${String(milliseconds).padStart(3,'0')}`};
}
function validOHLC(row) {
  return [row?.open,row?.high,row?.low,row?.close].every(value=>finite(value)&&value>0) &&
    row.low <= Math.min(row.open,row.close) && row.high >= Math.max(row.open,row.close) && row.low <= row.high &&
    row.source_valid !== false && row.identity_valid !== false;
}
function eligibleRows(rows, options={}) {
  const {date,cutoffMinute,cutoffIso,sessionOpen=570,sessionClose=960}=options;
  if (!Array.isArray(rows) || !Number.isInteger(sessionOpen) || !Number.isInteger(sessionClose) || sessionOpen<0 || sessionClose>1440 || sessionClose<=sessionOpen ||
      (cutoffMinute!==undefined && !Number.isInteger(cutoffMinute)) || (date!==undefined && !/^\d{4}-\d{2}-\d{2}$/.test(date))) return [];
  const cutoff = cutoffIso === undefined ? null : observationTime(cutoffIso);
  if (cutoffIso !== undefined && !cutoff) return [];
  return rows.flatMap(row=>{
    const at=observationTime(row?.timestamp);
    if (!at || date!==undefined && at.date!==date || at.minute<sessionOpen || at.minute>=sessionClose ||
        cutoffMinute!==undefined && at.minute>cutoffMinute || cutoff && at.key>cutoff.key) return [];
    return [{row,at,valid:validOHLC(row)&&at.second===0&&at.milliseconds===0}];
  }).sort((a,b)=>a.at.key.localeCompare(b.at.key));
}

/** Only full, unique minute buckets become candles; gaps never get filled. */
export function aggregatePriceBars(rows, interval=5, options={}) {
  if (![1,5].includes(interval)) return [];
  const sessionOpen=options.sessionOpen ?? 570, buckets=new Map();
  for (const item of eligibleRows(rows,options)) {
    const start=sessionOpen+Math.floor((item.at.minute-sessionOpen)/interval)*interval;
    const key=`${item.at.date}:${start}`, bucket=buckets.get(key)||{start,rows:[]};
    bucket.rows.push(item); buckets.set(key,bucket);
  }
  return [...buckets.values()].flatMap(({start,rows:items})=>{
    if (items.length!==interval || items.some((item,i)=>!item.valid || item.at.minute!==start+i)) return [];
    const first=items[0].row,last=items.at(-1).row;
    const volume=items.every(item=>finite(item.row.volume)&&item.row.volume>=0)
      ? items.reduce((sum,item)=>sum+item.row.volume,0) : undefined;
    return [{...first,timestamp:first.timestamp,lastTimestamp:last.timestamp,open:first.open,
      high:Math.max(...items.map(item=>item.row.high)),low:Math.min(...items.map(item=>item.row.low)),close:last.close,
      volume,interval,samples:interval}];
  });
}

/** SVG uses actual cash-minute spacing, so missing buckets remain visible gaps. */
export function priceChartMarkup(rows, options={}) {
  const {interval=5,levels=[],label='SPX'}=options;
  const w=finite(options.width)?Math.max(280,Math.min(4096,options.width)):1000;
  const h=finite(options.height)?Math.max(220,Math.min(900,options.height)):480;
  if (![1,5].includes(interval)) return '<div class="empty">Select a supported one-minute or five-minute chart.</div>';
  const eligible=eligibleRows(rows,options), counts=new Map();
  for (const item of eligible) counts.set(item.at.key,(counts.get(item.at.key)||0)+1);
  const clean=eligible.filter(item=>item.valid&&counts.get(item.at.key)===1);
  const latest=clean.at(-1);
  if (!latest) return '<div class="empty">No eligible completed cash-session minute bars. Source gaps remain unavailable.</div>';
  const selectedDate=options.date ?? latest.at.date;
  const day=clean.filter(item=>item.at.date===selectedDate);
  const last=day.at(-1);
  if (!last) return '<div class="empty">No eligible completed bars for the selected session.</div>';
  // Pass the unfiltered original rows into aggregation: duplicate/invalid
  // observations must invalidate their buckets rather than disappear first.
  const candles=aggregatePriceBars(rows,interval,{...options,date:selectedDate});
  const minimum=Math.min(last.row.close,...candles.map(row=>row.low)),maximum=Math.max(last.row.close,...candles.map(row=>row.high));
  const pad=Math.max((maximum-minimum)*.10,last.row.close*.0001,0.01),lo=minimum-pad,hi=maximum+pad;
  const plot={left:14,right:w-94,top:20,bottom:h-34};
  const open=options.sessionOpen ?? 570;
  const firstBucket=candles.length?observationTime(candles[0].timestamp).minute:open+Math.floor((day[0].at.minute-open)/interval)*interval;
  const lastBucket=open+Math.floor((last.at.minute-open)/interval)*interval;
  const span=Math.max(interval,lastBucket-firstBucket+interval),step=(plot.right-plot.left)*interval/span;
  const x=minute=>plot.left+(minute-firstBucket+interval/2)/span*(plot.right-plot.left);
  const y=value=>plot.bottom-(value-lo)/(hi-lo)*(plot.bottom-plot.top);
  const ink='var(--bg, #03111e)',gold='var(--gold, #efbb55)',muted='var(--muted, #a1b6c5)',border='var(--border, #233e50)';
  const clip=`${String(options.id||'spx-price').replace(/[^a-zA-Z0-9_-]/g,'')}-candles`;
  let grid='';
  for (let i=0;i<5;i++) {
    const value=lo+(hi-lo)*i/4,at=y(value);
    grid+=`<line x1="${plot.left}" x2="${plot.right}" y1="${at}" y2="${at}" stroke="${border}" stroke-width=".7"/><text x="${plot.right+8}" y="${at+4}" fill="${muted}" font-size="11">${number(value)}</text>`;
  }
  const tickCount=w<480?2:w<800?3:5,seen=new Set();
  for (let i=0;i<tickCount;i++) {
    const at=firstBucket+Math.round((lastBucket-firstBucket)*i/Math.max(1,tickCount-1)/interval)*interval;
    if (seen.has(at)) continue;seen.add(at);
    grid+=`<text x="${x(at)}" y="${h-10}" text-anchor="middle" fill="${muted}" font-size="11">${time(at)}</text>`;
  }
  const references=(Array.isArray(levels)?levels:[]).filter(level=>finite(level?.value)&&level.value>0&&level.value>=lo&&level.value<=hi);
  const lines=references.map(level=>`<g><title>${esc(level.name||'Reference')} ${number(level.value)}</title><line x1="${plot.left}" x2="${plot.right}" y1="${y(level.value)}" y2="${y(level.value)}" stroke="${gold}" stroke-dasharray="5 5" opacity=".45"/><text x="${plot.left+5}" y="${y(level.value)-5}" fill="${gold}" font-size="10">${esc(level.name||'Reference')}</text></g>`).join('');
  const bodies=candles.map(row=>{
    const at=observationTime(row.timestamp),cx=x(at.minute),color=row.close>=row.open?'var(--cyan, #39d9ef)':'var(--red, #ff817f)',bw=Math.max(.8,Math.min(20,step*.65));
    return `<g data-price-candle="${esc(row.timestamp)}" fill="${color}" stroke="${color}"><title>${time(at.minute)} ET · completed ${interval}m · Open ${number(row.open)} · High ${number(row.high)} · Low ${number(row.low)} · Close ${number(row.close)} · source ${esc(row.timestamp)} through ${esc(row.lastTimestamp)}</title><line x1="${cx}" x2="${cx}" y1="${y(row.high)}" y2="${y(row.low)}"/><rect x="${cx-bw/2}" y="${y(Math.max(row.open,row.close))}" width="${bw}" height="${Math.max(1,Math.abs(y(row.open)-y(row.close)))}"/></g>`;
  }).join('');
  const currentY=y(last.row.close),badgeY=Math.max(plot.top+12,Math.min(plot.bottom-12,currentY));
  const current=`<g data-current-price="${last.row.close}" aria-label="${esc(label)} latest observed close ${number(last.row.close)} · source ${esc(last.row.timestamp)}"><title>Latest eligible one-minute close · ${time(last.at.minute)} ET · original source ${esc(last.row.timestamp)}</title><line x1="${plot.left}" x2="${plot.right}" y1="${currentY}" y2="${currentY}" stroke="${gold}" stroke-width="1.4" stroke-dasharray="5 4"/><circle cx="${plot.right}" cy="${currentY}" r="3" fill="${gold}" stroke="${ink}"/><path d="M${plot.right},${currentY} H${plot.right+4} V${badgeY}" fill="none" stroke="${gold}" stroke-width="2"/><rect x="${plot.right+4}" y="${badgeY-12}" width="86" height="24" rx="4" fill="${gold}"/><text x="${plot.right+47}" y="${badgeY+4}" text-anchor="middle" fill="${ink}" style="fill:${ink};font-weight:800" font-size="12">${number(last.row.close)}</text></g>`;
  return `<svg class="price-candles" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)} ${interval}-minute candlestick chart; completed candles only. Latest observed close ${number(last.row.close)}, source ${esc(last.row.timestamp)}"><defs><clipPath id="${clip}"><rect x="${plot.left}" y="${plot.top}" width="${plot.right-plot.left}" height="${plot.bottom-plot.top}"/></clipPath></defs>${grid}<g clip-path="url(#${clip})">${lines}${bodies}</g>${!candles.length?`<text x="${(plot.left+plot.right)/2}" y="${h/2}" text-anchor="middle" fill="${muted}" font-size="12">Waiting for a complete ${interval}-minute candle</text>`:''}${current}</svg>`;
}
