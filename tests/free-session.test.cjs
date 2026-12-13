const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
const measurement = html.slice(html.indexOf('function freeMeasurement('), html.indexOf('function treadmillDisconnected('));
const tick = html.slice(html.indexOf('function tick(){'), html.indexOf('function advance(){'));
const tcx = html.slice(html.indexOf('function tcx('), html.indexOf("$('dl').onclick="));
const startFree = html.slice(html.indexOf('function freeControlCommand('), html.indexOf('function lap(){'));
const startProgram = html.slice(html.indexOf('function startSession('), html.indexOf("$('start').onclick="));
const finishSession = html.slice(html.indexOf('function finish(){'), html.indexOf('function openHistoryDb(){'));
const plotResult = html.slice(html.indexOf('function resultPoints('), html.indexOf('function drawPreviewPlot(){'));
const timeFormatting = html.slice(html.indexOf('const mmss='), html.indexOf('const pace='));

test('formats elapsed time in hours from one hour onward', () => {
 const context = vm.createContext({});
 vm.runInContext(timeFormatting, context);
 for (const [seconds, expected] of [[0,'0:00'],[3599.9,'59:59'],[3600,'1:00:00'],[3780,'1:03:00'],[36000,'10:00:00']]) {
  assert.equal(vm.runInContext(`formatElapsed(${seconds})`, context), expected);
 }
});

function startHarness({connected = true, writable = true, rejectOpcode = null, failWrite = null, noReply = null} = {}) {
 const choices = [4,6,8,10].map(speed => ({dataset:{speed:String(speed)}, focus() {}, onclick:null}));
 const speedButtons = [11,12,13,14,15,16].map(speed => ({dataset:{speed:String(speed)}, disabled:false, onclick:null}));
 const elements = new Map(), writes = [], listeners = new Set(), timeouts = new Map(), spoken = [], events = new Map();
 let nextTimeout = 0;
 const speechSynthesis = {cancel() {}, resume() {}, speak(utterance) { spoken.push(utterance.text); }};
 function SpeechSynthesisUtterance(text) { this.text = text; }
 const control = {
  addEventListener(name, fn) { listeners.add(fn); },
  removeEventListener(name, fn) { listeners.delete(fn); },
  async writeValueWithResponse(value) {
   const bytes = Array.from(value);
   writes.push(bytes);
   const reply = new DataView(new Uint8Array([0x80, bytes[0], bytes[0] === rejectOpcode ? 4 : 1]).buffer);
   if (bytes[0] !== noReply) for (const listener of listeners) listener({target:{value:reply}});
   if (bytes[0] === failWrite) throw Error('Écriture Bluetooth impossible');
  }
 };
 const context = vm.createContext({
  $: id => {
   if (!elements.has(id)) elements.set(id, {textContent:'', disabled:false, hidden:false, checked:true, focus() {}, showModal() {this.open=true}, close() {this.open=false}});
   if (id === 'speedChoices' && !elements.get(id).querySelectorAll) elements.get(id).querySelectorAll = () => choices;
   if (id === 'freeSpeedControls' && !elements.get(id).querySelectorAll) elements.get(id).querySelectorAll = () => speedButtons;
   return elements.get(id);
  },
  cp:writable ? control : null, treadmillData:connected ? {} : null,
  treadmillDevice:{gatt:{connected}}, Q:Promise.resolve(), freeStarting:false, freeSpeedBusy:false, freeSpeedBlocked:false,
  S:null, pendingHistoryResult:null, editing:false, prog:[], sec:()=>0, Date, Uint8Array,
  window:{speechSynthesis, SpeechSynthesisUtterance, addEventListener(name, fn) {events.set(name, fn);}, removeEventListener(name) {events.delete(name);}},
  document:{hidden:false, addEventListener(name, fn) {events.set(name, fn);}, removeEventListener(name) {events.delete(name);}},
  speechSynthesis, SpeechSynthesisUtterance,
  setTimeout(fn, delay) { const id = ++nextTimeout; timeouts.set(id, {fn, delay}); return id; },
  clearTimeout(id) { timeouts.delete(id); },
  setInterval() { return 1; }, point() {}, view() {}, wake() {}, draw() {}, tick() {}
 });
 vm.runInContext(startFree, context);
 const click = () => vm.runInContext('startFreeSession()', context);
 const flushTasks = () => new Promise(resolve => setImmediate(resolve));
 const choose = async speed => { choices.find(button => button.dataset.speed === String(speed)).onclick(); await flushTasks(); };
 const step = () => {
  const [id, timer] = timeouts.entries().next().value;
  assert.equal(timer.delay, 1000);
  timeouts.delete(id);timer.fn();
 };
 const start = async (speed = 10) => { const pending = click(); await choose(speed); for (let i=0;i<5;i++) step(); return pending; };
 const respond = opcode => {
  const value = new DataView(new Uint8Array([0x80,opcode,1]).buffer);
  for (const listener of listeners) listener({target:{value}});
 };
 return {context, elements, writes, timeouts, spoken, events, choices, speedButtons, click, choose, step, start, respond};
}

test('counts down visually and vocally before starting at the chosen speed', async () => {
 const h = startHarness();
 const pending = h.click();
 assert.deepEqual(h.choices.map(button => button.dataset.speed), ['4','6','8','10']);
 assert.equal(h.elements.get('speedChoices').hidden, false);
 assert.deepEqual(h.writes, []);
 await h.choose(10);
 assert.equal(h.elements.get('speedChoices').hidden, true);
 assert.match(h.elements.get('countdownTitle').textContent, /10 km\/h/);
 for(let i=5;i>0;i--){
  assert.equal(h.elements.get('countdownValue').textContent, String(i));
  assert.deepEqual(h.writes, []);
  h.step();
 }
 await pending;
 assert.deepEqual(h.spoken, ['5','4','3','2','1','Début de séance']);
 assert.equal(h.elements.get('countdownValue').textContent, '0');
 assert.deepEqual(h.writes, [[0], [2, 232, 3], [7]]);
 assert.equal(h.elements.get('freeCountdown').hidden, true);
 assert.equal(h.context.S.free, true);
 assert.equal(h.context.S.autoControl, false);
 assert.equal(h.elements.get('skip').hidden, true);
});

test('each proposed speed is sent as the target speed', async () => {
 for (const [speed, low, high] of [[4,144,1],[6,88,2],[8,32,3],[10,232,3]]) {
  const h = startHarness();
  await h.start(speed);
  assert.deepEqual(h.writes, [[0], [2, low, high], [7]]);
 }
});

test('cancelling the speed choice sends no commands', async () => {
 const h = startHarness();
 const pending = h.click();
 h.elements.get('cancelCountdown').onclick();
 await pending;
 assert.deepEqual(h.writes, []);
 assert.equal(h.context.S, null);
 assert.equal(h.elements.get('freeCountdown').hidden, true);
});

test('cancelling the countdown sends no commands', async () => {
 const h = startHarness();
 const pending = h.click();
 await h.choose(10);
 h.step();
 h.elements.get('cancelCountdown').onclick();
 await pending;
 assert.deepEqual(h.writes, []);
 assert.equal(h.context.S, null);
 assert.match(h.elements.get('startStatus').textContent, /annulé/);
 assert.equal(h.timeouts.size, 0);
});

test('disconnecting during countdown cancels without sending commands', async () => {
 const h = startHarness();
 const pending = h.click();
 await h.choose(10);
 h.context.treadmillDevice.gatt.connected = false;
 h.step();
 await pending;
 assert.deepEqual(h.writes, []);
 assert.match(h.elements.get('startStatus').textContent, /déconnecté/);
});

test('backgrounding the application cancels the countdown', async () => {
 const h = startHarness();
 const pending = h.click();
 await h.choose(10);
 h.context.document.hidden = true;
 h.events.get('visibilitychange')();
 await pending;
 assert.deepEqual(h.writes, []);
 assert.match(h.elements.get('startStatus').textContent, /arrière-plan/);
 assert.equal(h.timeouts.size, 0);
});

test('simulates a free session without a treadmill and never sends commands', async () => {
 const h = startHarness({connected:false});
 const pending = h.click();
 assert.equal(h.elements.get('countdownSimulation').hidden, false);
 await h.choose(6);
 for(let i=0;i<5;i++) h.step();
 await pending;
 assert.equal(h.context.S.simulated, true);
 assert.equal(h.context.S.simulationSpeed, 6);
 assert.deepEqual(h.writes, []);
});

test('shows an error when the connected treadmill cannot be controlled', async () => {
 const h = startHarness({writable:false});
 await h.click();
 assert.match(h.elements.get('startStatus').textContent, /Connectez un tapis/);
 assert.equal(h.context.S, null);
 assert.deepEqual(h.writes, []);
});

test('quick speed buttons request control and send each chosen speed', async () => {
 for (const [speed, low, high] of [[11,76,4],[12,176,4],[13,20,5],[14,120,5],[15,220,5],[16,64,6]]) {
  const h = startHarness();
  h.context.S = {free:true,simulated:false,paused:false};
  await vm.runInContext(`setFreeSpeed(${speed})`, h.context);
  assert.deepEqual(h.writes, [[0], [2,low,high]]);
  assert.match(h.elements.get('freeSpeedStatus').textContent, /Vitesse demandée/);
  assert.ok(h.speedButtons.every(button=>!button.disabled));
 }
});

test('quick speed reuses control acquired at the start of a connected free session', async () => {
 const h = startHarness();
 await h.start();
 await vm.runInContext('setFreeSpeed(12)', h.context);
 assert.deepEqual(h.writes, [[0],[2,232,3],[7],[2,176,4]]);
});

test('quick speed updates simulation without sending treadmill commands', async () => {
 const h = startHarness({connected:false});
 h.context.S = {free:true,simulated:true,paused:false,simulationSpeed:8};
 await vm.runInContext('setFreeSpeed(13)', h.context);
 assert.equal(h.context.S.simulationSpeed, 13);
 assert.deepEqual(h.writes, []);
 assert.match(h.elements.get('freeSpeedStatus').textContent, /Simulation/);
});

test('only speed opens the chooser, cancellation sends nothing, and a choice closes it', async () => {
 const h = startHarness({connected:false});
 h.context.S = {free:true,simulated:true,paused:false,simulationSpeed:8};
 const dialog = h.elements.get('freeSpeedControls');
 assert.doesNotMatch(html, /id="openSpeedFromPace"/);
 h.elements.get('openSpeedFromSpeed').onclick();
 assert.equal(dialog.open, true);
 h.elements.get('cancelFreeSpeed').onclick();
 assert.equal(dialog.open, false);
 assert.deepEqual(h.writes, []);
 h.elements.get('openSpeedFromSpeed').onclick();
 await h.speedButtons.find(button=>button.dataset.speed==='16').onclick();
 assert.equal(dialog.open, false);
 assert.equal(h.context.S.simulationSpeed, 16);
 assert.match(h.elements.get('runSpeedStatus').textContent, /16 km\/h/);
 assert.deepEqual(h.writes, []);
});

test('quick speed reports refusal, disconnection and pause without claiming success', async () => {
 const refused = startHarness({rejectOpcode:2});
 refused.context.S = {free:true,simulated:false,paused:false};
 await vm.runInContext('setFreeSpeed(12)', refused.context);
 assert.match(refused.elements.get('freeSpeedStatus').textContent, /non confirmée.*refusée/);
 assert.deepEqual(refused.writes, [[0],[2,176,4]]);
 for (const mode of ['disconnected','paused']) {
  const h = startHarness({connected:mode !== 'disconnected'});
  h.context.S = {free:true,simulated:false,paused:mode === 'paused'};
  await vm.runInContext('setFreeSpeed(12)', h.context);
  assert.deepEqual(h.writes, []);
  assert.match(h.elements.get('freeSpeedStatus').textContent, mode === 'paused'?/Reprenez/:/déconnecté/);
 }
});

test('a session ending during control acquisition prevents a delayed speed command', async () => {
 const h = startHarness({noReply:0});
 h.context.S = {free:true,simulated:false,paused:false};
 const pending = vm.runInContext('setFreeSpeed(15)', h.context);
 await new Promise(resolve=>setImmediate(resolve));
 assert.ok(h.speedButtons.every(button=>button.disabled));
 await vm.runInContext('setFreeSpeed(11)', h.context);
 assert.deepEqual(h.writes, [[0]]);
 h.context.S = null;
 h.respond(0);
 await pending;
 assert.deepEqual(h.writes, [[0]]);
 assert.ok(h.speedButtons.every(button=>!button.disabled));
});

test('a timed-out speed change blocks retries until the treadmill reconnects', async () => {
 const h = startHarness({noReply:2});
 h.context.S = {free:true,simulated:false,paused:false};
 const pending = vm.runInContext('setFreeSpeed(12)', h.context);
 while(h.writes.length<2)await new Promise(resolve=>setImmediate(resolve));
 for(const timer of h.timeouts.values())timer.fn();
 await pending;
 assert.match(h.elements.get('freeSpeedStatus').textContent, /non confirmée.*Reconnectez/);
 assert.equal(h.context.freeSpeedBlocked, true);
 h.context.S = {free:true,simulated:false,paused:false};
 await vm.runInContext('setFreeSpeed(13)', h.context);
 assert.deepEqual(h.writes, [[0],[2,176,4]]);
 assert.match(h.elements.get('freeSpeedStatus').textContent, /reconnectez/);
 h.context.S = null;
 await h.click();
 assert.deepEqual(h.writes, [[0],[2,176,4]]);
 assert.match(h.elements.get('startStatus').textContent, /reconnectez/);
});

test('free-session chart uses a taller plot and a fixed 80 bpm minimum with 20 bpm headroom', () => {
 const elements = new Map();
 const context = vm.createContext({
  $:id=>{if(!elements.has(id))elements.set(id,{});return elements.get(id)},
  window:{matchMedia:()=>({matches:false})}
 });
 vm.runInContext(timeFormatting + plotResult, context);
 const chart = (rates) => {
  context.testResult = {free:true,T:10,pts:rates.map((hr,i)=>({elapsed:i*10,v:2,e:0,hr}))};
  vm.runInContext("drawResultPlot(testResult,'runPlot',true)", context);
  return elements.get('runPlot').innerHTML;
 };
 let svg=chart([100,120]);
 assert.match(svg, /viewBox="0 0 1070 600"/);
 let labels=[...svg.matchAll(/fill="var\(--plot-heart\)">(\d+)<\/text>/g)].map(match=>Number(match[1]));
 assert.deepEqual(labels, [80,95,110,125,140]);
 svg=chart([52,190]);
 labels=[...svg.matchAll(/fill="var\(--plot-heart\)">(\d+)<\/text>/g)].map(match=>Number(match[1]));
 assert.equal(labels[0], 80);
 assert.equal(labels.at(-1), 210);
 context.window.matchMedia=()=>({matches:true});
 elements.get('runPlot').getBoundingClientRect=()=>({width:800,height:640});
 assert.match(chart([100,120]), /viewBox="0 0 1070 856"/);
 context.testResult.T=3780;
 vm.runInContext("drawResultPlot(testResult,'runPlot',true)", context);
 assert.match(elements.get('runPlot').innerHTML, />1:03:00<\/text>/);
});

test('session summary uses the same fixed heart-rate scale as the live graph', () => {
 const elements = new Map();
 const context = vm.createContext({
  $:id=>{if(!elements.has(id))elements.set(id,{});return elements.get(id)},
  window:{matchMedia:()=>({matches:false})}
 });
 vm.runInContext(timeFormatting + plotResult, context);
 const chart = (points, showHeartRate = true) => {
  context.testResult = {T:40,pts:points.map((point,i)=>({elapsed:i*10,v:2,e:0,...point}))};
  context.showHeartRate = showHeartRate;
  vm.runInContext("drawResultPlot(testResult,'resultPlot',showHeartRate)", context);
  return elements.get('resultPlot').innerHTML;
 };
 let svg=chart([{hr:145},{hr:91},{hr:75,paused:true},{hr:0},{hr:NaN}]);
 let labels=[...svg.matchAll(/fill="var\(--plot-heart\)">(\d+)<\/text>/g)].map(match=>Number(match[1]));
 assert.equal(labels[0],80);
 assert.equal(labels.at(-1),165);
 assert.match(svg,/viewBox="0 0 1070 480"/);
 assert.equal(elements.get('heartPlotStatus').textContent,'');

 svg=chart([{hr:140}]);
 labels=[...svg.matchAll(/fill="var\(--plot-heart\)">(\d+)<\/text>/g)].map(match=>Number(match[1]));
 assert.equal(labels[0],80);
 assert.equal(labels.at(-1),160);
 assert.doesNotMatch(svg,/NaN|Infinity/);

 svg=chart([{hr:null},{hr:0}]);
 assert.match(elements.get('heartPlotStatus').textContent,/Aucune donnée/);
 assert.doesNotMatch(svg,/NaN|Infinity/);
 svg=chart([{hr:140}],false);
 assert.doesNotMatch(svg,/FC \(bpm\)/);
 assert.equal(elements.get('heartPlotStatus').textContent,'');
});

test('dashboard preview removes its duplicate legend and distinguishes grade from elevation', () => {
 assert.doesNotMatch(html, /class="preview-legend"/);
 assert.match(html, /\.picker-import\{[^}]*border:1px solid var\(--line\)/);
 assert.match(html, /--plot-elevation:#596f00;--plot-grade:#7c3aed/);
 assert.match(html, /--plot-elevation:#b4e540;--plot-grade:#c084fc/);
});

test('programmed sessions without a treadmill use simulation in either mode', () => {
 for (const auto of [true, false]) {
  const elements = new Map();
  const context = vm.createContext({
   $: id => {
    if (!elements.has(id)) elements.set(id, {textContent:'',value:id === 'name'?'Test':'',checked:false});
    return elements.get(id);
   },
   freeStarting:false, freeSpeedBusy:false, freeSpeedBlocked:false, pendingHistoryResult:null, prog:[{name:'Effort',d:'1:00',s:10,i:2,type:'effort'}],
   stepType:step=>step.type, sec:()=>60, treadmillData:null, treadmillDevice:null, cp:null,
   Date, AudioContext:class {}, lap(){}, point(){}, buildRunPlot(){}, view(){}, wake(){}, tick(){},
   setInterval(){return 1}, draw(){}
  });
  vm.runInContext(startProgram, context);
  vm.runInContext(`startSession(${auto})`, context);
  assert.equal(context.S.simulated, true);
  assert.equal(context.S.autoControl, false);
  assert.match(elements.get('runControlStatus').textContent, /Simulation/);
 }
});

test('finishing a simulation does not stop a treadmill or save a result', () => {
 const elements = new Map(), calls = [];
 const context = vm.createContext({
  $: id => {
   if (!elements.has(id)) elements.set(id, {textContent:'',checked:false,value:''});
   return elements.get(id);
  },
  S:{simulated:true,name:'Test',t0:1,T:2,D:3,U:0,pts:[],laps:[]},
  timer:1, lock:null, window:{}, crypto:{randomUUID:()=> 'simulation'},
  clearInterval(){}, voicePause(){}, stopTreadmill(){calls.push('stop')},
  showEnd(){calls.push('show')}, savePendingHistory(){calls.push('save')}
 });
 vm.runInContext(finishSession, context);
 vm.runInContext('finish()', context);
 assert.deepEqual(calls, ['show']);
 assert.equal(context.pendingHistoryResult, null);
 assert.equal(context.result.simulated, true);
});

test('does not start the belt if the target speed is rejected', async () => {
 const h = startHarness({rejectOpcode:2});
 await h.start();
 assert.deepEqual(h.writes, [[0], [2, 232, 3]]);
 assert.equal(h.context.S, null);
 assert.match(h.elements.get('startStatus').textContent, /refusée.*arrêtez-le manuellement/);
 assert.equal(h.elements.get('startManual').disabled, false);
});

test('requires both a successful write and a matching response', async () => {
 const h = startHarness({failWrite:2});
 await h.start();
 assert.deepEqual(h.writes, [[0], [2, 232, 3]]);
 assert.equal(h.context.S, null);
 assert.match(h.elements.get('startStatus').textContent, /Écriture Bluetooth impossible/);
});

test('reports an unanswered start command without recording a false start', async () => {
 const h = startHarness({noReply:7});
 const pending = h.start();
 while (h.writes.length < 3) await new Promise(resolve => setImmediate(resolve));
 for (const timeout of h.timeouts.values()) timeout.fn();
 await pending;
 assert.equal(h.context.S, null);
 assert.match(h.elements.get('startStatus').textContent, /Réponse du tapis non reçue.*arrêtez-le manuellement/);
});

function harness() {
 let now = 100000;
 const context = vm.createContext({
  Date: {now: () => now},
  S: {free:true, T:0, D:0, U:0, last:now, clock:now, paused:false,
   pts:[{time:now}], laps:[{T:0,D:0}], missingSpeed:0, missingIncline:0},
  M: {v:12, i:5, vAt:now, iAt:now},
  point() { context.S.pts.push({time:context.S.clock}); },
  draw() {}
 });
 vm.runInContext(measurement + tick, context);
 return {
  state:context.S,
  advance(ms) { now += ms; vm.runInContext('tick()', context); },
  sample(speed, incline) {
   context.M = {v:speed, i:incline, vAt:now, iAt:now};
  },
  disconnect() { context.M = null; }
 };
}

test('free session integrates measured speed and incline, not a planned target', () => {
 const h = harness();
 h.advance(2000);
 assert.ok(Math.abs(h.state.D - 20 / 3) < 0.0001);
 assert.ok(Math.abs(h.state.U - 1 / 3) < 0.0001);
 assert.equal(h.state.missingSpeed, 0);
 assert.equal(h.state.missingIncline, 0);
});

test('missing readings preserve time without inventing distance and recovery resumes recording', () => {
 const h = harness();
 h.advance(1000);
 h.disconnect();
 h.advance(2000);
 const incompleteDistance = h.state.D;
 h.sample(9, 2);
 h.advance(1000);
 assert.equal(h.state.T, 4);
 assert.equal(h.state.missingSpeed, 2);
 assert.equal(h.state.missingIncline, 2);
 assert.ok(Math.abs(h.state.D - incompleteDistance - 2.5) < 0.0001);
});

test('missing incline and pause do not invent elevation or advance the active timer', () => {
 const h = harness();
 h.sample(12, null);
 h.advance(1000);
 assert.equal(h.state.missingSpeed, 0);
 assert.equal(h.state.missingIncline, 1);
 assert.equal(h.state.U, 0);
 h.state.paused = true;
 h.advance(5000);
 assert.equal(h.state.T, 1);
 assert.equal(h.state.missingIncline, 1);
});

test('stale measurements expire even when unrelated treadmill packets arrive', () => {
 const context = vm.createContext({});
 vm.runInContext(measurement, context);
 context.reading = {v:12, i:5, vAt:1000, iAt:1000, t:4000};
 assert.equal(vm.runInContext('freeMeasurement(reading, 3999).speed', context), 12);
 assert.equal(vm.runInContext('freeMeasurement(reading, 4000).speed', context), null);
 assert.equal(vm.runInContext('freeMeasurement(reading, 4000).incline', context), null);
});

test('a packet received during a tick does not erase the preceding measurement', () => {
 const context = vm.createContext({});
 vm.runInContext(measurement, context);
 context.reading = {
  v:14, vAt:1150, vHistory:[{t:1000,value:12},{t:1150,value:14}],
  i:2, iAt:1150, iHistory:[{t:1000,value:1},{t:1150,value:2}]
 };
 assert.equal(vm.runInContext('freeMeasurement(reading, 1100).speed', context), 12);
 assert.equal(vm.runInContext('freeMeasurement(reading, 1100).incline', context), 1);
 assert.equal(vm.runInContext('freeMeasurement(reading, 1200).speed', context), 14);
});

test('TCX omits unavailable measurements and records the incomplete-data warning', () => {
 const context = vm.createContext({});
 vm.runInContext(tcx, context);
 context.session = {
  free:true, missingSpeed:1, missingIncline:1, t0:100000, gps:true, pos:'50,3',
  laps:[{start:100000,T:2,D:2,from:0}],
  pts:[
   {time:100000,d:0,a:100,v:2,hr:140,distanceKnown:true},
   {time:101000,d:2,a:null,v:null,hr:null,distanceKnown:false}
  ]
 };
 const xml = vm.runInContext('tcx(session)', context);
 const second = xml.match(/<Trackpoint><Time>[^<]+<\/Time><\/Trackpoint>/);
 assert.ok(second);
 assert.match(xml, /<Notes>Mesures incomplètes/);
 assert.match(xml, /<Speed>2\.00<\/Speed>/);
 assert.doesNotMatch(xml, /null|NaN/);
});
