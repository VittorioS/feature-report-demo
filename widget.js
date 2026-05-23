/**
 * -------------------------------------------------------------
 * widget.js - FeatureReport Injected Feedback Widget
 * Controls the floating circular feedback button and drawer modal
 * -------------------------------------------------------------
 */

const Widget = (function() {

  let isOpen = false;

  // Inject the widget elements dynamically inside the sandbox viewport
  function init() {
    const container = document.getElementById('widget-container');
    if (!container) return;

    container.innerHTML = `
      <!-- Floating Bubble -->
      <div id="fr-bubble" class="fr-widget-bubble" onclick="Widget.toggleWidget()">
        <span class="fr-feedback-icon">⚡</span>
        <span class="fr-close-icon">&times;</span>
      </div>

      <!-- Drawer Panel Card -->
      <div id="fr-panel" class="fr-widget-panel">
        <div class="fr-panel-header">
          <span class="logo-icon">⚡</span>
          <div>
            <h4>FeatureReport Widget</h4>
            <p>Capturing request & context live</p>
          </div>
        </div>

        <textarea id="fr-prompt-input" class="fr-textarea" placeholder="I wish this app had... (e.g. priority tags, a pomodoro timer, a middle 'In Progress' column)"></textarea>

        <!-- Automatically Captured Context Badge -->
        <div class="fr-badge-container">
          <span class="fr-badge-icon">📁</span>
          <div class="fr-badge-text">
            <strong>DOM Context Active</strong><br>
            Capturing #todo-app-root HTML structure
          </div>
          <span class="fr-badge-tag">HTML</span>
        </div>

        <button id="fr-submit-btn" class="action-btn primary-gradient" onclick="Widget.submitFeedback()">
          Generate Live Mockup
        </button>
      </div>
    `;
  }

  // Toggle widget drawer panel
  function toggleWidget() {
    const bubble = document.getElementById('fr-bubble');
    const panel = document.getElementById('fr-panel');
    if (!bubble || !panel) return;

    isOpen = !isOpen;

    if (isOpen) {
      bubble.classList.add('open');
      panel.classList.add('open');
      App.log('info', '[WIDGET] Widget opened. Ready to capture feature request.');
      // Focus textarea
      setTimeout(() => {
        const input = document.getElementById('fr-prompt-input');
        if (input) input.focus();
      }, 100);
    } else {
      bubble.classList.remove('open');
      panel.classList.remove('open');
    }
  }

  // Open the widget and pre-fill the prompt input
  function openWithPrompt(promptText) {
    if (!isOpen) toggleWidget();
    const input = document.getElementById('fr-prompt-input');
    if (input) {
      input.value = promptText;
      // Scroll to cursor
      input.selectionStart = input.selectionEnd = promptText.length;
    }
  }

  // Submit Feedback & Start Generative UI Compilation
  function submitFeedback() {
    const input = document.getElementById('fr-prompt-input');
    if (!input || !input.value.trim()) return;

    const userPrompt = input.value.trim();
    
    // Close Widget
    toggleWidget();
    
    // Clear Input
    input.value = '';

    // Capture DOM Context as raw HTML/DOM text structure
    const targetElement = document.getElementById('todo-app-root');
    const capturedDOMHTML = targetElement ? targetElement.innerHTML : '';

    App.log('info', `[WIDGET] Captured user request: "${userPrompt}"`);
    
    // Trigger Compiler Pipeline
    App.runPipeline(userPrompt, capturedDOMHTML);
  }

  // Exports
  return {
    init: init,
    toggleWidget: toggleWidget,
    openWithPrompt: openWithPrompt,
    submitFeedback: submitFeedback
  };

})();
