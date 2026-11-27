// Chat box for the assistant: example questions, the conversation and an input.
// The browser only talks to our own backend. The backend answers with its built-in
// assistant, or with an AI model if the owner has set one up. Users never need a key.
import { useEffect, useState } from 'react';
import { api } from '../api.js';

// askPath: the API address to send questions to. examples: questions shown as buttons.
export default function AssistantChat({ askPath, examples }) {
  const [mode, setMode] = useState(null); // 'builtin' or 'ai'
  const [question, setQuestion] = useState('');
  const [chat, setChat] = useState([]); // [{ question, answer, source, error }]
  const [busy, setBusy] = useState(false);

  // Ask the server which kind of assistant is active, to show the right label.
  useEffect(() => {
    api('/ai/status').then((data) => setMode(data.mode)).catch(() => setMode('builtin'));
  }, []);

  async function ask(text) {
    const q = text.trim();
    if (!q || busy) return;
    setBusy(true);
    setQuestion('');
    try {
      const { answer, source } = await api(askPath, { method: 'POST', body: { question: q } });
      setChat((old) => [...old, { question: q, answer, source }]);
    } catch (err) {
      setChat((old) => [...old, { question: q, error: err.message }]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="asst">
      {mode && (
        <span className={`asst-mode ${mode === 'ai' ? 'asst-mode-ai' : ''}`}>
          {mode === 'ai' ? 'AI model connected' : 'Built-in assistant'}
        </span>
      )}
      <p className="asst-note">
        Answers come from live data at the moment you ask. The assistant can read data but cannot change it.
        {mode === 'builtin' && ' It needs no API key and understands the kinds of question shown below.'}
      </p>

      <div className="asst-chips">
        {examples.map((example) => (
          <button key={example} type="button" className="asst-chip" onClick={() => ask(example)} disabled={busy}>
            {example}
          </button>
        ))}
      </div>

      <div className="asst-chat">
        {chat.map((item, index) => (
          <div key={index} className="asst-turn">
            <div className="asst-bubble asst-me">{item.question}</div>
            {item.error ? (
              <div className="asst-bubble asst-error">{item.error}</div>
            ) : (
              <div className="asst-bubble asst-reply">
                {item.answer}
                <span className="asst-source">{item.source === 'ai' ? 'AI model' : 'Built-in assistant'}</span>
              </div>
            )}
          </div>
        ))}
        {busy && <div className="asst-bubble asst-reply asst-wait">Working...</div>}
      </div>

      <form
        className="asst-form"
        onSubmit={(event) => {
          event.preventDefault();
          ask(question);
        }}
      >
        <input
          aria-label="Your question"
          placeholder="Type your question..."
          value={question}
          maxLength={500}
          onChange={(event) => setQuestion(event.target.value)}
        />
        <button className="asst-send" disabled={busy || !question.trim()}>Ask</button>
      </form>
    </div>
  );
}
