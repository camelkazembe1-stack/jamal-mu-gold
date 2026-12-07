'use strict';

(() => {
  const root = document.getElementById('jamal-ai-root');
  if (!root || root.dataset.initialized === 'true') return;
  root.dataset.initialized = 'true';

  const form = root.querySelector('[data-ai-form]');
  const input = root.querySelector('[data-ai-input]');
  const sendButton = root.querySelector('[data-ai-send]');
  const attachButton = root.querySelector('[data-ai-attach]');
  const fileInput = root.querySelector('[data-ai-file-input]');
  const attachmentList = root.querySelector('[data-ai-attachments]');
  const messages = root.querySelector('[data-ai-messages]');
  const status = root.querySelector('[data-ai-status]');
  const welcome = root.querySelector('.jamal-ai__welcome');
  let selectedFiles = [];
  let isSending = false;

  // Block audio/video by MIME type and common extensions while allowing other file types.
  const blockedExtensions = new Set([
    '3g2', '3gp', 'aac', 'aif', 'aiff', 'amr', 'avi', 'flac', 'm4a', 'm4v',
    'mkv', 'mov', 'mp3', 'mp4', 'mpeg', 'mpg', 'ogg', 'opus', 'wav', 'webm',
    'wma', 'wmv'
  ]);

  function isBlockedMedia(file) {
    const mime = String(file.type || '').toLowerCase();
    const extension = String(file.name || '').split('.').pop().toLowerCase();
    return mime.startsWith('audio/') || mime.startsWith('video/') || blockedExtensions.has(extension);
  }

  function updateSendButton() {
    sendButton.disabled = isSending || (!input.value.trim() && selectedFiles.length === 0);
  }

  function addMessage(text, kind) {
    const message = document.createElement('div');
    message.className = 'jamal-ai__message jamal-ai__message--' + kind;
    message.textContent = text;
    messages.appendChild(message);
    welcome.hidden = true;
    message.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    return message;
  }

  function renderAttachments() {
    attachmentList.replaceChildren();
    selectedFiles.forEach((file, index) => {
      const chip = document.createElement('span');
      chip.className = 'jamal-ai__attachment';

      const name = document.createElement('span');
      name.className = 'jamal-ai__attachment-name';
      name.textContent = file.name;

      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'jamal-ai__attachment-remove';
      remove.textContent = '×';
      remove.setAttribute('aria-label', 'Remove ' + file.name);
      remove.addEventListener('click', () => {
        selectedFiles.splice(index, 1);
        renderAttachments();
        updateSendButton();
      });

      chip.append(name, remove);
      attachmentList.appendChild(chip);
    });
  }

  function setWorking(working) {
    isSending = working;
    let indicator = messages.querySelector('[data-ai-working]');
    if (working && !indicator) {
      indicator = document.createElement('div');
      indicator.className = 'jamal-ai__working';
      indicator.dataset.aiWorking = 'true';
      indicator.innerHTML = '<span class="jamal-ai__spinner" aria-hidden="true"></span><span>JAMAL AI is working...</span>';
      messages.appendChild(indicator);
      welcome.hidden = true;
    } else if (!working && indicator) {
      indicator.remove();
    }
    updateSendButton();
  }

  attachButton.addEventListener('click', () => fileInput.click());

  fileInput.addEventListener('change', () => {
    const accepted = [];
    const rejected = [];
    Array.from(fileInput.files || []).forEach((file) => {
      if (isBlockedMedia(file)) rejected.push(file.name);
      else accepted.push(file);
    });

    selectedFiles.push(...accepted);
    renderAttachments();
    if (rejected.length) {
      status.textContent = 'Audio and video files are not supported: ' + rejected.join(', ');
    } else {
      status.textContent = '';
    }
    fileInput.value = '';
    updateSendButton();
  });

  input.addEventListener('input', () => {
    input.style.height = 'auto';
    input.style.height = Math.min(input.scrollHeight, 180) + 'px';
    updateSendButton();
  });

  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      if (!sendButton.disabled) form.requestSubmit();
    }
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const prompt = input.value.trim();
    if (isSending || (!prompt && selectedFiles.length === 0)) return;

    const files = selectedFiles.slice();
    const displayText = [prompt, ...files.map((file) => '📎 ' + file.name)].filter(Boolean).join('\n');
    addMessage(displayText, 'user');
    input.value = '';
    input.style.height = '40px';
    selectedFiles = [];
    renderAttachments();
    status.textContent = '';

    const handler = window.JAMAL_AI_HANDLER;
    if (typeof handler !== 'function') {
      addMessage('The AI interface is ready, but its AI service has not been connected yet.', 'assistant');
      status.textContent = 'AI service connection is required before questions can be answered.';
      updateSendButton();
      return;
    }

    setWorking(true);
    try {
      const result = await handler({ prompt, files });
      const answer = typeof result === 'string'
        ? result
        : result && (result.answer || result.text);
      addMessage(answer || 'The AI service returned no answer.', 'assistant');
    } catch (error) {
      addMessage(error && error.message ? error.message : 'The AI request could not be completed.', 'assistant');
    } finally {
      setWorking(false);
    }
  });

  updateSendButton();
})();
