import {createServer} from 'node:http';

const app = createServer((req,res) => {
    res.statusCode = 200;
    res.setHeader('content-Type', 'text/plain')
    res.end('welcome to india');
});

app.listen(3000);
console.log('server is running on port 3000');