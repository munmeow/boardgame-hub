/** Move one existing portal container; the fixed table takes precedence over the hub. */
export function createToolbarDock(container:HTMLElement){
 let hub:HTMLDivElement|null=null,table:HTMLDivElement|null=null;
 function move(){
  const target=table??hub;
  if(target){if(container.parentNode!==target)target.appendChild(container);}
  else container.remove();
 }
 return {
  hub:(node:HTMLDivElement|null)=>{hub=node;move();},
  table:(node:HTMLDivElement|null)=>{table=node;move();},
 };
}
