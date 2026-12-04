const vm=require('vm'),fs=require('fs'),assert=require('assert/strict');
const listeners={},storage=new Map(),values=[];let queue=[];
const window={addEventListener:(type,fn)=>listeners[type]=fn,__TAURI_INTERNALS__:{invoke:async(cmd,{value})=>{assert.equal(cmd,'set_page_zoom');values.push(value)}}};window.top=window;
const context={window,console,innerHeight:850,localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},requestAnimationFrame:fn=>{queue.push(fn);return queue.length}};
vm.runInNewContext(fs.readFileSync(require('path').join(__dirname,'src-tauri/src/zoom.js'),'utf8'),context);
async function flush(){while(queue.length)await queue.shift()();}
function send(type,data){let prevented=false;listeners[type]({...data,preventDefault:()=>prevented=true,stopImmediatePropagation(){}});return prevented}
(async()=>{await flush();assert.equal(values.at(-1),1);
assert(send('keydown',{ctrlKey:true,code:'Equal',key:'='}));await flush();assert.equal(values.at(-1),1.1);
send('keydown',{metaKey:true,code:'Minus',key:'-'});await flush();assert.equal(values.at(-1),1);
send('wheel',{ctrlKey:true,deltaY:-100,deltaMode:0});await flush();assert(values.at(-1)>1);
assert.equal(send('wheel',{deltaY:100}),false);
send('keydown',{ctrlKey:true,code:'Digit0'});await flush();assert.equal(values.at(-1),1);
send('gesturestart',{});send('gesturechange',{scale:1.5});await flush();assert.equal(values.at(-1),1.5);
send('gesturechange',{scale:50});await flush();assert.equal(values.at(-1),3);
send('gestureend',{});send('keydown',{ctrlKey:true,code:'Digit0'});await flush();assert.equal(values.at(-1),1);
assert.equal(storage.get('pythontutor-window-zoom'),'1');
console.log('PASS keyboard, wheel, pinch, reset, bounds, storage, ordinary scrolling');
})().catch(e=>{console.error(e);process.exitCode=1});
