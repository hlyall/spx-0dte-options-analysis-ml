import test from 'node:test';
import assert from 'node:assert/strict';
import {aggregatePriceBars,priceChartMarkup} from '../public/price-chart.js';

const row=(minute,patch={})=>({timestamp:`2026-10-01T09:${String(minute).padStart(2,'0')}:00.000`,open:5200+minute,high:5202+minute,low:5199+minute,close:5201+minute,volume:minute,...patch});
const bars=Array.from({length:10},(_,i)=>row(30+i));

test('five-minute candles preserve OHLC units and original source timestamps',()=>{
  const saved=structuredClone(bars),out=aggregatePriceBars(bars);
  assert.equal(out.length,2);
  assert.equal(out[0].timestamp,bars[0].timestamp);
  assert.equal(out[0].lastTimestamp,bars[4].timestamp);
  assert.deepEqual([out[0].open,out[0].high,out[0].low,out[0].close,out[0].volume],[5230,5236,5229,5235,160]);
  assert.deepEqual(bars,saved,'display aggregation must not mutate source bars');
});
test('missing, duplicate, invalid and partial minute buckets never become candles',()=>{
  for(const input of [bars.filter((_,i)=>i!==2),[...bars,bars[2]],bars.map((b,i)=>i===2?{...b,low:b.high+1}:b),bars.map((b,i)=>i===2?{...b,source_valid:false}:b)]) {
    const out=aggregatePriceBars(input);
    assert.equal(out.length,1);
    assert.equal(out[0].timestamp,bars[5].timestamp);
  }
  assert.equal(aggregatePriceBars(bars.slice(1,5)).length,0);
  assert.equal(aggregatePriceBars(bars.slice(0,4)).length,0);
  assert.equal(aggregatePriceBars(bars,3).length,0);
});
test('cash-open alignment, dates and cutoff prevent crossing sessions or future observations',()=>{
  const out=aggregatePriceBars([...bars,row(29),row(40)],5,{date:'2026-10-01',cutoffMinute:579});
  assert.equal(out.length,2);
  assert.equal(aggregatePriceBars(bars,5,{date:'2026-09-30'}).length,0);
  assert.equal(aggregatePriceBars(bars,5,{cutoffMinute:573}).length,0);
  assert.equal(aggregatePriceBars(bars,5,{cutoffIso:'2026-10-01T13:34:59.999Z'}).length,1);
  assert.equal(aggregatePriceBars(bars,5,{cutoffIso:'bad'}).length,0);
  assert.equal(aggregatePriceBars(bars,5,{sessionOpen:600,sessionClose:570}).length,0);
});
test('Eastern naive, UTC and offset timestamps align in summer and winter independently of host time zone',()=>{
  const summer=bars.slice(0,5).map(b=>({...b,timestamp:b.timestamp.replace('T09:','T13:')+'Z'}));
  const winter=bars.slice(0,5).map(b=>({...b,timestamp:b.timestamp.replace('2026-10-01T09:','2026-12-10T14:')+'Z'}));
  const offset=bars.slice(0,5).map(b=>({...b,timestamp:b.timestamp+'-04:00'}));
  assert.equal(aggregatePriceBars(summer).length,1);
  assert.equal(aggregatePriceBars(winter).length,1);
  assert.equal(aggregatePriceBars(offset).length,1);
  assert.equal(aggregatePriceBars(summer)[0].timestamp,summer[0].timestamp);
  assert.equal(aggregatePriceBars([bars[0],...summer.slice(1)]).length,1);
  assert.equal(aggregatePriceBars([...summer,bars[0]]).length,0,'same instant in different source formats is still a duplicate');
});
test('one-minute view omits invalid minute observations and invalid calendar dates',()=>{
  assert.equal(aggregatePriceBars(bars,1).length,10);
  assert.equal(aggregatePriceBars([row(30,{close:NaN}),row(31,{timestamp:'2026-02-30T09:31:00'}),row(32,{timestamp:'2026-10-01T09:32:01'})],1).length,0);
});
test('latest eligible one-minute marker stays separate from the last full five-minute candle',()=>{
  const input=bars.slice(0,7),html=priceChartMarkup(input,{interval:5,width:350,height:360});
  assert.equal((html.match(/data-price-candle=/g)||[]).length,1);
  assert.match(html,/data-current-price="5237"/);
  assert.match(html,/source 2026-10-01T09:36:00.000/);
  assert.match(html,/viewBox="0 0 350 360"/);
  assert.doesNotMatch(html,/LIVE|forming/i);
  const cutoff=priceChartMarkup(input,{cutoffIso:'2026-10-01T13:34:59.999Z'});
  assert.match(cutoff,/data-current-price="5235"/);
  assert.doesNotMatch(cutoff,/09:36/);
});
test('early-session partial data can show the actual last close without fabricating a candle',()=>{
  const html=priceChartMarkup(bars.slice(0,3));
  assert.doesNotMatch(html,/data-price-candle=/);
  assert.match(html,/Waiting for a complete 5-minute candle/);
  assert.match(html,/data-current-price="5233"/);
});
test('far reference levels cannot compress the price scale or inject markup',()=>{
  const baseline=priceChartMarkup(bars),far=priceChartMarkup(bars,{levels:[{name:'Far away',value:9000},{name:'Invalid',value:NaN}]});
  assert.equal(far,baseline);
  const escaped=priceChartMarkup(bars,{label:'<img src=x>',levels:[{name:'<script>alert(1)</script>',value:5235}]});
  assert.doesNotMatch(escaped,/<script>|<img/);
  assert.match(escaped,/&lt;script&gt;/);
});
test('empty input never invents a price and duplicate latest minutes are not treated as trustworthy marks',()=>{
  assert.match(priceChartMarkup([]),/No eligible/);
  const html=priceChartMarkup([...bars,bars.at(-1)]);
  assert.match(html,/data-current-price="5239"/);
  assert.doesNotMatch(html,/data-current-price="5240"/);
});
