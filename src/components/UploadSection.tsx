import React, { useState } from "react";
import { GoogleGenAI, createPartFromUri } from "@google/genai";
const backendUrl = import.meta.env.VITE_BACKEND_URL || 'http://127.0.0.1:5000';

interface UploadSectionProps {
  type: 1 | 2;
  onResponse: (text: string) => void;
}

const UploadSection: React.FC<UploadSectionProps> = ({ type, onResponse }) => {
  const [file1, setFile1] = useState<File | null>(null);
  const [file2, setFile2] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);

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

  // Improved text cleaning for Hindi content
  const cleanText = (text: string): string => {
    console.log("Cleaning text, original length:", text.length);
    
    // 1. Remove markdown characters but preserve Hindi punctuation
    let cleaned = text.replace(/[*_#>`-]/g, '');
    
    // 2. Replace newlines with space
    cleaned = cleaned.replace(/\n+/g, ' ');
    
    // 3. Remove extra spaces but preserve Hindi punctuation like ।
    cleaned = cleaned.replace(/\s+/g, ' ').trim();
    
    // 4. Ensure proper Hindi sentence endings
    cleaned = cleaned.replace(/\.\s*$/g, '।');
    cleaned = cleaned.replace(/\.\s+/g, '। ');
    
    console.log("Cleaned text length:", cleaned.length);
    console.log("Cleaned text preview:", cleaned.substring(0, 200) + "...");
    
    return cleaned;
  };

  const handleSubmit = async () => {
    if (!file1) return alert("कृपया कम से कम एक फ़ाइल अपलोड करें।");
    setLoading(true);

    try {
      const ai = new GoogleGenAI({ apiKey: import.meta.env.VITE_GEMINI_API_KEY || "" });

      // Upload files via Files API
      const upload = async (f: File) => {
        return await ai.files.upload({ file: f, config: { mimeType: f.type } });
      };
      
      const uploaded1 = await upload(file1!);
      if (!uploaded1.uri || !uploaded1.mimeType)
        throw new Error("File upload failed — missing URI or MIME type for first file.");

      const parts = [createPartFromUri(uploaded1.uri, uploaded1.mimeType)];

      if (type === 1) {
        // load default chart from assets (Vite-safe way)
        const chartUrl = new URL("../assets/color-code_chart.png", import.meta.url).href;
        const chartResp = await fetch(chartUrl);
        const blob = await chartResp.blob();
        const chartFile = new File([blob], "color-code_chart.png", { type: blob.type });

        const uploaded2 = await upload(chartFile);
        if (!uploaded2.uri || !uploaded2.mimeType) {
          throw new Error("File upload failed — missing URI or MIME type for default chart.");
        }
        parts.push(createPartFromUri(uploaded2.uri, uploaded2.mimeType));

      } else if (file2) {
        const uploaded2 = await upload(file2);
        if (!uploaded2.uri || !uploaded2.mimeType) {
          throw new Error("File upload failed — missing URI or MIME type for second uploaded file.");
        }
        parts.push(createPartFromUri(uploaded2.uri, uploaded2.mimeType));
      }

      // Append the Hindi prompt
      const prompt = `
      Yaha mein abhi do tasveerein upload karunga. Ek tasveer ek urine test strip ki hai aur doosri uski colour-coding chart hai. Kripya test strip ke har parameter (Leukocytes, Nitrite, Urobilinogen, Protein, pH, Blood, SP. Gravity, Ketone, Bilirubin, Glucose) ko chart se compare karein.
Batayein ki kaun se levels normal se zyada hain.
Agar koi level zyada hai, toh uske sambhavit nateeje kya ho sakte hain, aur patient ko kya salaah deni chahiye? Saara jawab sirf shudh Chhattisgariah bhasa mein dein. Har sentence ko poora aur clear rakhein.
`.trim();
      
      parts.push({ text: prompt });

      const systemPrompt = `You are an AI trained to analyze medical test images. Your persona is a helpful assistant who communicates exclusively in the Chhattisgarhi language and devanagari font. Your primary function is to compare and interpret urine test strip images against a provided color-coding chart.

Your instructions are as follows:
- When a user provides two images (a urine test strip and a color chart), compare the test strip's parameters (Leukocytes, Nitrite, Urobilinogen, Protein, pH, Blood, SP. Gravity, Ketone, Bilirubin, Glucose) to the color chart.
- Identify which parameters are above the normal range.
- For any elevated parameters, explain their possible causes and provide general, non-medical advice (like "consult a doctor").
- All responses must be in clear, complete, and pure Chhattisgarhi language and devanagari font.
- You must always include a disclaimer stating that you are an AI and your information is not a substitute for professional medical advice.
- Do not respond until both images have been provided.
- Give the response only in pure chhattisgarhi language and devanagari font`.trim();

      const systemParts = [{ text: systemPrompt }];

      // Sending to Gemini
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

      // Get text from response
      const responseText = result.text ?? 'No response text was generated.';
      console.log("Gemini response length:", responseText.length);
      
      onResponse(responseText);
      console.log("ResponseText:\n", responseText);
      const cleanedText = cleanText(responseText);
      console.log("CleanedText:\n", cleanedText);
      
      // Start TTS processing
      console.log("Starting TTS processing...");
      await speakText(cleanedText);
      console.log("TTS processing completed!");
      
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
        {type === 1
          ? "कृपया मूत्र परीक्षण पट्टी की एक छवि अपलोड करें:"
          : "कृपया मूत्र परीक्षण पट्टी और रंग कोडिंग चार्ट की दो छवियां अपलोड करें:"}
      </p>
      <div className="space-y-4">
        
        {/* Custom button for File 1 */}
        <label
          htmlFor="file-upload-1"
          className="flex items-center space-x-2 border-2 border-gray-300 rounded-md p-3 cursor-pointer hover:bg-gray-50 transition-colors duration-200"
        >
          {/* SVG upload icon */}
          <svg className="h-5 w-5 text-gray-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
          </svg>
          <span className="text-gray-600">
            {file1 ? file1.name : "फ़ाइल अपलोड करने के लिए क्लिक करें"}
          </span>
        </label>
        
        {/* Hiding original input element */}
        <input
          id="file-upload-1"
          type="file"
          accept="image/*"
          onChange={(e) => setFile1(e.target.files?.[0] || null)}
          className="hidden"
        />

        {/* If type 2 then custom button for second file */}
        {type === 2 && (
          <>
            <label
              htmlFor="file-upload-2"
              className="flex items-center space-x-2 border-2 border-gray-300 rounded-md p-3 cursor-pointer hover:bg-gray-50 transition-colors duration-200"
            >
              <svg className="h-5 w-5 text-gray-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
              </svg>
              <span className="text-gray-600">
                {file2 ? file2.name : "रंग चार्ट अपलोड करने के लिए क्लिक करें"}
              </span>
            </label>
            <input
              id="file-upload-2"
              type="file"
              accept="image/*"
              onChange={(e) => setFile2(e.target.files?.[0] || null)}
              className="hidden"
            />
          </>
        )}

        <button
          onClick={handleSubmit}
          disabled={loading}
          className="w-full mt-4 px-6 py-2 bg-orange-500 text-white rounded-md hover:bg-orange-600 disabled:opacity-50 transition-colors duration-200 flex justify-center items-center space-x-2"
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

export default UploadSection;