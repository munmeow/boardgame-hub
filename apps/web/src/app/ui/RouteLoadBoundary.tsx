import {Component,type ReactNode} from "react";
import {RoomNotice} from "./CommonDialogs";

export function RouteLoading(){
 return <main className="bgh-home"><RoomNotice tone="info">Loading game…</RoomNotice></main>;
}

/** The Hub and its toolbar stay mounted; a failed chunk must not strand navigation. */
export class RouteLoadBoundary extends Component<{children:ReactNode},{failed:boolean}>{
 state={failed:false};
 static getDerivedStateFromError(){return {failed:true};}
 render(){
  if(!this.state.failed)return this.props.children;
  return <main className="bgh-home"><RoomNotice>Unable to open this page. Check your connection and refresh the page, or return to the game library.</RoomNotice><a className="bgh-primary" href="#/">Game library</a></main>;
 }
}
