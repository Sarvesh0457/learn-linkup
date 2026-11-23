

const wait = (ms, msg) => {
    return new Promise((resolve) => {
        setTimeout(() => {
            console.log(msg);
            resolve();
        }, ms);
    });
};

let startTime = Date.now();

const start = async () => {
    console.log(`start`);
    await wait(1000, '1 second later');
    await wait(1000, '2 seconds later');

    console.log(`waits done: ${Date.now() - startTime} ms`);

    startTime = Date.now();
    console.log('3 waits:');

    await Promise.all([
        wait(1000, '1 second later'),
        wait(2000, '2 seconds later'),
        wait(3000, '3 seconds later'),
    ]);

    console.log(`waits done: ${Date.now() - startTime} ms`);
}


start();