const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function deferred() { let resolve, reject; const promise = new Promise((a,b) => { resolve=a; reject=b; }); return {promise,resolve,reject}; }
function harness(options = {}) {
  let now=1000, nextFrame=0, nextTimer=0;
  const frames=new Map(), timers=new Map(), elements=new Map(), models=[], requests=[];
  const ctx={setTransform(){},fillRect(){},createRadialGradient(){return {addColorStop(){}};},save(){},restore(){},beginPath(){},rect(){},clip(){},translate(){},arc(){},stroke(){},rotate(){},moveTo(){},lineTo(){}};
  function element(id) {
    if (elements.has(id)) return elements.get(id);
    const item={id,hidden:false,disabled:false,textContent:'',tagName:'DIV',srcObject:null,readyState:4,events:{},attributes:{},
      addEventListener(type, callback){(this.events[type] ||= []).push(callback);},
      setAttribute(name,value){this.attributes[name]=value;},
      focus(){},pause(){},play:()=>Promise.resolve(),remove(){},append(){},click(){},
      getBoundingClientRect:()=>({left:600,top:100,width:500,height:500})};
    elements.set(id,item); return item;
  }
  element('canvas').getContext=()=>ctx;
  const track={stops:0, events:{}, stop(){this.stops++;},addEventListener(name,cb){this.events[name]=cb;}};
  const stream={getTracks:()=>[track],getVideoTracks:()=>[track]};
  class Pose {
    constructor(){this.closed=0;models.push(this);}
    setOptions(){}
    onResults(callback){this.results=callback;}
    initialize(){return options.initialize ? options.initialize() : Promise.resolve();}
    send(){return options.send ? options.send(this) : Promise.resolve();}
    close(){this.closed++;return Promise.resolve();}
  }
  const sandbox={console,URL,Promise,performance:{now:()=>now},setTimeout:(cb,ms)=>{const id=++nextTimer;timers.set(id,{cb,ms});return id;},clearTimeout:id=>timers.delete(id),
    requestAnimationFrame:callback=>{const id=++nextFrame;frames.set(id,callback);return id;},cancelAnimationFrame:id=>frames.delete(id),
    navigator:{mediaDevices:{getUserMedia:constraints=>{requests.push(constraints);return options.getUserMedia ? options.getUserMedia() : Promise.resolve(stream);}}},
    document:{hidden:false,getElementById:element,querySelector:selector=>element(selector),addEventListener(){},body:{classList:{add(){},remove(){}},append(){}},head:{append:script=>{if(options.scriptFail)script.onerror();else script.onload();}},createElement:()=>element('script')},
    window:{innerWidth:1200,innerHeight:800,devicePixelRatio:1,isSecureContext:true,matchMedia:()=>({matches:false}),addEventListener(){},Pose:options.scriptFail?undefined:Pose}};
  vm.createContext(sandbox);
  for (const file of ['tibetan-config.js','visualizer.js','demo.js']) vm.runInContext(fs.readFileSync(path.join(__dirname,'..',file),'utf8'),sandbox,{filename:file});
  vm.runInContext('this.VisualizerClass=Visualizer;this.cfg=TIBETAN_CONFIG;this.demo=createDemoPose;',sandbox);
  if (options.main) vm.runInContext(fs.readFileSync(path.join(__dirname,'..','main.js'),'utf8'),sandbox,{filename:'main.js'});
  const click=async id=>{for(const callback of element(id).events.click||[])await callback();};
  const flush=async()=>{for(let i=0;i<5;i++)await new Promise(resolve=>setImmediate(resolve));};
  const step=async t=>{now=t; const current=Array.from(frames.values());frames.clear();for(const callback of current) await callback(now);await flush();};
  return {sandbox,element,track,stream,models,requests,frames,timers,click,flush,step,setNow:t=>{now=t;},viz:()=>new sandbox.VisualizerClass(element('canvas'),sandbox.cfg)};
}
module.exports={harness,deferred};
