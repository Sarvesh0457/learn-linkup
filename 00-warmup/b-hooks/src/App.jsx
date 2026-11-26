import './App.css'
import Clock from './Clock.jsx'
import { useState } from 'react'
import StaleCounter from './StaleCounter.jsx';

function App() {

  const [toggle, setToggle] = useState(true);

  const handleButton = () => {
    setToggle(change => !change);
  }

  return (
    <main className="page">
      <header>
        <h1 className="page-title">Lesson 0 · React hooks</h1>
        <p className="page-subtitle">Open the console (F12) to see the logs.</p>
      </header>

      <section className="card">
        <h2>Task 0.4 · Clock</h2>
        <p className="hint">useEffect + setInterval, cleaned up when hidden</p>
        <div className="demo">{toggle ? <Clock /> : <p className="muted">Clock hidden</p>}</div>
        <button onClick={handleButton}>{toggle ? 'Hide clock' : 'Show clock'}</button>
      </section>

      <section className="card">
        <h2>Task 0.5 · Stale counter</h2>
        <p className="hint">The console logs the number every 2 seconds</p>
        <StaleCounter />
      </section>
    </main>
  )
}

export default App
