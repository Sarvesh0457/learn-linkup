import './App.css'
import Clock from './Clock.jsx'
import { useState } from 'react'

function App() {

  const [toggle, setToggle] = useState(true);

  const handleButton = () => {
    setToggle(change => !change);
  }

  return (
    <>
      {toggle && <Clock />}

      <button onClick={handleButton}>Show And Hide Clock</button>
    </>
  )
}

export default App
