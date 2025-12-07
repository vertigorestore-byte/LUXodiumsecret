const WebSocket = require("ws");
const port = process.env.PORT || 8080;
const wss = new WebSocket.Server({ port });

console.log("Secure Relay Server running on port", port);

const rooms = {};

wss.on("connection", (ws) => {

ws.on("message", (msg) => {
let packet;

try { packet = JSON.parse(msg); }
catch { return; }

const { roomId, username } = packet;

if(packet.type === "join"){
if(!rooms[roomId]) rooms[roomId]=[];
rooms[roomId].push({ws,username});
broadcast(roomId,{type:"online",username},ws);
return;
}

if(packet.type === "typing"){
broadcast(roomId,{type:"typing",username},ws);
return;
}

if(packet.type === "msg"){
broadcast(roomId,{type:"msg",username,data:packet.data},ws);
return;
}

if(packet.type === "file"){
broadcast(roomId,{
type:"file",
username,
filename:packet.filename,
mime:packet.mime,
data:packet.data
},ws);
return;
}
});

ws.on("close",()=>{
for(const roomId in rooms){
const list=rooms[roomId];
const user=list.find(u=>u.ws===ws);
if(user){
rooms[roomId]=list.filter(u=>u.ws!==ws);
broadcast(roomId,{type:"offline",username:user.username},ws);
break;
}
}
});
});

function broadcast(roomId,msg,except){
if(!rooms[roomId]) return;
const json=JSON.stringify(msg);
rooms[roomId].forEach(u=>{
if(u.ws!==except && u.ws.readyState===WebSocket.OPEN){
u.ws.send(json);
}
});
}
