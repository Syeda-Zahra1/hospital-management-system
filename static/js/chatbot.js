(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', function () {
    const widget = document.getElementById('hms-help-widget');
    if (!widget) return;

    const toggle = widget.querySelector('#hms-chat-toggle');
    const chatWindow = widget.querySelector('#hms-chat-window');
    const closeButton = widget.querySelector('#hms-chat-close');
    const form = widget.querySelector('#hms-chat-form');
    const input = widget.querySelector('#hms-chat-input');
    const sendButton = widget.querySelector('#hms-chat-send');
    const messages = widget.querySelector('#hms-chat-messages');
    const suggestions = widget.querySelector('#hms-chat-suggestions');

    function appendMessage(text, kind) {
      const message = document.createElement('div');
      message.className = 'hms-chat-message ' + kind;
      message.textContent = text;
      messages.appendChild(message);
      messages.scrollTop = messages.scrollHeight;
      return message;
    }

    function showTypingIndicator() {
      const indicator = document.createElement('div');
      indicator.className = 'hms-chat-message status';
      indicator.setAttribute('role', 'status');
      indicator.setAttribute('aria-label', 'Assistant is typing');
      indicator.innerHTML = '<span class="hms-chat-typing-dot"></span><span class="hms-chat-typing-dot"></span><span class="hms-chat-typing-dot"></span>';
      messages.appendChild(indicator);
      messages.scrollTop = messages.scrollHeight;
      return indicator;
    }

    function setOpen(open) {
      chatWindow.hidden = !open;
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close HMS help chat' : 'Open HMS help chat');
      if (open) input.focus();
      else toggle.focus();
    }

    async function sendChatMessage(event) {
      if (event) event.preventDefault();
      const message = input.value.trim();
      if (!message || sendButton.disabled) return;

      appendMessage(message, 'user');
      input.value = '';
      input.style.height = '';
      suggestions.hidden = true;
      sendButton.disabled = true;
      input.disabled = true;
      const typing = showTypingIndicator();
      const controller = new AbortController();
      const timeout = window.setTimeout(function () { controller.abort(); }, 15000);

      try {
        const csrfMeta = document.querySelector('meta[name="csrf-token"]');
        const response = await fetch('/api/chat', {
          method: 'POST',
          credentials: 'same-origin',
          headers: {
            'Content-Type': 'application/json',
            'X-CSRFToken': csrfMeta ? csrfMeta.content : ''
          },
          body: JSON.stringify({ message: message }),
          signal: controller.signal
        });

        typing.remove();
        if (response.status === 429) {
          appendMessage('Too many messages just now. Please wait a moment and try again.', 'assistant');
          return;
        }
        if (response.status === 403 || response.status === 401) {
          appendMessage('You are not authorized to use this help assistant. Please sign in with a staff account.', 'assistant');
          return;
        }
        if (response.status === 422) {
          appendMessage('Please do not share patient information, email addresses, or phone numbers. Ask a general HMS workflow question instead.', 'assistant');
          return;
        }
        if (response.status === 400 || response.status === 413 || response.status === 415) {
          appendMessage('Your message could not be sent. Please check it and try again.', 'assistant');
          return;
        }
        if (!response.ok) {
          appendMessage('The help assistant is temporarily unavailable. Please try again later.', 'assistant');
          return;
        }

        const data = await response.json();
        if (typeof data.reply !== 'string' || !data.reply.trim()) {
          appendMessage('The help assistant could not prepare a response. Please try again.', 'assistant');
          return;
        }
        appendMessage(data.reply, 'assistant');
      } catch (error) {
        typing.remove();
        appendMessage(
          error.name === 'AbortError'
            ? 'The request timed out. Please try again.'
            : 'Could not reach the help assistant. Check your connection and try again.',
          'assistant'
        );
      } finally {
        window.clearTimeout(timeout);
        sendButton.disabled = false;
        input.disabled = false;
        if (!chatWindow.hidden) input.focus();
      }
    }

    toggle.addEventListener('click', function () {
      setOpen(chatWindow.hidden);
    });
    closeButton.addEventListener('click', function () {
      setOpen(false);
    });
    form.addEventListener('submit', sendChatMessage);
    input.addEventListener('keydown', function (event) {
      if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        form.requestSubmit();
      }
    });
    input.addEventListener('input', function () {
      input.style.height = '';
      input.style.height = Math.min(input.scrollHeight, 112) + 'px';
    });
    widget.querySelectorAll('[data-chat-suggestion]').forEach(function (button) {
      button.addEventListener('click', function () {
        input.value = button.textContent.trim();
        form.requestSubmit();
      });
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && !chatWindow.hidden) setOpen(false);
    });
  });
})();
