import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';
import { io } from 'socket.io-client';
import * as mosaic from '@boardgame-hub/mosaic/engine';

async function server() {
  const directory = await mkdtemp(join(tmpdir(), 'boardgame-bot-pool-'));
  const child = spawn(process.execPath,[fileURLToPath(new URL('../src/index.mjs',import.meta.url))],{
    env:{...process.env,PORT:'0',ROOM_DB_PATH:join(directory,'rooms.sqlite')},
  });
  let output = '';
  child.stderr.on('data',(data)=>{output+=data});
  const close = async () => {
    if (child.exitCode === null && child.signalCode === null) {
      const exited = once(child,'exit');
      child.kill();
      await exited;
    }
    await rm(directory,{recursive:true,force:true});
  };
  try {
    const port = await new Promise((resolve,reject)=>{
      const timer = setTimeout(()=>reject(new Error('Test server did not startup: '+output)),20000);
      child.once('exit',()=>{clearTimeout(timer);reject(new Error('Test server exited: '+output))});
      let stdout='';
      child.stdout.on('data', (data)=>{
        stdout+=data;
        const match=stdout.match(/server listening on (\d+)/);
        if(match){clearTimeout(timer);resolve(match[1])}
      });
    });
    return { url:'http://127.0.0.1:'+port, close };
  } catch(error) { await close(); throw error; }
}

async function connect(url) {
  const socket=io(url,{transports:['websocket'],forceNew:true,reconnection:false,autoConnect:false,timeout:4500});
  try {
    await new Promise((resolve,reject)=>{
      socket.once('connect',resolve);
      socket.once('connect_error',reject);
      socket.connect();
    });
    return socket;
  } catch(error) { socket.disconnect(); throw error; }
}

async function command(socket,event,data) {
  const ack=await socket.timeout(4500).emitWithAck(event,data);
  assert.ok(ack.ok, event+': '+ack.error);return ack;
}

function stateAfter(socket,event,predicate,timeout=12000) {
  return new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>{socket.off(event,check);reject(new Error('No expected state for '+event))},timeout);
    function check(state) {
      if(!predicate(state))return;
      clearTimeout(timer);socket.off(event,check);resolve(state);
    }
    socket.on(event,check);
  });
}

let app;
before(async ()=>{app=await server()});
after(async ()=>{await app?.close()});

test('isolated online Rail and Mosaic each receive a valid asynchronous worker decision', {timeout:35000}, async ()=>{
  let rail,mosaicSocket;
  try {
    rail=await connect(app.url+'/rail');
    mosaicSocket=await connect(app.url+'/mosaic');
    const railRoom=(await command(rail,'rail:create',{name:'Rail human'})).room;
    const mosaicRoom=(await command(mosaicSocket,'mosaic:create',{name:'Mosaic human'})).room;
    const railCode=railRoom.code,mosaicCode=mosaicRoom.code;
    await command(rail,'rail:bot',{code:railCode,level:'normal'});
    await command(mosaicSocket,'mosaic:bot',{code:mosaicCode,level:'normal'});
    const railDone=stateAfter(rail,'rail:state',(state)=>state.game?.initialReady[1]);
    const {room:r}=await command(rail,'rail:start',{code:railCode});
    await command(rail,'rail:action',{code:railCode,match:r.match,revision:r.revision,action:{kind:'keep',ids:r.game.pendingTickets.slice(0,2).map(t=>t.id)}});
    const {room:m}=await command(mosaicSocket,'mosaic:start',{code:mosaicCode});
    const mosaicDone=stateAfter(mosaicSocket,'mosaic:state',(state)=>state.drawEvent?.player===1);
    const a=mosaic.legalActions(m.game)[0];
    assert.ok(a);
    await command(mosaicSocket,'mosaic:action',{code:mosaicCode,match:m.match,revision:m.revision,action:a});
    const [railState,mosaicState]=await Promise.all([railDone,mosaicDone]);
    assert.equal(railState.game.initialRemaining,0);
    assert.ok(railState.revision>r.revision);
    assert.ok(mosaicState.revision>=m.revision+2);
  } finally {rail?.disconnect();mosaicSocket?.disconnect();}
});

test('Abyss worker commits next bot turn through existing online clock and validation', {timeout:45000}, async ()=>{
  let socket;
  try {
    socket=await connect(app.url+'/abyss');
    const {room:created} = await command(socket,'abyss:create',{name:'Abyss human'});
    const code=created.code;
    await command(socket,'abyss:ready',{code,ready:true});
    await command(socket,'abyss:bot',{code,level:'normal'});
    let {room}=await command(socket,'abyss:start',{code});
    assert.equal(room.state.currentPlayerIndex,0);
    const actions={breathe:{type:'START_TURN'},declare:{type:'DECLARE_DIRECTION',turnBack:false},
      swim:{type:'ROLL_DICE'},treasure:{type:'SKIP_TREASURE'}};
    const botStarted=stateAfter(socket,'abyss:state',r=>r.state?.currentPlayerIndex===1&&r.state?.turnStage==='swim'&&r.log?.some(e=>e.automated&&e.type==='START_TURN'),25000);
    while(room.state.currentPlayerIndex===0){
      const action=actions[room.state.turnStage];assert.ok(action);
      const wait=(room.availableAt??0)-Date.now();
      if(wait>0)await delay(wait+30);
      ({room}=await command(socket,'abyss:action',{code,match:room.match,revision:room.revision,action}));
    }
    assert.ok((await botStarted).revision>room.revision);
  } finally {socket?.disconnect();}
});

test('SPL uses the same challenge policy after the animation window', {timeout:45000}, async ()=>{
  let socket;
  try {
    socket=await connect(app.url+'/spl');
    const {room:created} = await command(socket,'spl:create',{name:'SPL human'});
    await command(socket,'spl:bot',{code:created.code,level:'normal'});
    const playing=stateAfter(socket,'spl:state',state=>state.game?.phase==='turn');
    await command(socket,'spl:start',{code:created.code});
    const room=await playing;
    assert.equal(room.game.hand.length>0,true);
    assert.equal(room.code,created.code);
    const first=room.game.hand[0];
    await delay(Math.max(0,room.availableAt-Date.now())+30);
    const rejected=await socket.timeout(4500).emitWithAck('spl:action',{code:room.code,match:room.match,revision:room.revision-1,action:{type:'DRAW'}});
    assert.equal(rejected.ok,false);
    const synced=await command(socket,'spl:sync',{code:room.code,match:room.match,revision:room.revision});
    assert.equal(synced.room.revision,room.revision);
    const challenge=stateAfter(socket,'spl:state',r=>r.game?.phase==='challenge');
    await command(socket,'spl:action',{code:room.code,match:room.match,revision:room.revision,
      action:{type:'PLAY',cardId:first.id,claim:{number:1,flavor:'salt'}}});
    const challenged=await challenge;
    const mature=stateAfter(socket,'spl:state',r=>r.game?.version===challenged.game.version+1);
    const moved=await mature;
    assert.equal(moved.game.phase,'turn');
    assert.ok(moved.serverNow>=challenged.availableAt+750);
  } finally {socket?.disconnect();}
});
