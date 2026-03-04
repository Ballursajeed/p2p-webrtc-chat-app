let socket;
let peerConnection;
let dataChannel;

const config = {
  iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
};

function setupDataChannel() {
  dataChannel.onopen = () => {
    document.getElementById("chat").style.display = "block";
  };

  dataChannel.onmessage = (event) => {
    const msgDiv = document.getElementById("messages");
    msgDiv.innerHTML += `<div>Peer: ${event.data}</div>`;
  };
}

function sendMessage() {
  const input = document.getElementById("message");
  dataChannel.send(input.value);

  const msgDiv = document.getElementById("messages");
  msgDiv.innerHTML += `<div>You: ${input.value}</div>`;
  input.value = "";
}

function createPeerConnection() {
  peerConnection = new RTCPeerConnection(config);

  peerConnection.onicecandidate = (event) => {
    if (event.candidate) {
      socket.send(
        JSON.stringify({ type: "candidate", candidate: event.candidate })
      );
    }
  };

  peerConnection.ondatachannel = (event) => {
    dataChannel = event.channel;
    setupDataChannel();
  };
}

 function createOffer() {
  dataChannel = peerConnection.createDataChannel("chat");
  setupDataChannel();

  peerConnection.createOffer().then((offer) => {
  peerConnection.setLocalDescription(offer);
    socket.send(JSON.stringify({ type: "offer", offer }));
  });
}

function joinRoom() {
  const roomId = document.getElementById("room").value;

  socket = new WebSocket("ws://localhost:3000");

  socket.onopen = () => {
    socket.send(JSON.stringify({ type: "join", roomId }));
  };

  socket.onmessage = async (event) => {
    const data = JSON.parse(event.data);

    if (data.type === "ready") {
      createPeerConnection();
      createOffer();
    }

    if (data.type === "offer") {
      createPeerConnection();
      await peerConnection.setRemoteDescription(data.offer);
      const answer = await peerConnection.createAnswer();
      await peerConnection.setLocalDescription(answer);
      socket.send(JSON.stringify({ type: "answer", answer }));
    }

    if (data.type === "answer") {
      await peerConnection.setRemoteDescription(data.answer);
    }

    if (data.type === "candidate") {
      await peerConnection.addIceCandidate(data.candidate);
    }
  };
}