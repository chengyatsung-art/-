import { useState } from 'react';
import { Loader2, Copy, Check, ArrowRight, Eraser, FileText, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function QuestionFormatter() {
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [autoExplain, setAutoExplain] = useState(false);
  const [activeTab, setActiveTab] = useState<'choice' | 'fill-in' | 'cloze'>('choice');
  const [error, setError] = useState<string | null>(null);

  const handleFormat = async () => {
    if (!input.trim()) return;

    setLoading(true);
    setError(null);
    setOutput('');

    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        throw new Error('Gemini API Key is missing');
      }

      const model = 'gemini-3-flash-preview';
      let prompt = '';

      if (activeTab === 'choice') {
        prompt = `
        You are a professional exam question formatting assistant.
        Your task is to take unstructured or poorly formatted exam questions and convert them into a standardized format.

        **Input Format:**
        The input text may contain questions, options, answers, difficulty levels, and explanations in various formats.
        Answers might be embedded in the question, at the end, or in a batch format like "01-05 ADBBA".

        **Output Format Rules:**
        For each question, output exactly in this format:

        [Question Number]. [Question Text]
        A. [Option A]
        B. [Option B]
        C. [Option C]
        D. [Option D]
        答案：[Answer]
        难易程度：[Difficulty]
        答案解析：[Explanation]
        题型：[Type]

        **Specific Rules:**
        1. **Numbering:** Ensure questions are numbered sequentially (1, 2, 3...).
        2. **Options:** Ensure options are labeled A, B, C, D (or more if present) on separate lines.
        3. **Answer:** Extract the answer. If answers are provided in a batch (e.g., "1-5 ACBDD"), map them to the correct question.
        4. **Optional Fields:**
           - If "Difficulty" (难易程度) is not provided or cannot be inferred, OMIT the line.
           ${autoExplain 
             ? '- If "Explanation" (答案解析) is not provided, YOU MUST GENERATE a detailed and correct explanation for the answer.' 
             : '- If "Explanation" (答案解析) is not provided, OMIT the line.'}
           - If "Type" (题型) is not provided, try to infer it (e.g., "单选题" for single choice, "多选题" for multiple choice). If unsure, default to "单选题".
        5. **Language:** Keep the content in its original language (mostly Chinese based on the prompt), but use the specific labels "答案：", "难易程度：", "答案解析：", "题型：".
        6. **Spacing:** Add an empty line between questions.
        7. **Cleaning:** Remove any unnecessary artifacts or original formatting that doesn't fit the standard.

        **Example Input:**
        关于《花间集》说法错误的是：A. 作者是赵崇佐 B. 收录当时流行歌曲歌词 C. 针砭时弊 D. 内容是美女与爱情
        01-05 C

        **Example Output:**
        1. 关于《花间集》说法错误的是：
        A. 作者是赵崇佐
        B. 收录当时流行歌曲歌词
        C. 针砭时弊
        D. 内容是美女与爱情
        答案：C
        题型：单选题

        **Input to Process:**
        ${input}
      `;
      } else if (activeTab === 'fill-in') {
        prompt = `
        You are a professional exam question formatting assistant.
        Your task is to take unstructured or poorly formatted *fill-in-the-blank* exam questions and convert them into a standardized format.

        **Input Format:**
        The input text contains sentences with blanks (often represented by underscores, brackets, or missing words) and their corresponding answers.

        **Output Format Rules:**
        For each question, output exactly in this format:

        [Question Number]. [Question Text with underscores for blanks]
        答案：[Answer1]；[Answer2]；...
        难易程度：[Difficulty]
        答案解析：[Explanation]
        题型：填空题

        **Specific Rules:**
        1. **Numbering:** Ensure questions are numbered sequentially.
        2. **Blanks:** Ensure the question text uses underscores \`__\` to represent blanks.
        3. **Answers:** Extract the answers. If there are multiple blanks in one question, separate the answers with a Chinese semicolon \`；\`. **The answers MUST be listed in the exact order of the blanks in the question.** End the answer line with a semicolon.
        4. **Optional Fields:**
           - If "Difficulty" (难易程度) is not provided or cannot be inferred, OMIT the line.
           ${autoExplain 
             ? '- If "Explanation" (答案解析) is not provided, YOU MUST GENERATE a detailed and correct explanation for the answer.' 
             : '- If "Explanation" (答案解析) is not provided, OMIT the line.'}
           - "Type" (题型) is always "填空题".
        5. **Language:** Keep the content in its original language.
        6. **Spacing:** Add an empty line between questions.

        **Example Input:**
        3. 中国诗经的写作方式不包括__、___、____。 (赋, 比, 兴)

        **Example Output:**
        3. 中国诗经的写作方式不包括__、___、____。
        答案：赋；比；兴；
        难易程度：易
        答案解析：中国诗经的写作方式不包括赋、比、兴。
        题型：填空题

        **Input to Process:**
        ${input}
        `;
      } else if (activeTab === 'cloze') {
        prompt = `
        You are a professional exam question formatting assistant specialized in **Cloze Tests (完型填空)**.
        
        **Input Format:**
        The input usually consists of a **Passage** with numbered blanks (e.g., 1, (1), [1], or just blanks) followed by a list of **Options** for each blank.
        
        **Output Format Rules:**
        
        **Part 1: The Passage**
        - Output the full passage text at the top.
        - Ensure the blanks in the passage are standardized to 【Number】 format (e.g., 【1】, 【2】) to match the questions.
        
        **Part 2: The Questions**
        - For each blank, format the corresponding options as a question.
        - Since Cloze questions usually don't have a specific question text (just the blank), use the number as the question text (e.g., "1", "2").
        
        Format each question exactly like this:
        
        [Number].
        A. [Option A]
        B. [Option B]
        C. [Option C]
        D. [Option D]
        答案：[Answer]
        难易程度：[Difficulty]
        答案解析：[Explanation]
        题型：完型填空
        
        **Specific Rules:**
        1. **Numbering:** Ensure questions correspond to the blanks in the passage.
        2. **Options:** Standardize to A, B, C, D.
        3. **Answers:** Extract answers if provided (embedded or at the end).
        4. **Optional Fields:**
           - If "Difficulty" is missing, OMIT the line.
           ${autoExplain 
             ? '- If "Explanation" is missing, YOU MUST GENERATE a detailed explanation explaining why the correct word fits the context of the passage.' 
             : '- If "Explanation" is missing, OMIT the line.'}
           - "Type" is always "完型填空".
        5. **Spacing:** Add an empty line between the passage and the first question, and between questions.
        
        **Example Input:**
        Last week I went to the (1) ___. I bought some (2) ___.
        1. A. park B. zoo C. shop D. school
        2. A. apples B. air C. time D. water
        1-2 CA
        
        **Example Output:**
        Last week I went to the 【1】. I bought some 【2】.
        
        1.
        A. park
        B. zoo
        C. shop
        D. school
        答案：C
        题型：完型填空
        
        2.
        A. apples
        B. air
        C. time
        D. water
        答案：A
        题型：完型填空
        
        **Input to Process:**
        ${input}
        `;
      }

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
          }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error?.message || `API Error: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text;

      if (text) {
        setOutput(text);
      } else {
        throw new Error('No response text from AI');
      }
    } catch (err: any) {
      console.error('Error formatting questions:', err);
      setError(err.message || 'Failed to format questions. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = () => {
    if (!output) return;
    navigator.clipboard.writeText(output);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const clearAll = () => {
    setInput('');
    setOutput('');
    setError(null);
  };

  return (
    <div className="flex flex-col h-screen bg-slate-50 text-slate-900 font-sans">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between shadow-sm z-10">
        <div className="flex items-center gap-3">
          <div className="bg-indigo-600 p-2 rounded-lg">
            <FileText className="w-5 h-5 text-white" />
          </div>
          <h1 className="text-xl font-semibold text-slate-800 tracking-tight">
            Question Formatter <span className="text-slate-400 font-normal text-sm ml-2">AI-Powered</span>
          </h1>
        </div>
        <div className="flex items-center gap-4">
           {/* Placeholder for future actions */}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col md:flex-row overflow-hidden">
        
        {/* Input Pane */}
        <div className="flex-1 flex flex-col border-r border-slate-200 bg-white h-full min-h-[50vh]">
          <div className="px-6 py-3 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
            <div className="flex gap-1 bg-slate-200/50 p-1 rounded-lg">
              <button
                onClick={() => setActiveTab('choice')}
                className={cn(
                  "px-3 py-1 text-xs font-medium rounded-md transition-all",
                  activeTab === 'choice' 
                    ? "bg-white text-indigo-600 shadow-sm" 
                    : "text-slate-500 hover:text-slate-700"
                )}
              >
                Choice Questions
              </button>
              <button
                onClick={() => setActiveTab('fill-in')}
                className={cn(
                  "px-3 py-1 text-xs font-medium rounded-md transition-all",
                  activeTab === 'fill-in' 
                    ? "bg-white text-indigo-600 shadow-sm" 
                    : "text-slate-500 hover:text-slate-700"
                )}
              >
                Fill-in-the-Blank
              </button>
              <button
                onClick={() => setActiveTab('cloze')}
                className={cn(
                  "px-3 py-1 text-xs font-medium rounded-md transition-all",
                  activeTab === 'cloze' 
                    ? "bg-white text-indigo-600 shadow-sm" 
                    : "text-slate-500 hover:text-slate-700"
                )}
              >
                Cloze Test
              </button>
            </div>
            <button 
              onClick={clearAll}
              className="text-xs flex items-center gap-1.5 text-slate-500 hover:text-red-600 transition-colors px-2 py-1 rounded hover:bg-slate-100"
            >
              <Eraser className="w-3.5 h-3.5" />
              Clear
            </button>
          </div>
          <div className="flex-1 relative group">
            <textarea
              className="w-full h-full p-6 resize-none focus:outline-none text-slate-700 font-mono text-sm leading-relaxed bg-transparent"
              placeholder={activeTab === 'choice' 
                ? "Paste your choice questions here...\n\nExample:\n1. What is the capital of France? A. London B. Paris C. Berlin D. Madrid Answer: B" 
                : activeTab === 'fill-in'
                  ? "Paste your fill-in-the-blank questions here...\n\nExample:\nThe capital of France is ___. (Paris)"
                  : "Paste your cloze test here (Passage + Options)...\n\nExample:\nI went to the (1) ___. \n1. A. park B. shop"}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              spellCheck={false}
            />
          </div>
          <div className="p-4 border-t border-slate-100 bg-white flex justify-between items-center">
            <label className="flex items-center gap-2 text-sm text-slate-600 cursor-pointer select-none hover:text-slate-900 transition-colors">
              <div className="relative flex items-center">
                <input 
                  type="checkbox" 
                  className="peer sr-only"
                  checked={autoExplain}
                  onChange={(e) => setAutoExplain(e.target.checked)}
                />
                <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-indigo-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-indigo-600"></div>
              </div>
              <span className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
                Auto-Generate Explanations
              </span>
            </label>

            <button
              onClick={handleFormat}
              disabled={loading || !input.trim()}
              className={cn(
                "flex items-center gap-2 px-6 py-2.5 rounded-lg font-medium transition-all shadow-sm",
                loading || !input.trim()
                  ? "bg-slate-100 text-slate-400 cursor-not-allowed"
                  : "bg-indigo-600 text-white hover:bg-indigo-700 hover:shadow-md active:transform active:scale-95"
              )}
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  Format Questions
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </div>

        {/* Output Pane */}
        <div className="flex-1 flex flex-col bg-slate-50/30 h-full min-h-[50vh]">
          <div className="px-6 py-3 border-b border-slate-200 flex justify-between items-center bg-white">
            <h2 className="text-sm font-medium text-slate-500 uppercase tracking-wider">Formatted Output</h2>
            <button
              onClick={copyToClipboard}
              disabled={!output}
              className={cn(
                "text-xs flex items-center gap-1.5 px-3 py-1.5 rounded-md transition-all border",
                !output 
                  ? "text-slate-300 border-transparent cursor-not-allowed"
                  : copied
                    ? "bg-emerald-50 text-emerald-600 border-emerald-200"
                    : "bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:bg-slate-50"
              )}
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  Copied!
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  Copy Result
                </>
              )}
            </button>
          </div>
          
          <div className="flex-1 overflow-auto p-6 relative">
            {error ? (
              <div className="flex flex-col items-center justify-center h-full text-center p-8">
                <div className="bg-red-50 text-red-500 p-3 rounded-full mb-4">
                  <FileText className="w-6 h-6" />
                </div>
                <h3 className="text-slate-800 font-medium mb-2">Processing Error</h3>
                <p className="text-slate-500 text-sm max-w-xs">{error}</p>
              </div>
            ) : output ? (
              <div className="prose prose-slate max-w-none prose-sm font-mono whitespace-pre-wrap text-slate-800 bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                {output}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-center p-8 opacity-40 select-none">
                <div className="bg-slate-100 p-4 rounded-full mb-4">
                  <FileText className="w-8 h-8 text-slate-400" />
                </div>
                <p className="text-slate-500 font-medium">Formatted questions will appear here</p>
                <p className="text-slate-400 text-sm mt-2">Enter text on the left and click Format</p>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
