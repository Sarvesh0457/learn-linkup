import {WebSocketServer} from 'ws';

const wss = new WebSocketServer({ port: 8080 });

wss.on('connection', (socket) => {
    console.log('Client connected');

    socket.send("Welcome to the WebSocket server!");

    socket.on('message', (msg) => {
        console.log('Message received:', msg.toString());
        socket.send('Message received: ' + msg.toString());
    });

    socket.on('close', () => {
        console.log('Client disconnected');
    })
});

console.log('WebSocket server is running on ws://localhost:8080');