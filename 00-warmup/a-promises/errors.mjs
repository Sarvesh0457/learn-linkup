const fakeRequest = (request) => {
    return new Promise((resolve, reject) => {
        const wait = Math.floor(Math.random() * 600) + 200;
        setTimeout(() => {
            if (Math.random() < 0.3) {
                reject(new Error(`${request} failed`));
            } else {
                resolve(`${request} ok`);
                console.log(`${request} completed in ${wait}ms`);
            }
        }, wait);
    });
}

try{
    const req1 = await fakeRequest("Request 1");
    const req2 = await fakeRequest("Request 2");
    const req3 = await fakeRequest("Request 3");
    console.log(req1, req2, req3);
}catch(e){
    console.error(e.message);
}

await Promise.all([
    fakeRequest("Request A"),
    fakeRequest("Request B"),
    fakeRequest("Request C"),
    fakeRequest("Request D"),
    fakeRequest("Request E")
])
    .then(results => {
        console.log("All requests succeeded:", results);
    })
    .catch(error => {
        console.error("One of the requests failed:", error.message);
    });

await Promise.allSettled([
    fakeRequest("Request F"),
    fakeRequest("Request G"),
    fakeRequest("Request H"),
    fakeRequest("Request I"),
    fakeRequest("Request J")
])
    .then(results => {
        console.log("All requests settled:", results);
    })