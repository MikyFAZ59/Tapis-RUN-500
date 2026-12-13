const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
const measurement = html.slice(html.indexOf('function freeMeasurement('), html.indexOf('function treadmillDisconnected('));
const tick = html.slice(html.indexOf('function tick(){'), html.indexOf('function advance(){'));
const tcx = html.slice(html.indexOf('function tcx('), html.indexOf("$('dl').onclick="));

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
