import {createServer} from 'node:http';

const app = createServer((req,res) => {
    if(req.url == "/time"){
        res.statusCode = 404;
        res.end(new Date().toLocaleTimeString());
    }else if(req.url == "/"){

    }else{
        res.statusCode = 404;
        res.end('Not Found');
    }
});

app.listen(3000);
console.log('server is running on port 3000');