/**
 * -------------------------------------------------------------
 * engine.js - Generative UI Compiler Engine
 * Simulates compilation or queries the Gemini REST API live
 * -------------------------------------------------------------
 */

const Engine = (function() {

  // Compile prompt and HTML
  async function compile(promptText, domHTML, useLiveAI, apiKey) {
    if (useLiveAI && apiKey) {
      return await compileWithGemini(promptText, domHTML, apiKey);
    } else {
      return await compileSimulation(promptText);
    }
  }

  // Simulated Compiler (Zero-install Guided Demo)
  async function compileSimulation(promptText) {
    // Delay to simulate processing (1.5 seconds)
    await new Promise(resolve => setTimeout(resolve, 1500));

    const p = promptText.toLowerCase();

    // Match scenarios by keywords
    if (p.includes('in progress') || p.includes('column') || p.includes('middle')) {
      return {
        success: true,
        scenario: 'layout',
        logs: [
          '⚡ [VLM] Analyzing layout structure...',
          '🔍 [DOM] Parsed 2 Kanban columns (To Do, Done).',
          '🛠️ [COMPILER] Injected layout column: "In Progress" at index 1.',
          '🎨 [THEMING] Recalculated grid CSS columns: repeat(3, 1fr).',
          '🔥 [HOT RELOAD] Mounting new sandbox DOM tree...'
        ]
      };
    } else if (p.includes('priority') || p.includes('tag') || p.includes('high') || p.includes('medium') || p.includes('low')) {
      return {
        success: true,
        scenario: 'tags',
        logs: [
          '⚡ [VLM] Analyzing task card nodes...',
          '🔍 [DOM] Found 3 active task cards (task-1, task-2, task-3).',
          '🛠️ [COMPILER] Injecting Priority Badge elements to cards.',
          '🎨 [THEMING] Loaded HSL colors: High (red), Medium (amber), Low (emerald).',
          '⚡ [COMPILER] Appended dropdown select controls to task header.',
          '🔥 [HOT RELOAD] Mounting new sandbox DOM tree...'
        ]
      };
    } else if (p.includes('pomodoro') || p.includes('timer') || p.includes('clock') || p.includes('time')) {
      return {
        success: true,
        scenario: 'timer',
        logs: [
          '⚡ [VLM] Analyzing app header context...',
          '🔍 [DOM] Parsed board header element (#sb-header).',
          '🛠️ [COMPILER] Synthesizing widget component: Pomodoro Timer (25m duration).',
          '⚡ [COMPILER] Appending dynamic countdown controller script.',
          '🔥 [HOT RELOAD] Mounting new sandbox DOM tree...'
        ]
      };
    } else {
      // Smart Fallback Scenario
      return {
        success: true,
        scenario: 'custom',
        logs: [
          '⚡ [VLM] Custom request received.',
          '🔍 [DOM] Parsing structure of current Sandbox Canvas...',
          '🛠️ [COMPILER] Synthesizing custom component change...',
          '🎨 [THEMING] Harmonizing colors with space-tech theme variables.',
          '🔥 [HOT RELOAD] Rendering fallback custom interactive state...'
        ],
        customHTML: true
      };
    }
  }

  // Real-time API Client (Call Gemini REST endpoints directly client-side!)
  async function compileWithGemini(promptText, domHTML, apiKey) {
    const apiURL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;

    const systemInstruction = `
      You are the FeatureReport AI Generative UI Engine.
      The user is running a live Kanban task app and has requested a feature change.
      Below is the raw innerHTML structure of their current "#todo-app-root" container and their feature prompt.
      
      Your goal is to parse their HTML, understand their request, and output an updated, modified, and beautifully styled HTML structure.
      
      Guidelines:
      1. RETAIN the layout and general structure of the board. The board must remain draggable and interactive.
      2. INJECT their requested feature directly into the HTML (e.g. styling, forms, widgets, buttons, input fields, tags, columns).
      3. RETAIN existing tasks in the lists.
      4. Make sure any new buttons or widgets are fully interactive by outputting a small JavaScript payload in "newJS" to attach events or actions.
      
      You must respond ONLY with a clean JSON block of this format:
      {
        "success": true,
        "logs": [
          "Streaming compiled lines...",
          "Analyzing DOM nodes...",
          "Hot-reloading sandbox component..."
        ],
        "newHTML": "...",  // The COMPLETE updated innerHTML content to replace inside "#todo-app-root". Must be highly stylized, matching the space-tech theme.
        "newJS": "..." // A string of JavaScript code to execute immediately after rendering newHTML to make any buttons, inputs, or interactive modules work (e.g. setting up event listeners on class names). Use standard JS.
      }
      
      Ensure your response is valid, clean, and properly escaped JSON. Do NOT wrap it in markdown block like \`\`\`json. Output raw JSON text.
    `;

    const userPrompt = `
      CURRENT APPLICATION INNER-HTML:
      """
      ${domHTML}
      """
      
      USER FEATURE REQUEST:
      """
      ${promptText}
      """
    `;

    try {
      const response = await fetch(apiURL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          contents: [
            {
              role: 'user',
              parts: [
                { text: systemInstruction },
                { text: userPrompt }
              ]
            }
          ],
          generationConfig: {
            responseMimeType: "application/json"
          }
        })
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error?.message || `HTTP ${response.status} Error`);
      }

      const responseData = await response.json();
      const rawText = responseData.candidates?.[0]?.content?.parts?.[0]?.text;
      
      if (!rawText) {
        throw new Error("Empty response from Gemini API.");
      }

      // Parse JSON
      const result = JSON.parse(rawText.trim());
      return result;

    } catch (err) {
      console.error(err);
      return {
        success: false,
        error: err.message
      };
    }
  }

  // Exports
  return {
    compile: compile
  };

})();
