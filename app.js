import {initializeApp} from "https://www.gstatic.com/firebasejs/12.18.0/firebase-app.js";
import {getDatabase,ref,set,onValue,runTransaction,update} from "https://www.gstatic.com/firebasejs/12.18.0/firebase-database.js";

/* 1) Create a Firebase Web App and paste its config below. */
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyCfZLy3_5oJHwZbikXebmW2-6Q91LiciOc",
  authDomain: "movie-auction-a892b.firebaseapp.com",
  databaseURL: "https://movie-auction-a892b-default-rtdb.firebaseio.com",
  projectId: "movie-auction-a892b",
  storageBucket: "movie-auction-a892b.firebasestorage.app",
  messagingSenderId: "1073069631245",
  appId: "1:1073069631245:web:bdd34d336112246881f244",
  measurementId: "G-139XZJYHS5"
};
  
const app=initializeApp(firebaseConfig),db=getDatabase(app);
const $=x=>document.getElementById(x);
let role=null,roomCode=null,myId=null,myName=null,data=null,unsub=null;

function show(x){document.querySelectorAll('.view').forEach(v=>v.classList.remove('active'));$(x).classList.add('active')}
function code(){return Math.random().toString(36).slice(2,8).toUpperCase()}
function playerId(){return crypto.randomUUID()}
function roomRef(){return ref(db,'rooms/'+roomCode)}
function subscribe(){
 if(unsub)unsub(); unsub=onValue(roomRef(),s=>{data=s.val();render()});
}
function render(){
 if(!data)return;
 $('room').textContent=roomCode||'';
 if(role==='host'){ $('hostCode').textContent=roomCode; $('share').textContent=location.href.split('?')[0]+'?room='+roomCode; renderPlayers(); }
 if(role==='player')renderPlayer();
}
function renderPlayers(){
 const ps=data.players||{};
 $('players').innerHTML=Object.values(ps).map(p=>`<div class="player"><span>👤 ${p.name}</span><b>${p.balance} pts</b></div>`).join('')||'<p class="muted">No players yet.</p>';
}
function renderPlayer(){
 const p=(data.players||{})[myId]; if(!p)return;
 $('pname').textContent=p.name;$('bal').textContent=p.balance;
 const m=data.movie;
 if(!m){$('title').textContent='Waiting for host…';$('bid').textContent='—';$('who').textContent='';$('timer').textContent='—';$('buttons').innerHTML='';$('posterView').hidden=true;return}
 $('title').textContent=m.name;$('bid').textContent=(data.currentBid??m.startBid)+' pts';$('who').textContent=data.currentBidder?`👤 ${data.currentBidder}`:'No bids yet';
 if(m.poster){$('posterView').src=m.poster;$('posterView').hidden=false}else $('posterView').hidden=true;
 const left=Math.max(0,Math.ceil((m.endsAt-Date.now())/1000));$('timer').textContent=left+'s';
 const cur=data.currentBid??m.startBid,next=Math.max(cur+5,m.startBid),vals=[next,next+5,next+15,next+25,next+40].filter(v=>v<=p.balance);
 $('buttons').innerHTML=vals.map(v=>`<button class="bidbutton" onclick="bid(${v})">BID ${v}</button>`).join('');
 if(left===0&&data.currentBidder===p.name)$('msg').textContent='Auction ending…';
}
window.bid=async function(amount){
 if(role!=='player'||!data?.movie)return;
 const p=data.players?.[myId]; if(!p||amount>p.balance)return;
 const m=data.movie;
 const now=Date.now();
 const r=ref(db,'rooms/'+roomCode);
 const result=await runTransaction(r,current=>{
   if(!current||!current.movie)return;
   const currentBid=current.currentBid??current.movie.startBid;
   if(amount<=currentBid)return;
   if(amount>p.balance)return;
   current.currentBid=amount;current.currentBidder=p.name;current.currentBidderId=myId;
   if(current.movie.endsAt-now<5000)current.movie.endsAt=now+5000;
   return current;
 });
 if(!result.committed)$('msg').textContent='❌ Bid rejected — someone bid first or balance is insufficient.';
};
$('custom').onclick=()=>{const v=Number(prompt('Enter your bid'));if(v)window.bid(v)};
$('create').onclick=async()=>{
 roomCode=code();role='host';myId='host';myName='Host';
 await set(roomRef(),{hostId:'host',players:{},movie:null,currentBid:0,currentBidder:null,createdAt:Date.now()});
 show('host');subscribe();
};
$('join').onclick=async()=>{
 const n=$('name').value.trim(),c=$('code').value.trim().toUpperCase();if(!n||!c)return alert('Enter name and room code.');
 roomCode=c;myName=n;myId=playerId();
 const snap=await new Promise(resolve=>onValue(roomRef(),s=>resolve(s),{onlyOnce:true}));
 if(!snap.exists())return alert('Room not found.');
 role='player';await update(ref(db,'rooms/'+roomCode+'/players/'+myId),{id:myId,name:n,balance:120,wins:0});
 show('player');subscribe();
};
$('startBtn').onclick=()=>{
 if(role!=='host')return;const name=$('mname').value.trim();if(!name)return alert('Enter movie name.');
 const secs=Math.max(5,Number($('seconds').value)||20),start=Number($('start').value)||0, file=$('poster').files[0];
 const save=poster=>update(roomRef(),{movie:{name,startBid:start,endsAt:Date.now()+secs*1000,poster:poster||''},currentBid:start,currentBidder:null,currentBidderId:null});
 if(file){const r=new FileReader();r.onload=()=>save(r.result);r.readAsDataURL(file)}else save('');
};
$('resetBtn').onclick=()=>update(roomRef(),{movie:null,currentBid:0,currentBidder:null,currentBidderId:null});
const q=new URLSearchParams(location.search);if(q.get('room'))$('code').value=q.get('room');
setInterval(async()=>{
 if(!data?.movie||role!=='host')return;
 if(Date.now()>=data.movie.endsAt){
   const r=ref(db,'rooms/'+roomCode);await runTransaction(r,current=>{
     if(!current?.movie||Date.now()<current.movie.endsAt)return;
     if(current.currentBidderId&&current.players?.[current.currentBidderId]){
       const p=current.players[current.currentBidderId],price=current.currentBid??current.movie.startBid;
       p.balance=Math.max(0,p.balance-price);p.wins=(p.wins||0)+1;
       p.movies=p.movies||[];p.movies.push({name:current.movie.name,price});
     }
     current.lastSale={movie:current.movie.name,winner:current.currentBidder||'No sale',price:current.currentBid??current.movie.startBid};
     current.movie=null;current.currentBid=0;current.currentBidder=null;current.currentBidderId=null;return current;
   });
 }
},500);
setInterval(()=>{if(role==='player')renderPlayer()},500);
show('home');
