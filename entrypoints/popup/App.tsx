import { sendToBackground } from '@/lib/messaging';
import './style.css';

function App() {
  const openSidePanel = async () => {
    try {
      const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
      if (tab?.id) {
        await browser.sidePanel.open({ tabId: tab.id });
      }
    } finally {
      window.close();
    }
  };

  return (
    <div className="popup">
      <div className="popup-brand">
        <span className="popup-logo">📝</span>
        <div>
          <h1>NoteMind</h1>
          <p>Free AI meeting & lecture notes</p>
        </div>
      </div>
      <button className="popup-btn" onClick={openSidePanel}>
        Open NoteMind Panel →
      </button>
      <p className="popup-hint">Record tab or mic audio, get summaries & action items via Ollama.</p>
    </div>
  );
}

export default App;
