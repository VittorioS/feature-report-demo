/**
 * -------------------------------------------------------------
 * app.js - Main Application Orchestrator
 * Coordinates UI flows, animations, terminal logging, and settings
 * -------------------------------------------------------------
 */

const App = (function() {

  // Global Settings State
  let config = {
    useLiveAI: false,
    apiKey: ''
  };

  // Initialize App Modules & Event Listeners
  function init() {
    // Load local storage settings if any
    loadConfig();

    // Init Sandbox & Widget
    Sandbox.init();
    Widget.init();

    // Event Bindings
    setupEventBindings();
    
    log('system', '[SYSTEM] FeatureReport dashboard ready. Dual-mode active.');
  }

  // Setup Event Bindings
  function setupEventBindings() {
    // Clear Logs Button
    const clearBtn = document.getElementById('clear-logs-btn');
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        const terminal = document.getElementById('terminal-body');
        if (terminal) {
          terminal.innerHTML = '<div class="log-line system">[SYSTEM] Terminal logs cleared. Active.</div>';
        }
      });
    }

    // Modal Settings Dialog
    const settingsBtn = document.getElementById('toggle-settings-btn');
    const closeSettingsBtn = document.getElementById('close-settings-btn');
    const saveSettingsBtn = document.getElementById('save-settings-btn');
    const settingsModal = document.getElementById('settings-modal');
    const enableLiveSwitch = document.getElementById('enable-live-ai');
    const apiKeyContainer = document.getElementById('api-key-container');
    const apiKeyInput = document.getElementById('gemini-api-key');

    if (settingsBtn && settingsModal) {
      settingsBtn.addEventListener('click', () => {
        // Load active values into inputs
        if (enableLiveSwitch) {
          enableLiveSwitch.checked = config.useLiveAI;
          toggleApiKeyField(config.useLiveAI);
        }
        if (apiKeyInput) apiKeyInput.value = config.apiKey;
        settingsModal.classList.add('open');
      });
    }

    if (closeSettingsBtn && settingsModal) {
      closeSettingsBtn.addEventListener('click', () => {
        settingsModal.classList.remove('open');
      });
    }

    if (enableLiveSwitch) {
      enableLiveSwitch.addEventListener('change', (e) => {
        toggleApiKeyField(e.target.checked);
      });
    }

    if (saveSettingsBtn && settingsModal) {
      saveSettingsBtn.addEventListener('click', () => {
        config.useLiveAI = enableLiveSwitch ? enableLiveSwitch.checked : false;
        config.apiKey = apiKeyInput ? apiKeyInput.value.trim() : '';
        saveConfig();
        settingsModal.classList.remove('open');
        log('success', `[SETTINGS] Saved. Live AI Mode is now ${config.useLiveAI ? 'ENABLED' : 'DISABLED (Simulator Default)'}.`);
      });
    }

    // Bind Quick Demo Scenarios Buttons
    const scenarioBtns = document.querySelectorAll('.scenario-btn');
    scenarioBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const scenarioType = btn.getAttribute('data-scenario');
        let promptText = '';

        if (scenarioType === 'layout') {
          promptText = "Add a middle column called 'In Progress' between To Do and Done.";
        } else if (scenarioType === 'tags') {
          promptText = "Tasks need priority levels. Add High/Medium/Low tags to cards.";
        } else if (scenarioType === 'timer') {
          promptText = "Add an interactive Pomodoro timer to the top of the board.";
        }

        log('info', `[DEMO] Triggered Quick Scenario: ${scenarioType.toUpperCase()}`);
        Widget.openWithPrompt(promptText);
      });
    });
  }

  // Toggle Visibility of API key input field in settings
  function toggleApiKeyField(show) {
    const container = document.getElementById('api-key-container');
    if (container) {
      container.style.display = show ? 'flex' : 'none';
    }
  }

  // Load configuration from local storage
  function loadConfig() {
    const saved = localStorage.getItem('feature_report_config');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        config.useLiveAI = !!parsed.useLiveAI;
        config.apiKey = parsed.apiKey || '';
      } catch (err) {
        console.error("Failed to parse configurations", err);
      }
    }
  }

  // Save configuration to local storage
  function saveConfig() {
    localStorage.setItem('feature_report_config', JSON.stringify(config));
  }

  // Print a log message in the tech terminal
  function log(type, message) {
    const terminal = document.getElementById('terminal-body');
    if (!terminal) return;

    const line = document.createElement('div');
    line.className = `log-line ${type}`;
    line.textContent = message;
    
    terminal.appendChild(line);
    // Scroll to bottom
    terminal.scrollTop = terminal.scrollHeight;
  }

  // Manage UI Steps for the compiler visualizer pipeline
  function updatePipeline(activeStepId, isPulsing = false) {
    const steps = ['step-prompt', 'step-dom', 'step-ai', 'step-inject'];
    
    steps.forEach(stepId => {
      const el = document.getElementById(stepId);
      if (el) {
        el.classList.remove('active', 'pulsing');
        if (stepId === activeStepId) {
          el.classList.add('active');
          if (isPulsing) el.classList.add('pulsing');
        } else if (steps.indexOf(stepId) < steps.indexOf(activeStepId)) {
          el.classList.add('active');
        }
      }
    });
  }

  // Run the Generative Compiler Pipeline Workflow
  async function runPipeline(promptText, domHTML) {
    // Disable download and toggle buttons during compilation
    document.getElementById('view-mock-btn').disabled = true;
    document.getElementById('download-zip-btn').disabled = true;

    // STEP 1: Prompt Submitted
    updatePipeline('step-prompt', true);
    log('info', '------------------------------------------------');
    log('info', '[PIPELINE] Initializing feedback compiler loop...');
    log('info', `[PIPELINE] User feedback prompt captured.`);

    // Delay and enter STEP 2: DOM Scanner Capture
    await new Promise(resolve => setTimeout(resolve, 800));
    updatePipeline('step-dom', true);
    log('info', '[PIPELINE] Capture Action triggered.');
    
    // Trigger visual scanner scan overlay inside sandbox
    const scanner = document.getElementById('scanner-overlay');
    if (scanner) scanner.classList.add('active');
    log('info', '[PIPELINE] Parsing current task board raw innerHTML layout...');
    
    await new Promise(resolve => setTimeout(resolve, 1400));
    if (scanner) scanner.classList.remove('active');
    log('success', `[PIPELINE] Context capture successful! Captured ${domHTML.length} bytes of raw DOM structure.`);

    // STEP 3: VLM AI Compiler Processing
    updatePipeline('step-ai', true);
    log('info', `[PIPELINE] Submitting context and prompt to ${config.useLiveAI ? 'Live Gemini VLM' : 'Guided Compiler Simulator'}...`);
    
    // Run AI Engine
    const result = await Engine.compile(promptText, domHTML, config.useLiveAI, config.apiKey);

    if (result && result.success) {
      // Print logs from engine
      if (result.logs && Array.isArray(result.logs)) {
        result.logs.forEach(logLine => {
          log('code', logLine);
        });
      }

      // STEP 4: Hot Reload Injection
      updatePipeline('step-inject', true);
      log('info', '[PIPELINE] Compiler output generated successfully.');
      log('info', '[PIPELINE] Deploying new hot-reloaded features into Sandbox...');

      await new Promise(resolve => setTimeout(resolve, 600));

      if (config.useLiveAI && result.newHTML) {
        // Live Inject Output
        const root = document.getElementById('todo-app-root');
        if (root) {
          root.innerHTML = result.newHTML;
        }
        
        // Evaluate dynamic JS payload if outputted by LLM to make component live
        if (result.newJS) {
          try {
            eval(result.newJS);
            log('success', '[PIPELINE] Evaluated interactive JavaScript logic.');
          } catch (evalErr) {
            log('error', `[PIPELINE] Failed to evaluate interactive JS: ${evalErr.message}`);
          }
        }

        // Enable view/download buttons for Custom Scenario
        const mockBadge = document.getElementById('sandbox-version-badge');
        const mockBtn = document.getElementById('view-mock-btn');
        const originalBtn = document.getElementById('view-original-btn');
        const downloadBtn = document.getElementById('download-zip-btn');

        if (mockBadge) {
          mockBadge.textContent = 'Generative Mock';
          mockBadge.className = 'version-badge mock';
        }
        if (mockBtn) {
          mockBtn.disabled = false;
          mockBtn.classList.add('active');
        }
        if (originalBtn) originalBtn.classList.remove('active');
        if (downloadBtn) downloadBtn.disabled = false;
      } else {
        // Load Predefined Guided Scenario
        Sandbox.loadScenario(result.scenario);
      }

      log('success', '[PIPELINE] Hot-reload complete. App running in Generative Mock sandbox mode.');
      log('success', '✨ [SUCCESS] Ready to try out custom features or download mock application!');
    } else {
      // Failed compiling
      updatePipeline('step-prompt');
      log('error', `❌ [ERROR] AI compilation failed: ${result?.error || 'Unknown engine error.'}`);
      alert(`AI compiler error: ${result?.error || 'Unknown error.'}`);
    }
  }

  // Run on page load
  window.addEventListener('DOMContentLoaded', () => {
    init();
  });

  // Exports
  return {
    log: log,
    runPipeline: runPipeline
  };

})();
