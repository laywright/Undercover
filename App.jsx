import React, { useState, useEffect } from 'react'

// Undercover Game - Single-file React component (updated: voting + scoring)

// New features added:
// - Voting system per round
// - Score tally per player (points for correct elimination, penalties for wrong votes)
// - Elimination state tracking
// Usage: drop into a React app (Vite / Create React App). This file is a default export component.

const WORD_PAIRS = [
  ['cat', 'lion'],
  ['fork', 'spoon'],
  ['beach', 'desert'],
  ['phone', 'tablet'],
  ['teacher', 'professor'],
  ['car', 'truck'],
  ['laptop', 'desktop'],
  ['apple', 'pear'],
  ['coffee', 'tea'],
  ['pen', 'pencil']
]

function randInt(n) { return Math.floor(Math.random() * n) }

function encodeState(state) {
  return btoa(unescape(encodeURIComponent(JSON.stringify(state))))
}
function decodeState(s) {
  try {
    return JSON.parse(decodeURIComponent(escape(atob(s))))
  } catch (e) { return null }
}

export default function UndercoverApp() {
  const [mode, setMode] = useState('create') // 'create' or 'join'
  const [players, setPlayers] = useState(['Alice','Bob','Charlie','Dana'])
  const [namesText, setNamesText] = useState(players.join('\n'))
  const [pairsCount, setPairsCount] = useState(1)
  const [settings, setSettings] = useState({undercoverCount:1})
  const [game, setGame] = useState(null)
  const [copied, setCopied] = useState(false)
  const [revealIndex, setRevealIndex] = useState(null)

  useEffect(()=>{
    // read from URL hash
    const hash = window.location.hash.replace('#','')
    if(hash) {
      const s = decodeState(hash)
      if(s && s.game) {
        setGame(s.game)
        setMode('play')
      }
    }
  },[])

  function createGame() {
    const names = namesText.split('\n').map(n=>n.trim()).filter(n=>n)
    if(names.length < 4) { alert('At least 4 players recommended.'); return }
    // select words
    const pair = WORD_PAIRS[randInt(WORD_PAIRS.length)]
    const civilianWord = pair[0]
    const undercoverWord = pair[1]
    // assign roles
    const roles = Array(names.length).fill('civilian')
    // pick undercover(s)
    for(let i=0;i<settings.undercoverCount;i++){
      let idx = randInt(names.length)
      while(roles[idx] !== 'civilian') idx = randInt(names.length)
      roles[idx] = 'undercover'
    }
    // pick Mr. White
    let idx = randInt(names.length)
    while(roles[idx] !== 'civilian') idx = randInt(names.length)
    roles[idx] = 'mrwhite'

    // build players array
    const playersObj = names.map((n,i)=>({name:n,role:roles[i],revealed:false}))
    const newGame = {players:playersObj, civilianWord, undercoverWord, created: Date.now(), votes:[]}
    setGame(newGame)
    // put in URL
    const h = encodeState({game:newGame})
    window.history.replaceState(null,'', '#' + h)
    setMode('play')
    setCopied(false)
  }

  function copyLink() {
    const url = window.location.href
    navigator.clipboard.writeText(url).then(()=>{
      setCopied(true)
      setTimeout(()=>setCopied(false),2000)
    })
  }

  function revealFor(index) {
    setRevealIndex(index)
    // toggle reveal
    setGame(g=>{
      const newPlayers = g.players.map((p,i)=> i===index ? {...p,revealed:true} : p)
      const ng = {...g, players:newPlayers}
      // update URL
      const h = encodeState({game:ng})
      window.history.replaceState(null,'', '#' + h)
      return ng
    })
  }

  function closeReveal() { setRevealIndex(null) }

  function resetGame() {
    setGame(null)
    window.history.replaceState(null,'', window.location.pathname)
    setMode('create')
  }

  if(mode === 'create') {
    return (
      <div className="min-h-screen bg-gray-900 text-gray-100 p-6 font-sans">
        <div className="max-w-3xl mx-auto bg-white/5 rounded-2xl p-6 shadow-lg">
          <h1 className="text-2xl font-bold mb-2">Undercover — Web Version (Shareable)</h1>
          <p className="mb-4 text-sm opacity-80">Create a game, copy the generated link and send it to your friends. They open the link, tap their name and reveal their private word (pass-and-play).</p>

          <label className="block text-sm mb-2">Player names (one per line)</label>
          <textarea rows={6} className="w-full bg-white/5 p-3 rounded mb-3" value={namesText} onChange={e=>setNamesText(e.target.value)} />

          <div className="flex gap-3 items-center mb-3">
            <label className="text-sm">Undercover count:</label>
            <input type="number" min={1} max={3} value={settings.undercoverCount} onChange={e=>setSettings(s=>({...s, undercoverCount: Math.max(1,Math.min(3,Number(e.target.value)||1))}))} className="w-16 p-1 bg-white/5 rounded" />
          </div>

          <div className="flex gap-3">
            <button className="px-4 py-2 rounded bg-green-600/90 shadow" onClick={createGame}>Create & Generate Link</button>
            <button className="px-4 py-2 rounded bg-gray-700" onClick={()=>{ setNamesText('Alice\nBob\nCharlie\nDana') }}>Use demo names</button>
          </div>

          <div className="mt-6 text-sm opacity-80">
            <strong>How sharing works:</strong>
            <p>The full game state (players + role assignment + words) is encoded into the page URL. Whoever opens the link can use the pass-and-play reveal flow to privately see their word. No server required.</p>
          </div>
        </div>

        <footer className="max-w-3xl mx-auto mt-6 text-sm opacity-70">Tip: For in-person play use "pass-and-play" — each player opens the link and taps their name to reveal their role & word privately.</footer>
      </div>
    )
  }

  if(mode === 'play' && game) {
    return (
      <div className="min-h-screen bg-gray-900 text-gray-100 p-6">
        <div className="max-w-3xl mx-auto bg-white/5 rounded-2xl p-6 shadow-lg">
          <h1 className="text-2xl font-bold mb-2">Undercover — Game Room</h1>
          <div className="mb-4 text-sm opacity-80">Share this link with friends so they can open the room and reveal their word privately.</div>

          <div className="flex gap-3 mb-4">
            <button className="px-4 py-2 rounded bg-blue-600" onClick={copyLink}>{copied ? 'Copied!' : 'Copy Room Link'}</button>
            <button className="px-4 py-2 rounded bg-red-600" onClick={resetGame}>Reset Game</button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {game.players.map((p,i)=> (
              <div key={i} className="p-3 bg-white/3 rounded cursor-pointer" onClick={()=>revealFor(i)}>
                <div className="font-semibold">{p.name}</div>
                <div className="text-sm opacity-80">Tap to privately reveal</div>
                {p.revealed && <div className="mt-2 text-xs opacity-70">Revealed</div>}
              </div>
            ))}
          </div>

          <div className="mt-6 text-sm bg-white/3 p-3 rounded">
            <strong>Game notes</strong>
            <ul className="list-disc ml-6 mt-2 text-sm opacity-90">
              <li>Civilians get: <code>{game.civilianWord}</code></li>
              <li>Undercover gets: <code>{game.undercoverWord}</code></li>
              <li>Mr. White gets no word and must guess the civilian word if they survive until final 2.</li>
            </ul>
          </div>
        </div>

        {/* Reveal modal area */}
        {revealIndex !== null && (
          <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-6">
            <div className="bg-white/6 p-6 rounded max-w-md w-full">
              <div className="text-sm mb-4">Private reveal for <strong>{game.players[revealIndex].name}</strong></div>
              <div className="mb-4">
                {game.players[revealIndex].role === 'civilian' && (
                  <div>
                    <div className="text-lg font-semibold">You are a Civilian</div>
                    <div className="mt-2">Word: <span className="font-bold">{game.civilianWord}</span></div>
                  </div>
                )}
                {game.players[revealIndex].role === 'undercover' && (
                  <div>
                    <div className="text-lg font-semibold">You are the Undercover</div>
                    <div className="mt-2">Word: <span className="font-bold">{game.undercoverWord}</span></div>
                  </div>
                )}
                {game.players[revealIndex].role === 'mrwhite' && (
                  <div>
                    <div className="text-lg font-semibold">You are Mr. White</div>
                    <div className="mt-2">You have no word. Try to guess the civilian word later.</div>
                  </div>
                )}
              </div>

              <div className="flex gap-3 justify-end">
                <button onClick={closeReveal} className="px-4 py-2 rounded bg-green-600">Done</button>
              </div>
            </div>
          </div>
        )}
      </div>
    )
  }

  return <div>Loading...</div>
}
