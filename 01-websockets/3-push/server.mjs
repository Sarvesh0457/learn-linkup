import {WebSocketServer} from 'ws';

const wss = new WebSocketServer({ port: 8080 });

wss.on('connection', (socket) => {
    console.log('Client connected');
    
    const interval = setInterval(() => {
        socket.send(new Date().toLocaleTimeString());
    }, 1000);

    socket.on('close', () => {
        console.log('Client disconnected');
        console.log('timer stopped');
        clearInterval(interval);
    });
});

console.log('WebSocket server is running on ws://localhost:8080');