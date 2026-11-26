import {useEffect, useState} from 'react';

export default function Clock(){
    const [time, setTime] = useState(new Date());

    useEffect(() => {
        console.log('Start');
        const interval = setInterval(() => {
            setTime(new Date());
        }, 1000);

        return (() => {
            clearInterval(interval)
            console.log('Stop');
        });
    }, []);

    return (
        <div>
            <h1>{time.toLocaleTimeString()}</h1>
        </div>
    )
}

