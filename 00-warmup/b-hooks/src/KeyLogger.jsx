import { useEffect, useState } from "react"


export default function KeyLogger(){

    const [lastKey, setLastKey] = useState('');

    useEffect(() => {
        const onKey = (e) => {
            console.log(e.key);
            setLastKey(e.key);
        }

        window.addEventListener('keydown', onKey);

        return () => window.removeEventListener('keydown', onKey);
    }, [])

    return(
        <>
            <p>Last Key: {lastKey}</p>
        </>
    )
}