import { useState, useEffect, useRef, useCallback } from 'react'

// Sample texts for different difficulty levels
const SAMPLE_TEXTS = {
  easy: [
    "The quick brown fox jumps over the lazy dog.",
    "A journey of a thousand miles begins with a single step.",
    "Life is what happens when you are busy making other plans.",
    "The only way to do great work is to love what you do.",
    "In the middle of difficulty lies opportunity."
  ],
  medium: [
    "Programming is not about typing, it's about thinking. The best programmers are not necessarily the fastest typists, but those who can solve problems efficiently and write clean, maintainable code.",
    "Technology has become an integral part of our daily lives, transforming the way we communicate, work, and interact with the world around us in ways that were unimaginable just a few decades ago.",
    "The art of writing is the art of discovering what you believe. Through the process of putting words on paper, we often find clarity in our thoughts and understanding in our experiences.",
    "Success is not final, failure is not fatal: it is the courage to continue that counts. Every setback is a setup for a comeback if you maintain the right mindset and perseverance.",
    "Innovation distinguishes between a leader and a follower. Those who dare to think differently and challenge the status quo are the ones who shape the future and create lasting change."
  ],
  hard: [
    "Artificial intelligence and machine learning algorithms are revolutionizing industries by automating complex decision-making processes, analyzing vast datasets, and providing insights that were previously impossible to obtain through traditional computational methods.",
    "The implementation of quantum computing represents a paradigm shift in computational capabilities, potentially solving problems that are intractable for classical computers while simultaneously creating new challenges in cryptography and information security.",
    "Blockchain technology's decentralized architecture fundamentally alters traditional approaches to data integrity, trust verification, and transaction processing across various sectors including finance, supply chain management, and digital identity verification.",
    "Cybersecurity professionals must continuously adapt to evolving threat landscapes, implementing sophisticated defense mechanisms while balancing security requirements with user accessibility and organizational operational efficiency in an increasingly interconnected digital ecosystem.",
    "The intersection of biotechnology and computational science has enabled unprecedented advances in personalized medicine, genetic engineering, and pharmaceutical research, creating opportunities for targeted therapies and precision treatments previously considered science fiction."
  ]
}

// Difficulty settings
const DIFFICULTY_SETTINGS = {
  easy: { name: 'Easy', time: 60, description: 'Simple sentences' },
  medium: { name: 'Medium', time: 90, description: 'Longer paragraphs' },
  hard: { name: 'Hard', time: 120, description: 'Technical content' }
}

function App() {
  const [gameStarted, setGameStarted] = useState(false)
  const [gameFinished, setGameFinished] = useState(false)
  const [difficulty, setDifficulty] = useState('medium')
  const [currentText, setCurrentText] = useState('')
  const [userInput, setUserInput] = useState('')
  const [timeLeft, setTimeLeft] = useState(90)
  const [wpm, setWpm] = useState(0)
  const [accuracy, setAccuracy] = useState(100)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [errors, setErrors] = useState(0)
  const [totalKeystrokes, setTotalKeystrokes] = useState(0)
  const [startTime, setStartTime] = useState(null)
  const [bestWpm, setBestWpm] = useState(0)
  const [bestAccuracy, setBestAccuracy] = useState(0)
  const [showStats, setShowStats] = useState(false)
  const [testHistory, setTestHistory] = useState([])
  
  const inputRef = useRef(null)
  const timerRef = useRef(null)

  // Get random text based on difficulty
  const getRandomText = useCallback((level) => {
    const texts = SAMPLE_TEXTS[level]
    return texts[Math.floor(Math.random() * texts.length)]
  }, [])

  // Start new test
  const startTest = () => {
    const newText = getRandomText(difficulty)
    setCurrentText(newText)
    setUserInput('')
    setCurrentIndex(0)
    setErrors(0)
    setTotalKeystrokes(0)
    setTimeLeft(DIFFICULTY_SETTINGS[difficulty].time)
    setWpm(0)
    setAccuracy(100)
    setGameStarted(true)
    setGameFinished(false)
    setStartTime(Date.now())
    
    // Focus input
    setTimeout(() => {
      if (inputRef.current) {
        inputRef.current.focus()
      }
    }, 100)
  }

  // End test
  const endTest = useCallback(() => {
    setGameStarted(false)
    setGameFinished(true)
    
    // Update best scores
    if (wpm > bestWpm) {
      setBestWpm(wpm)
    }
    if (accuracy > bestAccuracy) {
      setBestAccuracy(accuracy)
    }
    
    // Add to history
    const testResult = {
      date: new Date().toLocaleString(),
      difficulty,
      wpm: Math.round(wpm),
      accuracy: Math.round(accuracy),
      errors,
      duration: DIFFICULTY_SETTINGS[difficulty].time - timeLeft
    }
    setTestHistory(prev => [testResult, ...prev.slice(0, 9)]) // Keep last 10 results
    
    if (timerRef.current) {
      clearInterval(timerRef.current)
    }
  }, [wpm, accuracy, bestWpm, bestAccuracy, difficulty, errors, timeLeft])

  // Handle input change
  const handleInputChange = (e) => {
    if (!gameStarted) return
    
    const value = e.target.value
    setUserInput(value)
    setTotalKeystrokes(prev => prev + 1)
    
    // Calculate current position
    const newIndex = value.length
    setCurrentIndex(newIndex)
    
    // Calculate errors
    let errorCount = 0
    for (let i = 0; i < Math.min(value.length, currentText.length); i++) {
      if (value[i] !== currentText[i]) {
        errorCount++
      }
    }
    setErrors(errorCount)
    
    // Calculate accuracy
    const totalChars = Math.max(value.length, 1)
    const correctChars = totalChars - errorCount
    const newAccuracy = (correctChars / totalChars) * 100
    setAccuracy(newAccuracy)
    
    // Calculate WPM
    if (startTime) {
      const timeElapsed = (Date.now() - startTime) / 1000 / 60 // minutes
      const wordsTyped = correctChars / 5 // standard: 5 characters = 1 word
      const newWpm = timeElapsed > 0 ? wordsTyped / timeElapsed : 0
      setWpm(newWpm)
    }
    
    // Check if test is complete
    if (value === currentText) {
      endTest()
    }
  }

  // Handle key press
  const handleKeyPress = (e) => {
    if (!gameStarted) return
    
    // Prevent going beyond text length
    if (userInput.length >= currentText.length && e.key !== 'Backspace') {
      e.preventDefault()
    }
  }

  // Timer effect
  useEffect(() => {
    if (gameStarted && timeLeft > 0) {
      timerRef.current = setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) {
            endTest()
            return 0
          }
          return prev - 1
        })
      }, 1000)
    }
    
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current)
      }
    }
  }, [gameStarted, timeLeft, endTest])

  // Reset test
  const resetTest = () => {
    setGameStarted(false)
    setGameFinished(false)
    setUserInput('')
    setCurrentIndex(0)
    setErrors(0)
    setTotalKeystrokes(0)
    setWpm(0)
    setAccuracy(100)
    setStartTime(null)
    
    if (timerRef.current) {
      clearInterval(timerRef.current)
    }
  }

  // Format time
  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  // Get character class for styling
  const getCharClass = (index) => {
    if (index < userInput.length) {
      return userInput[index] === currentText[index] ? 'text-green-600 bg-green-100' : 'text-red-600 bg-red-100'
    } else if (index === currentIndex) {
      return 'bg-blue-200 animate-pulse'
    }
    return 'text-gray-600'
  }

  // Get performance rating
  const getPerformanceRating = () => {
    if (wpm >= 80 && accuracy >= 95) return { rating: 'Excellent', color: 'text-green-600', emoji: '🏆' }
    if (wpm >= 60 && accuracy >= 90) return { rating: 'Great', color: 'text-blue-600', emoji: '🎉' }
    if (wpm >= 40 && accuracy >= 85) return { rating: 'Good', color: 'text-yellow-600', emoji: '👍' }
    if (wpm >= 20 && accuracy >= 75) return { rating: 'Fair', color: 'text-orange-600', emoji: '📈' }
    return { rating: 'Needs Practice', color: 'text-red-600', emoji: '💪' }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-500 to-purple-600 flex flex-col items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-4xl w-full">
        {/* Header */}
        <div className="text-center mb-6">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">⌨️ Typing Speed Test</h1>
          <p className="text-gray-600">Test your typing speed and accuracy</p>
        </div>

        {/* Difficulty Selection */}
        {!gameStarted && !gameFinished && (
          <div className="mb-6">
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Choose Difficulty:
            </label>
            <div className="grid grid-cols-3 gap-4">
              {Object.entries(DIFFICULTY_SETTINGS).map(([key, setting]) => (
                <button
                  key={key}
                  onClick={() => setDifficulty(key)}
                  className={`p-4 rounded-lg border-2 transition-colors ${
                    difficulty === key
                      ? 'border-blue-500 bg-blue-50 text-blue-700'
                      : 'border-gray-300 hover:border-gray-400'
                  }`}
                >
                  <div className="font-bold">{setting.name}</div>
                  <div className="text-sm text-gray-600">{setting.time}s</div>
                  <div className="text-xs text-gray-500">{setting.description}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Game Stats */}
        {(gameStarted || gameFinished) && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="bg-blue-100 p-3 rounded-lg text-center">
              <p className="text-sm text-blue-600 font-semibold">WPM</p>
              <p className="text-2xl font-bold text-blue-800">{Math.round(wpm)}</p>
            </div>
            
            <div className="bg-green-100 p-3 rounded-lg text-center">
              <p className="text-sm text-green-600 font-semibold">Accuracy</p>
              <p className="text-2xl font-bold text-green-800">{Math.round(accuracy)}%</p>
            </div>
            
            <div className="bg-red-100 p-3 rounded-lg text-center">
              <p className="text-sm text-red-600 font-semibold">Errors</p>
              <p className="text-2xl font-bold text-red-800">{errors}</p>
            </div>
            
            <div className="bg-purple-100 p-3 rounded-lg text-center">
              <p className="text-sm text-purple-600 font-semibold">Time</p>
              <p className="text-2xl font-bold text-purple-800">{formatTime(timeLeft)}</p>
            </div>
          </div>
        )}

        {/* Text Display */}
        {(gameStarted || gameFinished) && (
          <div className="mb-6">
            <div className="bg-gray-50 p-6 rounded-lg border-2 border-gray-200 min-h-32">
              <div className="text-lg leading-relaxed font-mono">
                {currentText.split('').map((char, index) => (
                  <span
                    key={index}
                    className={`${getCharClass(index)} transition-colors duration-150`}
                  >
                    {char}
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Input Area */}
        {gameStarted && (
          <div className="mb-6">
            <textarea
              ref={inputRef}
              value={userInput}
              onChange={handleInputChange}
              onKeyDown={handleKeyPress}
              placeholder="Start typing here..."
              className="w-full p-4 border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none resize-none font-mono text-lg"
              rows={4}
              disabled={!gameStarted}
            />
            <div className="mt-2 text-sm text-gray-600">
              Progress: {userInput.length}/{currentText.length} characters
            </div>
          </div>
        )}

        {/* Game Controls */}
        {!gameStarted && !gameFinished && (
          <div className="text-center mb-6">
            <button
              onClick={startTest}
              className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-8 rounded-lg transition-colors text-lg"
            >
              Start Test
            </button>
          </div>
        )}

        {gameFinished && (
          <div className="mb-6">
            <div className="bg-gray-100 p-6 rounded-lg text-center">
              <h2 className="text-2xl font-bold text-gray-800 mb-4">Test Complete!</h2>
              
              {(() => {
                const performance = getPerformanceRating()
                return (
                  <div className="mb-4">
                    <span className="text-3xl">{performance.emoji}</span>
                    <p className={`text-xl font-bold ${performance.color}`}>
                      {performance.rating}
                    </p>
                  </div>
                )
              })()}
              
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                  <p className="text-sm text-gray-600">Final WPM</p>
                  <p className="text-2xl font-bold text-blue-600">{Math.round(wpm)}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Final Accuracy</p>
                  <p className="text-2xl font-bold text-green-600">{Math.round(accuracy)}%</p>
                </div>
              </div>
              
              <div className="flex gap-2 justify-center">
                <button
                  onClick={startTest}
                  className="bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-6 rounded-lg transition-colors"
                >
                  Try Again
                </button>
                <button
                  onClick={resetTest}
                  className="bg-gray-600 hover:bg-gray-700 text-white font-bold py-2 px-6 rounded-lg transition-colors"
                >
                  New Test
                </button>
                <button
                  onClick={() => setShowStats(!showStats)}
                  className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-6 rounded-lg transition-colors"
                >
                  {showStats ? 'Hide' : 'Show'} Stats
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Best Scores */}
        {(bestWpm > 0 || bestAccuracy > 0) && (
          <div className="mb-6 bg-yellow-50 p-4 rounded-lg">
            <h3 className="font-bold text-yellow-800 mb-2">Personal Bests</h3>
            <div className="flex gap-4 text-sm">
              {bestWpm > 0 && (
                <span className="text-yellow-700">
                  Best WPM: <strong>{Math.round(bestWpm)}</strong>
                </span>
              )}
              {bestAccuracy > 0 && (
                <span className="text-yellow-700">
                  Best Accuracy: <strong>{Math.round(bestAccuracy)}%</strong>
                </span>
              )}
            </div>
          </div>
        )}

        {/* Test History */}
        {showStats && testHistory.length > 0 && (
          <div className="mb-6">
            <h3 className="font-bold text-gray-800 mb-3">Recent Tests</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-100">
                    <th className="p-2 text-left">Date</th>
                    <th className="p-2 text-left">Difficulty</th>
                    <th className="p-2 text-left">WPM</th>
                    <th className="p-2 text-left">Accuracy</th>
                    <th className="p-2 text-left">Errors</th>
                  </tr>
                </thead>
                <tbody>
                  {testHistory.map((test, index) => (
                    <tr key={index} className="border-b">
                      <td className="p-2">{test.date}</td>
                      <td className="p-2 capitalize">{test.difficulty}</td>
                      <td className="p-2 font-bold text-blue-600">{test.wpm}</td>
                      <td className="p-2 font-bold text-green-600">{test.accuracy}%</td>
                      <td className="p-2 font-bold text-red-600">{test.errors}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Instructions */}
        <div className="text-center">
          <p className="text-gray-600 text-sm">
            🎯 Type the text as accurately and quickly as possible<br/>
            ⌨️ Green = correct, Red = error, Blue = current position
          </p>
        </div>

        {/* Typing Tips */}
        {!gameStarted && (
          <div className="mt-6 bg-blue-50 p-4 rounded-lg">
            <h3 className="font-bold text-blue-800 mb-2">💡 Typing Tips</h3>
            <ul className="text-sm text-blue-700 space-y-1">
              <li>• Keep your fingers on the home row (ASDF JKL;)</li>
              <li>• Look at the screen, not your keyboard</li>
              <li>• Focus on accuracy first, speed will follow</li>
              <li>• Take breaks to avoid fatigue</li>
              <li>• Practice regularly to improve muscle memory</li>
            </ul>
          </div>
        )}
      </div>
    </div>
  )
}

export default App