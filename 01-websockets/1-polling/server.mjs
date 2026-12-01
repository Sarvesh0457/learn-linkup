import {createServer} from 'node:http';
import { readFile } from 'node:fs/promises';

const app = createServer(async (req,res) => {
    if(req.url === "/time"){
        res.statusCode = 200;
        res.setHeader('Content-Type', 'text/plain');
        res.end(new Date().toLocaleTimeString());

    }else if(req.url === "/"){
        res.statusCode = 200;
        res.setHeader('Content-Type', 'text/html');
        const content = await readFile('index.html');
        res.end(content);

    }else{
        res.statusCode = 404;
        res.end('Not Found');
        
    }
});

app.listen(3000);
console.log('server is running on port 3000');