
const express = require('express');
const http = require('http');
const cors = require('cors');
const { Server } = require('socket.io');
const { v4: uuidv4 } = require('uuid');

const PORT = process.env.PORT || 3001;
const ORIGIN = process.env.CLIENT_ORIGIN || "*";

const app = express();
app.use(cors({ origin: ORIGIN }));
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: ORIGIN, methods: ['GET','POST'] } });

// ---- Data ----
const CATEGORIES = {
  "Países": [
    "Argentina","Brasil","Chile","Uruguay","Paraguay","Bolivia","Perú","Colombia","Venezuela","México","Estados Unidos","Canadá","España","Portugal","Francia","Italia","Alemania","Inglaterra","Países Bajos","Bélgica","Suiza","Austria","Suecia","Noruega","Dinamarca","Finlandia","Irlanda","Grecia","Turquía","Rusia","Ucrania","Polonia","República Checa","Hungría","Rumania","Croacia","Serbia","Bulgaria","Marruecos","Argelia","Egipto","Sudáfrica","Nigeria","Kenia","Etiopía","Arabia Saudita","Emiratos Árabes Unidos","Qatar","China","Japón","Corea del Sur","India","Tailandia","Indonesia","Filipinas","Vietnam","Australia","Nueva Zelanda","Israel","Singapur"
  ],
  "Futbolistas (actualidad)": [
    "Lionel Messi","Cristiano Ronaldo","Kylian Mbappé","Erling Haaland","Neymar","Kevin De Bruyne","Luka Modrić","Robert Lewandowski","Harry Kane","Mohamed Salah","Jude Bellingham","Vinícius Júnior","Rodrygo","Federico Valverde","Bernardo Silva","Phil Foden","Bukayo Saka","Martin Ødegaard","Bruno Fernandes","Casemiro","Antoine Griezmann","Ousmane Dembélé","João Félix","João Cancelo","Rúben Dias","Achraf Hakimi","Marquinhos","Virgil van Dijk","Trent Alexander-Arnold","Andrew Robertson","Alisson Becker","Ederson","Thibaut Courtois","Marc-André ter Stegen","Mike Maignan","Gianluigi Donnarumma","Pedri","Gavi","Frenkie de Jong","Ilkay Gündogan","Toni Kroos","Eduardo Camavinga","Aurélien Tchouaméni","Jamal Musiala","Kai Havertz","Niklas Süle","Joshua Kimmich","Leroy Sané","Kingsley Coman","Rafael Leão","Khvicha Kvaratskhelia","Victor Osimhen","Paulo Dybala","Lautaro Martínez","Ángel Di María","Enzo Fernández","Alexis Mac Allister","Julián Álvarez","Rodri","Yassine Bounou","Antony","Raphinha","Gabriel Martinelli","Gabriel Jesus","Richarlison","Bruno Guimarães","Endrick","Alejandro Garnacho","Lisandro Martínez","Cristian Romero","Nicolás Otamendi","Ronald Araújo","Darwin Núñez","Federico Chiesa","Nicolo Barella","Sandro Tonali","Declan Rice","Mason Mount","Reece James","Kyle Walker","João Palhinha","Son Heung-min","Kim Min-jae","Takefusa Kubo","Christian Pulisic","Weston McKennie","Gio Reyna","Alphonso Davies","Jonathan David","Hirving Lozano","Santiago Giménez","Guillermo Ochoa","Luis Díaz","James Rodríguez","Randal Kolo Muani","Christopher Nkunku","Dominik Szoboszlai"
  ],
  "Futbolistas – vieja época": [
    "Diego Maradona","Pelé","Johan Cruyff","Franz Beckenbauer","Michel Platini","Zinedine Zidane","Ronaldo Nazário","Ronaldinho","Rivaldo","Romário","Roberto Baggio","Paolo Maldini","Franco Baresi","Andrea Pirlo","Alessandro Del Piero","Francesco Totti","Thierry Henry","Dennis Bergkamp","Patrick Vieira","Eric Cantona","George Best","Bobby Charlton","Gary Lineker","Alan Shearer","Gerd Müller","Lothar Matthäus","Oliver Kahn","Sepp Maier","Ruud Gullit","Marco van Basten","Frank Rijkaard","Hristo Stoichkov","Emilio Butragueño","Raúl","Iker Casillas","Fernando Hierro","Xavi","Andrés Iniesta","Carles Puyol","Pep Guardiola","Luis Figo","Deco","Kaká","Cafú","Roberto Carlos","Dunga","Zico","Sócrates","Mario Kempes","Daniel Passarella"
  ],
  "Equipos de fútbol": [
    "Real Madrid","Barcelona","Manchester United","Manchester City","Liverpool","Arsenal","Chelsea","Tottenham","Newcastle United","Bayern Múnich","Borussia Dortmund","PSG","Juventus","Inter de Milán","AC Milan","Napoli","Roma","Atlético de Madrid","Sevilla","Benfica","Porto","Sporting de Lisboa","Ajax","Feyenoord","PSV Eindhoven","Olympique de Marsella","Lyon","Monaco","Galatasaray","Fenerbahçe","Besiktas","Celtic","Rangers","Boca Juniors","River Plate","Flamengo","Palmeiras","Corinthians","Santos","América de México","Tigres UANL"
  ],
  "Cantantes argentinos": [
    "Tini Stoessel","Duki","Bizarrap","Nathy Peluso","Nicki Nicole","Wos","Abel Pintos","Soda Stereo","Lali","Emilia","Maria Becerra","Tiago PZK","KHEA","FMK","YSY A","Trueno","Paulo Londra","Rodrigo","Carlos \"La Mona\" Jiménez","Charly García","Fito Páez","Andrés Calamaro","Babasonicos","Los Fabulosos Cadillacs","Los Auténticos Decadentes","Patricio Rey y sus Redonditos de Ricota","Ciro y los Persas","La Vela Puerca","No Te Va Gustar","Soledad Pastorutti","Luciano Pereyra","Diego Torres","Axel","Valeria Lynch"
  ]
};

function normalize(s){
  return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}
function choice(arr){ return arr[Math.floor(Math.random()*arr.length)]; }

// Bot helpers
function botClue({isImpostor, secretWord}){
  if (isImpostor) return choice([
    "No lo tengo tan claro...",
    "Podría ser varias cosas.",
    "No quiero spoilear, escucho ideas.",
    "Es muy conocido, eso seguro."
  ]);
  if (secretWord && secretWord.length >= 4 && Math.random() < 0.5) {
    const mid = secretWord.slice(1,-1);
    const masked = secretWord[0] + "*".repeat(Math.max(1, mid.length)) + secretWord.slice(-1);
    return `Pista: ${masked}`;
  }
  return choice([
    "Es muy popular.",
    "Lo relaciono con fama.",
    "Se ve/escucha mucho.",
    "Casi todos lo conocen."
  ]);
}
function botVote({playerIds, selfId}){
  const others = playerIds.filter(x => x !== selfId);
  return choice(others);
}

// Room state
/**
 * room = {
 *  id, hostId, status, category, secretWord,
 *  players: { [id]: { id, name, isBot, isImpostor } },
 *  order: string[], turnIndex: number,
 *  messages: [], votes: {},
 *  public: boolean,  // public matchmaking?
 *  targetPlayers: number,
 *  timers: { turn, vote, start }, turnEndsAt, voteEndsAt,
 *  autoStartAt,         // timestamp for private 120s start
 * }
 */
const rooms = {};
let publicWaitingRoomId = null;

function emitRoom(roomId){
  const r = rooms[roomId]; if (!r) return;
  const payload = {
    id: r.id, status: r.status, hostId: r.hostId,
    category: r.category,
    secretWord: r.status === 'reveal' ? r.secretWord : undefined,
    players: Object.values(r.players).map(p => ({ id:p.id, name:p.name, isBot:p.isBot, isImpostor: r.status==='reveal' ? p.isImpostor : undefined })),
    order: r.order, turnIndex: r.turnIndex,
    messages: r.messages, votes: r.votes,
    turnEndsAt: r.turnEndsAt || null, voteEndsAt: r.voteEndsAt || null,
    autoStartAt: r.autoStartAt || null,
    public: !!r.public, targetPlayers: r.targetPlayers || null
  };
  io.to(roomId).emit('room_state', payload);
}

function createRoom({hostId, category='Países', targetPlayers=7, isPublic=false}){
  const id = uuidv4().slice(0,6);
  rooms[id] = {
    id, hostId, status: 'lobby', category, secretWord: null,
    players: {}, order: [], turnIndex: 0,
    messages: [], votes: {},
    public: isPublic, targetPlayers,
    timers: {}, turnEndsAt: null, voteEndsAt: null,
    autoStartAt: null
  };
  return rooms[id];
}

function fillBots(room, target){
  const current = Object.keys(room.players).length;
  const need = Math.max(0, target - current);
  for (let i=0;i<need;i++){
    const id = `bot_${uuidv4().slice(0,8)}`;
    room.players[id] = { id, name: `🤖 Bot ${i+1}`, isBot: true, isImpostor: false };
  }
}

function assignImpostorsAndOrder(room, impostorsCount){
  const ids = Object.keys(room.players);
  for (let i=ids.length-1; i>0; i--){
    const j = Math.floor(Math.random()*(i+1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  room.order = ids;
  const impostorIdx = new Set(ids.slice(0, impostorsCount));
  ids.forEach(id => room.players[id].isImpostor = impostorIdx.has(id));
}

const TURN_MS = 30_000;
const VOTE_MS = 45_000;
const PUBLIC_WAIT_MS = 10_000;  // start public after 10s if not full

function clearTimer(room, key){ if (room.timers[key]) { clearTimeout(room.timers[key]); room.timers[key]=null; } }
function startTurnTimer(room){
  clearTimer(room, 'turn');
  room.turnEndsAt = Date.now() + TURN_MS;
  room.timers.turn = setTimeout(()=>{
    if (room.status !== 'round') return;
    room.turnIndex += 1;
    if (room.turnIndex >= room.order.length){
      room.status = 'voting';
      room.turnEndsAt = null;
      emitRoom(room.id);
      startVoteTimer(room);
      maybeRunBotVoting(room);
    } else {
      emitRoom(room.id);
      maybeRunBotTurn(room);
    }
  }, TURN_MS);
}
function startVoteTimer(room){
  clearTimer(room, 'vote');
  room.voteEndsAt = Date.now() + VOTE_MS;
  room.timers.vote = setTimeout(()=>{
    if (room.status !== 'voting') return;
    const ids = room.order;
    for (const id of ids){
      if (!room.votes[id]){
        room.votes[id] = botVote({ playerIds: ids, selfId: id });
      }
    }
    room.status = 'reveal';
    room.voteEndsAt = null;
    emitRoom(room.id);
  }, VOTE_MS);
}

function maybeRunBotTurn(room){
  const currentId = room.order[room.turnIndex];
  const p = room.players[currentId];
  if (!p) return;
  if (p.isBot && room.status === 'round'){
    const text = botClue({ isImpostor: p.isImpostor, secretWord: room.secretWord });
    room.messages.push({ playerId: currentId, text, ts: Date.now() });
    room.turnIndex += 1;
    if (room.turnIndex >= room.order.length){
      room.status = 'voting';
      room.turnEndsAt = null;
      emitRoom(room.id);
      startVoteTimer(room);
      maybeRunBotVoting(room);
    } else {
      emitRoom(room.id);
      setTimeout(()=>maybeRunBotTurn(room), 400);
    }
  } else if (room.status === 'round'){
    startTurnTimer(room);
  }
}
function maybeRunBotVoting(room){
  if (room.status !== 'voting') return;
  const ids = room.order;
  for (const id of ids){
    const p = room.players[id];
    if (p.isBot && !room.votes[id]){
      room.votes[id] = botVote({ playerIds: ids, selfId: id });
    }
  }
  emitRoom(room.id);
  if (Object.keys(room.votes).length >= ids.length){
    room.status = 'reveal';
    room.voteEndsAt = null;
    emitRoom(room.id);
  }
}

function startGame(room, impostors=1){
  const words = CATEGORIES[room.category] || [];
  room.secretWord = choice(words);
  assignImpostorsAndOrder(room, Math.max(1, Math.min(impostors, Object.keys(room.players).length-1)));
  room.turnIndex = 0;
  room.messages = [];
  room.votes = {};
  room.status = 'round';
  emitRoom(room.id);
  maybeRunBotTurn(room);
}

// ---- Matchmaking (public) ----
function getOrCreatePublicWaitingRoom(){
  if (publicWaitingRoomId && rooms[publicWaitingRoomId] && rooms[publicWaitingRoomId].status === 'lobby'){
    return rooms[publicWaitingRoomId];
  }
  const r = createRoom({ hostId: 'server', category: 'Países', targetPlayers: 5, isPublic: true });
  publicWaitingRoomId = r.id;
  // Start timer to auto-start after PUBLIC_WAIT_MS
  r.timers.start = setTimeout(()=>{
    if (r.status !== 'lobby') return;
    fillBots(r, 5);
    startGame(r, 1);
    publicWaitingRoomId = null;
  }, PUBLIC_WAIT_MS);
  return r;
}

// ---- IO ----
io.on('connection', (socket) => {
  // OFFLINE: no server needed

  // PUBLIC JOIN
  socket.on('join_public', ({ name }) => {
    const room = getOrCreatePublicWaitingRoom();
    socket.join(room.id);
    room.players[socket.id] = { id: socket.id, name: (name||'Anónimo'), isBot: false, isImpostor: false };
    emitRoom(room.id);
    // Start instantly if full
    if (Object.keys(room.players).length >= 5){
      clearTimeout(room.timers.start);
      fillBots(room, 5); // probably already 5, but just in case
      startGame(room, 1);
      publicWaitingRoomId = null;
    }
  });

  // PRIVATE CREATE
  socket.on('create_private', ({ name, category='Países', impostors=1 }) => {
    const room = createRoom({ hostId: socket.id, category, targetPlayers: null, isPublic: false });
    socket.join(room.id);
    room.players[socket.id] = { id: socket.id, name: (name||'Anónimo'), isBot: false, isImpostor: false };
    // Auto start after 120s if host doesn't start
    room.autoStartAt = Date.now() + 120_000;
    room.timers.start = setTimeout(()=>{
      if (room.status !== 'lobby') return;
      startGame(room, impostors);
    }, 120_000);
    emitRoom(room.id);
    io.to(socket.id).emit('room_created', { roomId: room.id });
  });

  // PRIVATE JOIN
  socket.on('join_private', ({ roomId, name }) => {
    const room = rooms[roomId];
    if (!room || room.public) { socket.emit('error_msg', { message: 'Sala privada inexistente.' }); return; }
    if (room.status !== 'lobby'){ socket.emit('error_msg', { message: 'La partida ya empezó.' }); return; }
    socket.join(room.id);
    room.players[socket.id] = { id: socket.id, name: (name||'Anónimo'), isBot: false, isImpostor: false };
    emitRoom(room.id);
  });

  // START (host only) for private
  socket.on('start_private', ({ roomId, impostors=1 }) => {
    const room = rooms[roomId];
    if (!room || room.public) return;
    if (socket.id !== room.hostId) return;
    clearTimeout(room.timers.start);
    startGame(room, impostors);
  });

  // SUBMIT CLUE (anti-spoiler)
  socket.on('submit_clue', ({ roomId, text }) => {
    const room = rooms[roomId];
    if (!room || room.status !== 'round') return;
    const currentId = room.order[room.turnIndex];
    if (socket.id !== currentId) return;
    const msg = String(text||'').slice(0,150);
    const nMsg = normalize(msg);
    const nSecret = normalize(room.secretWord||'');
    const re = new RegExp(`\\b${nSecret.replace(/[.*+?^${}()|[\\]\\\\]/g, '\\\\$&')}\\b`);
    if (nSecret && re.test(nMsg)){
      io.to(socket.id).emit('error_msg', { message: 'No podés decir la palabra exacta.' });
      return;
    }
    room.messages.push({ playerId: socket.id, text: msg, ts: Date.now() });
    room.turnIndex += 1;
    if (room.turnIndex >= room.order.length){
      room.status = 'voting';
      room.turnEndsAt = null;
      emitRoom(room.id);
      startVoteTimer(room);
      maybeRunBotVoting(room);
    } else {
      emitRoom(room.id);
      maybeRunBotTurn(room);
    }
  });

  // VOTE
  socket.on('cast_vote', ({ roomId, targetId }) => {
    const room = rooms[roomId];
    if (!room || room.status !== 'voting') return;
    if (!room.players[socket.id]) return;
    if (!room.players[targetId]) return;
    room.votes[socket.id] = targetId;
    emitRoom(room.id);
    if (Object.keys(room.votes).length >= room.order.length){
      room.status = 'reveal';
      room.voteEndsAt = null;
      emitRoom(room.id);
    }
  });

  // NEXT ROUND (host only, both modes)
  socket.on('next_round', ({ roomId }) => {
    const room = rooms[roomId];
    if (!room) return;
    if (!room.public && socket.id !== room.hostId) return; // private: only host
    if (room.public && room.status !== 'reveal') return;
    // new secret, same players, same impostors count (=1 for public, keep count for private by recomputing from prev state)
    const impostors = room.public ? 1 : Math.max(1, Math.min(1, Object.keys(room.players).length-1));
    const words = CATEGORIES[room.category] || [];
    room.secretWord = choice(words);
    assignImpostorsAndOrder(room, impostors);
    room.turnIndex = 0;
    room.messages = [];
    room.votes = {};
    room.status = 'round';
    emitRoom(room.id);
    maybeRunBotTurn(room);
  });

  // DISCONNECT
  socket.on('disconnect', () => {
    for (const id of Object.keys(rooms)){
      const r = rooms[id];
      if (r.players[socket.id]){
        delete r.players[socket.id];
        r.order = r.order.filter(x => x !== socket.id);
        if (r.hostId === socket.id){
          const first = Object.keys(r.players)[0];
          r.hostId = first || null;
        }
        emitRoom(id);
        if (Object.keys(r.players).length === 0){
          if (r.timers.turn) clearTimeout(r.timers.turn);
          if (r.timers.vote) clearTimeout(r.timers.vote);
          if (r.timers.start) clearTimeout(r.timers.start);
          delete rooms[id];
          if (publicWaitingRoomId === id) publicWaitingRoomId = null;
        }
      }
    }
  });
});

app.get('/', (_, res)=> res.send('Impostor Integrado Server OK'));
server.listen(PORT, ()=> console.log(`Server http://localhost:${PORT}`));
