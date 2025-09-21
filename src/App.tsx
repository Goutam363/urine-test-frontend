import { useState } from "react";
import Card from "./components/Card";
import UploadSection from "./components/UploadSection";
import ReactMarkdown from 'react-markdown';
import rehypeRaw from 'rehype-raw';

function App() {
  const [selectedCard, setSelectedCard] = useState<1 | 2 | null>(null);
  const [geminiResponse, setGeminiResponse] = useState<string>("");

  return (
    <div className="min-h-screen flex flex-col items-center bg-gradient-to-b from-yellow-50 to-orange-100 p-6">
      <h1 className="text-3xl font-bold text-orange-800 mb-8">मूत्र परीक्षण अपलोड प्रणाली</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl w-full">
        <Card title="मूत्र परीक्षण पट्टी अपलोड करें" selected={selectedCard === 1} onClick={() => setSelectedCard(1)} />
        <Card title="रंग कोडिंग चार्ट के साथ मूत्र परीक्षण पट्टी अपलोड करें" selected={selectedCard === 2} onClick={() => setSelectedCard(2)} />
      </div>

      {selectedCard && <UploadSection type={selectedCard} onResponse={setGeminiResponse} />}

      {geminiResponse && (
        <div className="mt-8 w-full max-w-2xl p-6 bg-white rounded shadow-lg whitespace-pre-wrap">
          <h2 className="text-2xl font-semibold mb-4 text-gray-800">हमारे विशेषज्ञ की सलाह:</h2>
          <ReactMarkdown rehypePlugins={[rehypeRaw]}>
            {geminiResponse}
          </ReactMarkdown>
        </div>
      )}
    </div>
  );
}

export default App;
