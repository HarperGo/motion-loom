const test = require('node:test');
const assert = require('node:assert/strict');
const {harness,deferred} = require('./helpers.cjs');

test('demo opens without camera permission or model download',async()=>{
  const h=harness({main:true});await h.click('demo-btn');await h.step(2000);
  assert.equal(h.requests.length,0);assert.equal(h.models.length,0);assert.equal(h.element('studio').hidden,false);
  await h.click('pause-btn');assert.equal(h.element('pause-btn').textContent,'Resume');
  await h.click('stop-btn');assert.equal(h.element('studio').hidden,true);assert.equal(h.frames.size,1);
});
test('camera opens one stream and releases stream and model on exit',async()=>{
  const h=harness({main:true});await h.click('start-btn');await h.flush();
  assert.equal(h.requests.length,1);assert.equal(h.requests[0].audio,false);assert.equal(h.models.length,1);
  await h.click('stop-btn');await h.flush();assert.equal(h.track.stops,1);assert.equal(h.models[0].closed,1);assert.equal(h.element('video').srcObject,null);
});
test('cancel before permission resolves stops late stream without entering studio',async()=>{
  const late=deferred();const h=harness({main:true,getUserMedia:()=>late.promise});
  const starting=h.click('start-btn');await h.flush();await h.click('cancel-btn');late.resolve(h.stream);await starting;await h.flush();
  assert.equal(h.track.stops,1);assert.equal(h.models.length,0);assert.equal(h.element('studio').hidden,true);
});
test('camera denial produces a visible message and allows retry',async()=>{
  let denied=true;const h=harness({main:true,getUserMedia:()=>denied?Promise.reject(Object.assign(new Error(),{name:'NotAllowedError'})):Promise.resolve(h.stream)});
  await h.click('start-btn');assert.match(h.element('status-msg').textContent,/permission/);assert.equal(h.element('start-btn').disabled,false);
  denied=false;await h.click('start-btn');assert.equal(h.models.length,1);await h.click('stop-btn');
});
test('duplicate start clicks cannot open a second camera stream',async()=>{
  const late=deferred(),h=harness({main:true,getUserMedia:()=>late.promise});
  const a=h.click('start-btn'),b=h.click('start-btn');await h.flush();assert.equal(h.requests.length,1);late.resolve(h.stream);await Promise.all([a,b]);await h.click('stop-btn');
});
test('switching to demo while model initializes cannot revive the camera session',async()=>{
  const init=deferred(),h=harness({main:true,initialize:()=>init.promise});const starting=h.click('start-btn');await h.flush();
  await h.click('demo-btn');assert.equal(h.track.stops,1);assert.equal(h.models[0].closed,0);
  init.resolve();await starting;await h.flush();assert.equal(h.models[0].closed,1);assert.match(h.element('mode-label').textContent,/Demo/);
});
test('stop waits for in-flight inference before closing the model and ignores stale results',async()=>{
  const pending=deferred(),h=harness({main:true,send:()=>pending.promise});await h.click('start-btn');
  const ticking=h.step(2000);await h.flush();await h.click('stop-btn');assert.equal(h.track.stops,1);assert.equal(h.models[0].closed,0);
  h.models[0].results({poseLandmarks:[]});assert.equal(h.element('studio').hidden,true);
  pending.resolve();await ticking;await h.flush();assert.equal(h.models[0].closed,1);
});
test('model script failure releases the acquired camera and keeps demo available',async()=>{
  const h=harness({main:true,scriptFail:true});await h.click('start-btn');assert.equal(h.track.stops,1);assert.match(h.element('status-msg').textContent,/download failed/);
  await h.click('demo-btn');assert.match(h.element('mode-label').textContent,/Demo/);
});
test('timeout returns to home, releases late resources and allows demo',async()=>{
  const late=deferred(),h=harness({main:true,getUserMedia:()=>late.promise});const starting=h.click('start-btn');await h.flush();
  const timer=Array.from(h.timers.values()).find(x=>x.ms===45000);timer.cb();await starting;
  assert.match(h.element('status-msg').textContent,/timed out/);late.resolve(h.stream);await h.flush();assert.equal(h.track.stops,1);
  await h.click('demo-btn');assert.equal(h.element('studio').hidden,false);
});
test('device disconnection returns home and disposes resources',async()=>{
  const h=harness({main:true});await h.click('start-btn');h.track.events.ended();await h.flush();assert.equal(h.track.stops,1);assert.equal(h.element('studio').hidden,true);assert.match(h.element('status-msg').textContent,/disconnected/);
});
