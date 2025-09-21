import React, { useState } from "react";
import PrescriptionUploadSection from "./PrescriptionUploadSection";
import ReactMarkdown from "react-markdown";
import rehypeRaw from "rehype-raw";
import { GoogleGenAI } from "@google/genai";
const backendUrl = import.meta.env.VITE_BACKEND_URL || 'http://127.0.0.1:5000';

const Prescription: React.FC = () => {
  const [geminiResponse, setGeminiResponse] = useState<string>("");

  // Conversation history of follow-up Q/A pairs
  const [conversation, setConversation] = useState<
    { question: string; answer: string }[]
  >([]);

  const [userQuery, setUserQuery] = useState("");
  const [loadingQuery, setLoadingQuery] = useState(false);

  // --- Text cleaner for Hindi/Chhattisgarhi content ---
  const cleanText = (text: string): string => {
    if (!text) return "";
    try {
      let cleaned = text.replace(/[*_#>`-]/g, "");
      cleaned = cleaned.replace(/\n+/g, " ");
      cleaned = cleaned.replace(/\s+/g, " ").trim();
      cleaned = cleaned.replace(/\.\s*$/g, "।");
      cleaned = cleaned.replace(/\.\s+/g, "। ");
      return cleaned;
    } catch (e) {
      console.error("cleanText error:", e);
      return text;
    }
  };

  // --- Sequential TTS via local Flask server ---
  const speakText = async (text: string) => {
    if (!text) return;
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
        alert("ऑडियो चलाने में त्रुटि हुई, कृपया कंसोल देखें।");
        return;
      }
    }
  };

  // --- Handle follow-up health questions ---
  const handleFollowUp = async () => {
    if (!userQuery.trim()) return;
    const question = userQuery.trim();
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

      // Store the Q/A pair so entire conversation remains visible
      setConversation((prev) => [...prev, { question, answer: rawAnswer }]);

      // Speak the cleaned answer sequentially
      await speakText(cleanedAnswer);
    } catch (err) {
      console.error("handleFollowUp error:", err);
      const fallback = "कृपया दोबारा प्रयास करें।";
      setConversation((prev) => [...prev, { question, answer: fallback }]);
      await speakText(fallback);
    } finally {
      setLoadingQuery(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center bg-gradient-to-b from-blue-50 to-indigo-100 p-6">
      <h1 className="text-3xl font-bold text-indigo-800 mb-8">प्रिस्क्रिप्शन अपलोड करें</h1>

      {/* Upload component (handles initial analysis/upload) */}
      <PrescriptionUploadSection onResponse={setGeminiResponse} />

      {/* Initial Gemini response display */}
      {geminiResponse && (
        <div className="mt-8 w-full max-w-2xl p-6 bg-white rounded shadow-lg whitespace-pre-wrap">
          <h2 className="text-2xl font-semibold mb-4 text-gray-800">हमारे विशेषज्ञ की सलाह:</h2>
          <ReactMarkdown rehypePlugins={[rehypeRaw]}>
            {geminiResponse}
          </ReactMarkdown>
        </div>
      )}

      {/* Multi-turn follow-up chat (grows vertically, no scrollbars) */}
      {geminiResponse && (
        <div className="mt-10 w-full max-w-2xl bg-white p-6 rounded-2xl shadow-lg">
          <h3 className="text-xl font-semibold text-gray-800 mb-4">
            अब आप किसी भी स्वास्थ्य संबंधित प्रश्न पूछ सकते हैं:
          </h3>

          <div className="space-y-6">
            {conversation.map((c, i) => (
              <div key={i} className="bg-indigo-50 rounded p-4">
                <p className="font-semibold text-gray-700">आप: {c.question}</p>
                <ReactMarkdown>{c.answer}</ReactMarkdown>
              </div>
            ))}
          </div>

          <div className="mt-6 flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              placeholder="अपना स्वास्थ्य प्रश्न यहाँ लिखें…"
              value={userQuery}
              onChange={(e) => setUserQuery(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") handleFollowUp(); }}
              className="flex-1 border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-400"
            />
            <button
              onClick={handleFollowUp}
              disabled={loadingQuery}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium px-6 py-2 rounded-lg disabled:opacity-50"
            >
              {loadingQuery ? "भेजा जा रहा है…" : "पूछें"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Prescription;
