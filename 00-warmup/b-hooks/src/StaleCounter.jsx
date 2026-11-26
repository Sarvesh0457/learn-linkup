import { useEffect, useRef, useState } from "react"


// 1st question
// export default function StaleCounter(){

//     const [number, setNumber] = useState(0);

//     useEffect(() => {
//         const interval = setInterval(() => {
//             console.log(number);
//         }, 2000);

//         return () => clearInterval(interval);

//     }, [])

//     const handleCount = () => {
//         setNumber(num => num+1);
//     }

//     return (
//         <>
//             <h1>{number}</h1>
//             <button onClick={handleCount}>+ 1</button>
//         </>
//     )
// }

//2nd question
export default function StaleCounter(){

    const [number, setNumber] = useState(0);
    const num = useRef(number);

    useEffect(() => {
        num.current = number;
    }, [number])

    useEffect(() => {
        const interval = setInterval(() => {
            console.log(num.current);
        }, 2000);

        return () => clearInterval(interval);

    }, [])

    const handleCount = () => {
        setNumber(numb => numb+1);
    }

    return (
        <>
            <h1>{number}</h1>
            <button onClick={handleCount}>+ 1</button>
        </>
    )
}