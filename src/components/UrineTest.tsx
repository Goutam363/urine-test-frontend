import { useState } from "react";
import Card from "./Card";
import UploadSection from "./UploadSection";
import ReactMarkdown from "react-markdown";
import rehypeRaw from "rehype-raw";
import { GoogleGenAI } from "@google/genai";
const backendUrl = import.meta.env.VITE_BACKEND_URL || 'http://127.0.0.1:5000';

function UrineTest() {
  const [selectedCard, setSelectedCard] = useState<1 | 2 | null>(null);
  const [geminiResponse, setGeminiResponse] = useState<string>("");

  // Full conversation
  const [conversation, setConversation] = useState<
    { question: string; answer: string }[]
  >([]);

  const [userQuery, setUserQuery] = useState("");
  const [loadingQuery, setLoadingQuery] = useState(false);

  // ✅ Improved text cleaning for Hindi/Chhattisgarhi
  const cleanText = (text: string): string => {
    console.log("Cleaning text, original length:", text.length);

    let cleaned = text.replace(/[*_#>`-]/g, "");      // remove markdown symbols
    cleaned = cleaned.replace(/\n+/g, " ");           // flatten newlines
    cleaned = cleaned.replace(/\s+/g, " ").trim();    // extra spaces
    cleaned = cleaned.replace(/\.\s*$/g, "।");        // end-of-text period → ।
    cleaned = cleaned.replace(/\.\s+/g, "। ");        // in-text period → ।
    console.log("Cleaned text length:", cleaned.length);
    console.log("Cleaned text preview:", cleaned.substring(0, 200) + "...");
    return cleaned;
  };

  // ✅ Sequential TTS using your Flask backend
  const speakText = async (text: string) => {
    const splitIntoSentences = (txt: string) =>
      txt
        .split(/[।.!?]+/)
        .map((s) => s.trim())
        .filter((s) => s.length > 0);

    const sentences = splitIntoSentences(text);
    const ttsUrl = `${backendUrl}/tts`;

    for (const chunk of sentences) {
      try {
        const response = await fetch(ttsUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: chunk }),
        });

        if (!response.ok) {
          throw new Error(`TTS API failed for chunk: ${response.statusText}`);
        }

        const audioBlob = await response.blob();
        const audioUrl = URL.createObjectURL(audioBlob);
        const audio = new Audio(audioUrl);
        await new Promise<void>((resolve) => {
          audio.onended = () => {
            URL.revokeObjectURL(audioUrl);
            resolve();
          };
          audio.play();
        });
      } catch (error) {
        console.error("Error in TTS:", error);
        alert(
          "Audio generate karne mein error aayi. Please check console for details."
        );
        return;
      }
    }
  };

  // ✅ Ask Gemini a follow-up question and speak result
  const handleFollowUp = async () => {
    if (!userQuery.trim()) return;
    const question = userQuery;
    setLoadingQuery(true);
    setUserQuery("");

    try {
      const ai = new GoogleGenAI({
        apiKey: import.meta.env.VITE_GEMINI_API_KEY || "",
      });

      const result = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: question }] }],
        config: {
          systemInstruction: [
            {
              text: `You are a friendly AI health assistant.
Answer general health questions in simple language.
Always include a disclaimer that this is not a substitute for professional medical advice.
Always prioritize clarity in your responses. Write the response in pure Chhattisgarhi language and devanagari font.`,
            },
          ],
        },
      });

      const rawAnswer = result.text ?? "कोनो जवाब नइ मिलिस।";
      const cleanedAnswer = cleanText(rawAnswer);

      setConversation((prev) => [...prev, { question, answer: rawAnswer }]);

      // 🔊 Speak the cleaned text
      speakText(cleanedAnswer);
    } catch (err) {
      console.error(err);
      const fallback = "कृपया दोबारा प्रयास करें।";
      setConversation((prev) => [...prev, { question, answer: fallback }]);
      speakText(fallback);
    } finally {
      setLoadingQuery(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center bg-gradient-to-b from-yellow-50 to-orange-100 p-6">
      <h1 className="text-3xl font-bold text-orange-800 mb-8">
        मूत्र परीक्षण अपलोड प्रणाली
      </h1>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl w-full">
        <Card
          title="मूत्र परीक्षण पट्टी अपलोड करें"
          selected={selectedCard === 1}
          onClick={() => setSelectedCard(1)}
        />
        <Card
          title="रंग कोडिंग चार्ट के साथ मूत्र परीक्षण पट्टी अपलोड करें"
          selected={selectedCard === 2}
          onClick={() => setSelectedCard(2)}
        />
      </div>

      {selectedCard && (
        <UploadSection type={selectedCard} onResponse={setGeminiResponse} />
      )}

      {geminiResponse && (
        <div className="mt-8 w-full max-w-2xl p-6 bg-white rounded shadow-lg whitespace-pre-wrap">
          <h2 className="text-2xl font-semibold mb-4 text-gray-800">
            हमारे विशेषज्ञ की सलाह:
          </h2>
          <ReactMarkdown rehypePlugins={[rehypeRaw]}>
            {geminiResponse}
          </ReactMarkdown>
        </div>
      )}

      {/* ✅ Full growing chat (no scrollbar needed) */}
      {geminiResponse && (
        <div className="mt-10 w-full max-w-2xl bg-white p-6 rounded-2xl shadow-lg">
          <h3 className="text-xl font-semibold text-gray-800 mb-4">
            स्वास्थ्य से जुड़े सवाल पूछते रहें:
          </h3>

          {/* Show entire conversation */}
          <div className="space-y-6">
            {conversation.map((c, i) => (
              <div key={i} className="bg-orange-50 rounded p-4">
                <p className="font-semibold text-gray-700">आप: {c.question}</p>
                <ReactMarkdown>{c.answer}</ReactMarkdown>
              </div>
            ))}
          </div>

          {/* Input stays at bottom */}
          <div className="mt-6 flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              placeholder="अपना स्वास्थ्य प्रश्न लिखें…"
              value={userQuery}
              onChange={(e) => setUserQuery(e.target.value)}
              className="flex-1 border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-orange-400"
            />
            <button
              onClick={handleFollowUp}
              disabled={loadingQuery}
              className="bg-orange-500 hover:bg-orange-600 text-white font-medium px-6 py-2 rounded-lg disabled:opacity-50"
            >
              {loadingQuery ? "भेजा जा रहा है…" : "पूछें"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default UrineTest;
