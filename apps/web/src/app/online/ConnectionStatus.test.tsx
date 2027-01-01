import {describe,expect,it} from "vitest";
import {renderToStaticMarkup} from "react-dom/server";
import {ConnectionStatus} from "./ConnectionStatus";
import {isConnectionNotice} from "./connectionStatusModel";

describe("shared online connection status",()=>{
 it("shows a confirmed transport connection without a waiting clock",()=>{
  const html=renderToStaticMarkup(<ConnectionStatus connected language="vi"/>);
  expect(html).toContain("Đã kết nối");expect(html).not.toContain("Thời gian chờ");
 });
 it("shows a cold-start possibility, not a confirmed server outage",()=>{
  const html=renderToStaticMarkup(<ConnectionStatus connected={false} error="Cannot connect to server" language="vi" onRetry={()=>{}}/>);
  expect(html).toContain("Đang chờ máy chủ phản hồi");expect(html).toContain("có thể đang khởi động");
 });
 it("distinguishes reconnecting a room from connecting to a new lobby",()=>{
  const html=renderToStaticMarkup(<ConnectionStatus connected={false} restoring busy language="vi"/>);
  expect(html).toContain("Đang kết nối lại phòng");expect(html).not.toContain("Thử kết nối lại");
 });
 it("never offers a reconnect to an explicitly replaced session or unconfigured backend",()=>{
  for(const props of [{error:"Session opened elsewhere"},{available:false}]){
   const html=renderToStaticMarkup(<ConnectionStatus connected={false} {...props} onRetry={()=>{}}/>);
   expect(html).not.toContain("Retry connection");expect(html).not.toContain("Waiting:");
  }
 });
 it("leaves game validation errors visible outside the connection status",()=>{
  expect(isConnectionNotice("Cannot connect to server")).toBe(true);
  expect(isConnectionNotice("Invalid session")).toBe(false);
  expect(isConnectionNotice("Invalid or stale action")).toBe(false);
 });
});
