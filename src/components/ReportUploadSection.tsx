import React, { useState } from 'react';
import { GoogleGenAI, createPartFromUri } from '@google/genai';
const backendUrl = import.meta.env.VITE_BACKEND_URL || 'http://127.0.0.1:5000';

interface ReportUploadSectionProps {
  onResponse: (text: string) => void;
}

const ReportUploadSection: React.FC<ReportUploadSectionProps> = ({ onResponse }) => {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);

  // Function to clean text before sending to TTS
  const cleanText = (text: string): string => {
    let cleaned = text.replace(/[*_#>`-]/g, '');
    cleaned = cleaned.replace(/\n/g, ' ');
    cleaned = cleaned.replace(/\s+/g, ' ').trim();
    return cleaned;
  };
  
  // speakText function to handle sequential audio chunks
  const speakText = async (text: string) => {
    const splitIntoSentences = (text: string) => {
      let sentences = text.split(/[।.!?]+/).map(s => s.trim()).filter(s => s.length > 0);
      return sentences;
    };
    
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
        alert("Audio generate karne mein error aayi. Please check console for details.");
        return;
      }
    }
  };

  const handleSubmit = async () => {
    if (!file) return alert("कृपया एक रिपोर्ट की तस्वीर अपलोड करें।");
    setLoading(true);

    try {
      const ai = new GoogleGenAI({ apiKey: import.meta.env.VITE_GEMINI_API_KEY || "" });
      
      const upload = async (f: File) => {
        return await ai.files.upload({ file: f, config: { mimeType: f.type } });
      };
      
      const uploadedFile = await upload(file);
      if (!uploadedFile.uri || !uploadedFile.mimeType) {
        throw new Error("File upload failed — missing URI or MIME type.");
      }

      const parts = [createPartFromUri(uploadedFile.uri, uploadedFile.mimeType)];

      // New prompt for report analysis in Chhattisgarhi
      const prompt = `
यहा एक रिपोर्ट के फोटो देहे हे। कृपिया, ये फोटो में का लिखे हे, वोला शुद्ध छत्तीसगढ़ी भासा में चुरवा के बता।
`.trim();
      
      parts.push({ text: prompt });


      const systemPrompt = `You are a helpful AI trained to analyze and summarize medical reports. Always prioritize accuracy and clarity in your responses. Write the response in pure chhattisgarhi language and devanagari font. When a user asks for information from a medical report, always include a disclaimer at the end of your response, stating that you are an AI and that the information is for informational purposes only. Strongly advise the user to consult a medical professional for any health-related decisions.`.trim();

      const systemParts = [{ text: systemPrompt }];

      const result = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: [
          {
            role: "user",
            parts: parts
          }
        ],
        config: {
          systemInstruction: systemParts,
        },
      });

      const responseText = result.text ?? 'No response text was generated.';
      onResponse(responseText);
      
      const cleanedText = cleanText(responseText);
      
      await speakText(cleanedText);
      
    } catch (error) {
      console.error("Error in handleSubmit:", error);
      alert("प्रक्रिया में त्रुटि आई। कृपया दोबारा कोशिश करें।");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mt-8 p-6 bg-white rounded-2xl shadow-lg max-w-lg w-full">
      <p className="mb-4 text-lg font-medium text-gray-700">
        कृपया रिपोर्ट की एक छवि अपलोड करें:
      </p>
      <div className="space-y-4">
        <label
          htmlFor="file-upload"
          className="flex items-center space-x-2 border-2 border-gray-300 rounded-md p-3 cursor-pointer hover:bg-gray-50 transition-colors duration-200"
        >
          <svg className="h-5 w-5 text-gray-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
          </svg>
          <span className="text-gray-600">
            {file ? file.name : "फ़ाइल अपलोड करने के लिए क्लिक करें"}
          </span>
        </label>
        
        <input
          id="file-upload"
          type="file"
          accept="image/*"
          onChange={(e) => setFile(e.target.files?.[0] || null)}
          className="hidden"
        />

        <button
          onClick={handleSubmit}
          disabled={loading || !file}
          className="w-full mt-4 px-6 py-2 bg-green-500 text-white rounded-md hover:bg-green-600 disabled:opacity-50 transition-colors duration-200 flex justify-center items-center space-x-2"
        >
          {loading && (
            <svg
              className="animate-spin h-5 w-5 text-white"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              ></circle>
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
              ></path>
            </svg>
          )}
          <span>{loading ? "प्रक्रिया चल रही है..." : "अपलोड और हमारे विशेषज्ञ को भेजें"}</span>
        </button>
      </div>
    </div>
  );
};

export default ReportUploadSection;
