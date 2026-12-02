import {WebSocketServer, WebSocket} from 'ws';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';

const server = createServer(async (req, res) => {
    if(req.url === '/'){
        res.statusCode = 200;
        res.setHeader('Content-Type', 'text/html');
        const response = await readFile('index.html');
        res.end(response);
    }else{
        res.statusCode = 404;
        res.end('Page not found');
    }
});

const wss = new WebSocketServer({ server });

const broadcast = (obj) => {
    wss.clients.forEach(client => {
        if(client.readyState === WebSocket.OPEN){
            client.send(JSON.stringify(obj));
        }
    });
}

wss.on('connection', (socket) => {
    console.log('New client connected');

    socket.on('message', (data) => {
        try{
            const message = JSON.parse(data.toString());
            if(message.type === 'join'){
                if(!socket.name) {
                    socket.name = message.name;
                    broadcast({ type: 'join', name: socket.name, text: `${socket.name} has joined the chat` });
                }
            } else if(message.type === 'chat' && socket.name) {
                broadcast({ type: 'chat', name: socket.name, text: message.text });
            }
        } catch (error) {
            console.error('Error parsing message:', error);
        }
    })

    socket.on('close', () => {
        console.log('Client disconnected');
        if(socket.name){
            broadcast({ type: 'leave', name: socket.name, text: `${socket.name} has left the chat` });
        }
    });
});

server.listen(3000);