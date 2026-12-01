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
            const obj = JSON.parse(data);
            console.log('Received message:', obj);
            broadcast(obj);

        } catch (error) {
            console.error('Error parsing message:', error);
        }
    })
});

server.listen(3000);