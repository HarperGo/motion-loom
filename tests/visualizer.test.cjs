const test = require('node:test');
const assert = require('node:assert/strict');
const {harness} = require('./helpers.cjs');
const pose = () => Array.from({length:33},()=>({x:.5,y:.5,visibility:1}));

test('speed uses pose timestamps and is invariant to render timing and viewport shape',()=>{
  const h=harness(),v=h.viz(),p=pose();v.onPose(p,1000);v.render(1099);
  p[15]={x:.51,y:.5,visibility:1};v.onPose(p,1100);
  assert.ok(Math.abs(v.speed-.1)<1e-10);
  v.onPose(p,1200);assert.equal(v.speed,0);
});
test('occluded hands do not suppress valid hands, and reacquisition does not bridge a gap',()=>{
  const h=harness(),v=h.viz(),p=pose();v.onPose(p,1000);
  p[15].visibility=.1;assert.equal(v.onPose(p,1033),2);
  p[15]={x:.52,y:.5,visibility:1};v.onPose(p,1066);
  assert.equal(v.trails.leftHand.at(-1).break,true);assert.equal(v.trails.leftHand.at(-1).speed,0);
});
test('missing, non-finite, out-of-frame and short landmark arrays are safe',()=>{
  const v=harness().viz();assert.equal(v.onPose([],1000),0);assert.equal(v.onPose(null,1000),0);
  const p=pose();p[15].x=NaN;p[16].y=1.5;p[0].visibility=0;assert.equal(v.onPose(p,1000),0);
});
test('long gaps and implausible jumps create new strokes',()=>{
  const v=harness().viz(),p=pose();v.onPose(p,1000);p[15].x=.51;v.onPose(p,2000);assert.equal(v.trails.leftHand.at(-1).break,true);
  p[15].x=.9;v.onPose(p,2033);assert.equal(v.trails.leftHand.at(-1).break,true);
});
test('trails stay bounded even when input outpaces rendering',()=>{
  const v=harness().viz(),p=pose();for(let i=0;i<1500;i++)v.onPose(p,i*16);
  for(const trail of Object.values(v.trails))assert.equal(trail.length,220);
});
test('a static pose never triggers knee rhythm',()=>{
  const v=harness().viz(),p=pose();for(let i=0;i<100;i++)v.onPose(p,i*1000/60);assert.equal(v.tremorInfo.intensity,0);
});
test('a sampled 5 Hz signal triggers the artistic knee feedback',()=>{
  const h=harness(),v=h.viz();for(let i=0;i<120;i++)v.onPose(h.sandbox.demo(i/60),i*1000/60);
  assert.ok(v.tremorInfo.freq>4 && v.tremorInfo.freq<6);assert.ok(v.tremorInfo.intensity>0);
});
test('frequencies above configured range and low-rate samples are rejected',()=>{
  const v=harness().viz(),p=pose();for(let i=0;i<150;i++){p[25].y=p[26].y=.6+.01*Math.sin(i/120*Math.PI*2*18);v.onPose(p,i*1000/120);}assert.equal(v.tremorInfo.intensity,0);
  v.clear();for(let i=0;i<12;i++){p[25].y=p[26].y=.6+.01*Math.sin(i*.1*Math.PI*2*5);v.onPose(p,i*100);}assert.equal(v.tremorInfo.intensity,0);
});
test('pause freezes pose input and resume starts a fresh stroke',()=>{
  const v=harness().viz(),p=pose();v.onPose(p,1000);v.setPaused(true);v.onPose(p,1100);assert.equal(v.trails.leftHand.length,1);
  v.setPaused(false);v.onPose(p,1200);assert.equal(v.trails.leftHand.at(-1).break,true);
});
test('start is idempotent; stop cancels rendering; clear resets feature history',()=>{
  const h=harness(),v=h.viz();v.start();v.start();assert.equal(h.frames.size,1);v.stop();assert.equal(h.frames.size,0);
  v.onPose(pose(),1000);v.clear();assert.equal(v.trails.head.length,0);assert.equal(v.kneeHistory.length,0);assert.equal(v.tremorInfo.intensity,0);
});
test('trail decay is independent of frame rate',()=>{
  const a=harness().viz(),b=harness().viz();a.onPose(pose(),0);b.onPose(pose(),0);a.render(0);b.render(0);
  for(let i=1;i<=60;i++)a.render(i*1000/60);for(let i=1;i<=30;i++)b.render(i*1000/30);
  assert.ok(Math.abs(a.trails.head[0].alpha-b.trails.head[0].alpha)<1e-10);
});
