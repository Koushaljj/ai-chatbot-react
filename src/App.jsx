import { useState, useEffect, useRef } from 'react';
import './App.css';
import { URL } from './constants';

function MessageBubble({ text, isQuestion, timestamp, avatar }) {
  return (
    <div className={`flex items-end space-x-2 my-2 ${isQuestion ? 'justify-end' : 'justify-start'}`}>
      {!isQuestion && <span className="text-2xl">{avatar}</span>}
      <div
        className={`px-4 py-2 rounded-xl w-fit max-w-[80%] break-words shadow-md text-sm ${
          isQuestion
            ? 'bg-blue-500 text-white rounded-br-none'
            : 'bg-gray-300 text-black rounded-bl-none dark:bg-zinc-700 dark:text-white'
        }`}
      >
        {Array.isArray(text)
          ? text.map((line, idx) => <p key={idx}>{line.replace(/^[*•\-]\s*/, '')}</p>)
          : <p>{text}</p>}
        <div className="text-xs text-right mt-1 opacity-60">{timestamp}</div>
      </div>
      {isQuestion && <span className="text-2xl">{avatar}</span>}
    </div>
  );
}

function App() {
  const [question, setQuestion] = useState('');
  const [chatHistory, setChatHistory] = useState({});
  const [currentChatId, setCurrentChatId] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    const stored = localStorage.getItem('multiChatHistory');
    if (stored) {
      const parsed = JSON.parse(stored);
      setChatHistory(parsed);
      setCurrentChatId(Object.keys(parsed)[0] || generateId());
    } else {
      const newId = generateId();
      setChatHistory({ [newId]: [] });
      setCurrentChatId(newId);
    }
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (el) {
      el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    }
    localStorage.setItem('multiChatHistory', JSON.stringify(chatHistory));
  }, [chatHistory]);

  const generateId = () => 'chat-' + Date.now();
  const currentChat = chatHistory[currentChatId] || [];

  const askQuestion = async () => {
    if (!question.trim()) return;

    const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const userMessage = { type: 'q', text: question, timestamp, avatar: '👤' };

    setChatHistory(prev => ({
      ...prev,
      [currentChatId]: [...(prev[currentChatId] || []), userMessage]
    }));

    setIsTyping(true);
    const payload = { contents: [{ parts: [{ text: question }] }] };

    try {
      const response = await fetch(URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await response.json();
      const answerText = data.candidates[0].content.parts[0].text;

      const answerLines = answerText
        .split('\n')
        .map(line => line.trim())
        .filter(line => line !== '');

      const botMessage = {
        type: 'a',
        text: answerLines,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        avatar: '🤖'
      };

      setChatHistory(prev => ({
        ...prev,
        [currentChatId]: [...(prev[currentChatId] || []), botMessage]
      }));
    } catch (err) {
      console.error('Error:', err);
    } finally {
      setIsTyping(false);
      setQuestion('');
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') askQuestion();
  };

  const startNewChat = () => {
    const newId = generateId();
    setChatHistory(prev => ({ ...prev, [newId]: [] }));
    setCurrentChatId(newId);
  };

  const toggleTheme = () => setDarkMode(!darkMode);

  const handleFullscreenToggle = () => {
    const doc = document.documentElement;
    if (!isFullscreen) {
      doc.requestFullscreen?.() || doc.webkitRequestFullscreen?.();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen?.() || document.webkitExitFullscreen?.();
      setIsFullscreen(false);
    }
  };

  return (
    <div className={`${darkMode ? 'dark' : ''} w-screen h-screen overflow-hidden`}>
      <div className="flex h-full w-full bg-white dark:bg-zinc-900 text-black dark:text-white m-0">

        {/* Sidebar */}
        <div className="w-[280px] p-4 bg-zinc-800 text-white flex flex-col justify-between">
          <div>
            <h2 className="text-lg font-bold mb-4">Chat History</h2>
            <div className="space-y-2 max-h-[70vh] overflow-auto">
              {Object.entries(chatHistory).map(([id, messages], idx) => (
                <button
                  key={id}
                  onClick={() => setCurrentChatId(id)}
                  className={`w-full text-left p-2 text-sm rounded hover:bg-zinc-700 truncate ${
                    id === currentChatId ? 'bg-zinc-700' : ''
                  }`}
                >
                  {messages.find(m => m.type === 'q')?.text || `New Chat ${idx + 1}`}
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <button
              onClick={startNewChat}
              className="w-full py-2 bg-green-600 text-white rounded hover:bg-green-700"
            >
              + New Chat
            </button>
            <button
              onClick={toggleTheme}
              className="w-full py-2 bg-gray-700 text-white rounded hover:bg-gray-800"
            >
              {darkMode ? 'Light Mode' : 'Dark Mode'}
            </button>
            <button
              onClick={handleFullscreenToggle}
              className="w-full py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700"
            >
              {isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
            </button>
          </div>
        </div>

        {/* Chat Area */}
        <div className="flex-1 relative bg-cover bg-center" style={{ backgroundImage: `url('/shin.webp')` }}>
          <div className="absolute inset-0 bg-white/70 dark:bg-black/50 p-6 flex flex-col justify-between">

            {/* Messages */}
            <div className="flex-1 overflow-y-auto pr-2" ref={containerRef}>
              {currentChat.length === 0 && (
                <div className="text-center text-xl font-semibold animate-pulse mt-10">
                  👋 HELLO USER, ASK ME ANYTHING!
                </div>
              )}
              {currentChat.map((item, index) => (
                <MessageBubble
                  key={index}
                  text={item.text}
                  isQuestion={item.type === 'q'}
                  timestamp={item.timestamp}
                  avatar={item.avatar}
                />
              ))}
              {isTyping && (
                <div className="flex items-end space-x-2 my-2 justify-start">
                  <span className="text-2xl">🤖</span>
                  <div className="px-4 py-2 bg-gray-300 dark:bg-zinc-700 text-black dark:text-white rounded-xl rounded-bl-none shadow-md text-sm">
                    <p className="italic">AI is typing...</p>
                    <div className="text-xs text-right mt-1 opacity-60">
                      {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Input */}
            <div className="mt-4 flex items-center gap-2">
              <input
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                onKeyDown={handleKeyPress}
                placeholder="Ask me anything..."
                className="flex-grow p-3 border border-gray-400 rounded-md outline-none dark:bg-zinc-800 dark:border-zinc-600"
              />
              <button
                onClick={askQuestion}
                className="px-5 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
              >
                Ask
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
