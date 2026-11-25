import {EventEmitter} from 'events';

const emitter = new EventEmitter();

const nextEvent = (emitter, name, timeout = 2000) => {
    return new Promise((resolve, reject) => {
        const onEvent = (msg) => {
            clearTimeout(timer);
            resolve(msg);
        }

        const timer = setTimeout(() =>{
            emitter.off(name, onEvent);
            reject(new Error("timed out"));
        }, timeout);
        emitter.once(name, onEvent);
    });
};

setTimeout(() => {
    emitter.emit('answer', 'hello');
}, 1000);

const ans = await nextEvent(emitter, 'answer', 2000);
console.log('Received answer:', ans);

try {
    const ans2 = await nextEvent(emitter, 'nothing', 500);
    console.log('Received answer:', ans2);
}catch(e) {
    console.log(e.message, emitter.listenerCount('nothing'));
}