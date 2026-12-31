// Prime the existing media element only in response to an explicit enable click.
// A silent 10 ms PCM WAV avoids speaking the wrong cue during role reveal.
const silence='data:audio/wav;base64,UklGRnQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YVAAAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgA==';
export function primeMoonAudio(node:HTMLAudioElement|null){
 if(!node)return;
 const restoreLoop=node.loop;
 node.loop=false;
 node.src=silence;
 void node.play().then(()=>{
  if(node.getAttribute('src')===silence){node.pause();node.loop=restoreLoop;}
 }).catch(()=>{if(node.getAttribute('src')===silence)node.loop=restoreLoop;});
}
