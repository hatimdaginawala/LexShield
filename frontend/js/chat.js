/**
 * chat.js
 * Real flow (chatController/chatService/questionService):
 *   No existing chat -> POST /chats, then POST /chats/:id/messages
 *   Existing chat     -> POST /chats/:id/messages directly
 *
 * message.content is the RAW LLM text. When it follows the structured
 * "Applicable Act / Applicable Section / Explanation / Legal Excerpt /
 * Source Document / Confidence Score" format from ollamaService's prompt,
 * parseStructuredAnswer() extracts it into real fields and renderAnswerCard()
 * renders a proper component — not styled markdown text. Anything that
 * doesn't match the pattern (follow-ups, casual replies) falls back to
 * normal markdown rendering.
 */
(function () {
  'use strict';

  const { qs, qsa, el, escapeHtml, formatDate, debounce, copyToClipboard, downloadBlob } = window.Utils;

  const state = { currentChatId: null, chats: [], isSearching: false, isSending: false, messageCounter: 0 };

  async function init() {
    const user = window.Auth.guard();
    if (!user) return;

    window.Sidebar.init(user);
    window.Navbar.init(user);

    bindComposer();
    bindHeaderActions();
    bindListPanel();

    await loadChatList();

    const idParam = window.Utils.getParam('id');
    if (idParam) await openChat(idParam);
    else renderWelcome();
  }

  // ---------------------------------------------------------------------
  // Conversation list
  // ---------------------------------------------------------------------

  async function loadChatList() {
    const listEl = qs('#chat-list');
    listEl.innerHTML = '';
    for (let i = 0; i < 4; i++) {
      listEl.appendChild(el('div', { class: 'chat-list-item' }, [
        el('div', { class: 'skeleton', style: 'width:80%;height:12px;margin-bottom:6px;' }),
        el('div', { class: 'skeleton', style: 'width:50%;height:10px;' })
      ]));
    }
    try {
      const result = await window.Api.chats.list({ limit: 50 });
      state.chats = (result.data && result.data.chats) || [];
      renderChatList();
    } catch (err) {
      listEl.innerHTML = '';
      listEl.appendChild(el('div', { class: 'empty-state', style: 'padding:24px 16px;' }, [
        el('i', { class: 'fa-regular fa-triangle-exclamation empty-state__icon' }),
        el('div', { class: 'empty-state__title' }, ['Could not load conversations']),
        el('div', { class: 'empty-state__message' }, [err.message || 'Please try again.'])
      ]));
    }
  }

  function renderChatList(searchResults) {
    const listEl = qs('#chat-list');
    listEl.innerHTML = '';
    const items = searchResults || state.chats;

    if (!items || items.length === 0) {
      listEl.appendChild(el('div', { class: 'empty-state', style: 'padding:24px 16px;' }, [
        el('i', { class: 'fa-regular fa-comment-dots empty-state__icon' }),
        el('div', { class: 'empty-state__title' }, [searchResults ? 'No matches' : 'No conversations yet']),
        el('div', { class: 'empty-state__message' }, [searchResults ? 'Try a different search term.' : 'Start a new chat to begin.'])
      ]));
      return;
    }

    items.forEach((chat) => {
      const id = chat._id || chat.chatId;
      const isSearchResult = !!searchResults;
      const snippet = isSearchResult
        ? (chat.matchingMessages?.[0]?.preview || '')
        : (chat.messages?.[chat.messages.length - 1]?.content || 'No messages yet');

      const item = el('div', { class: `chat-list-item${id === state.currentChatId ? ' is-active' : ''}`, 'data-id': id }, [
        el('div', { class: 'chat-list-item__title' }, [
          chat.isPinned ? el('i', { class: 'fa-solid fa-thumbtack' }) : null,
          el('span', { class: 'truncate' }, [chat.title || 'Untitled conversation'])
        ].filter(Boolean)),
        el('div', { class: 'chat-list-item__snippet' }, [snippet]),
        el('div', { class: 'chat-list-item__time' }, [formatDate(chat.updatedAt, 'relative')]),
        isSearchResult ? null : el('button', { type: 'button', class: 'chat-list-item__menu-btn' }, [el('i', { class: 'fa-solid fa-ellipsis' })])
      ].filter(Boolean));

      item.addEventListener('click', (e) => {
        if (e.target.closest('.chat-list-item__menu-btn')) return;
        navigateToChat(id);
      });

      const menuBtn = item.querySelector('.chat-list-item__menu-btn');
      if (menuBtn) {
        menuBtn.addEventListener('click', (e) => { e.stopPropagation(); openChatMenu(menuBtn, chat); });
      }

      listEl.appendChild(item);
    });
  }

  function bindListPanel() {
    qs('#new-chat-btn')?.addEventListener('click', () => {
      state.currentChatId = null;
      history.pushState({}, '', 'chat.html');
      renderWelcome();
      renderChatList();
    });

    qs('#toggle-list-btn')?.addEventListener('click', () => {
      qs('.chat-layout')?.classList.toggle('is-list-collapsed');
    });

    const searchInput = qs('#chat-search-input');
    if (searchInput) {
      searchInput.addEventListener('input', debounce(async (e) => {
        const q = e.target.value.trim();
        if (!q) { state.isSearching = false; renderChatList(); return; }
        try {
          const result = await window.Api.chats.search(q);
          state.isSearching = true;
          renderChatList(result.data || []);
        } catch (err) {
          window.Toast.error('Search failed', err.message);
        }
      }, 350));
    }
  }

  function openChatMenu(anchorBtn, chat) {
    const id = chat._id;
    qsa('.chat-context-menu').forEach((m) => m.remove());

    const menu = el('div', { class: 'dropdown__panel is-open chat-context-menu', style: 'position:absolute; min-width:180px;' }, [
      el('button', { type: 'button', class: 'dropdown__item', onClick: () => { renameChat(id, chat.title); menu.remove(); } }, [el('i', { class: 'fa-solid fa-pen' }), 'Rename']),
      el('button', { type: 'button', class: 'dropdown__item', onClick: () => { togglePin(id); menu.remove(); } }, [el('i', { class: 'fa-solid fa-thumbtack' }), chat.isPinned ? 'Unpin' : 'Pin']),
      el('button', { type: 'button', class: 'dropdown__item', onClick: () => { toggleArchive(id); menu.remove(); } }, [el('i', { class: 'fa-solid fa-box-archive' }), chat.isArchived ? 'Unarchive' : 'Archive']),
      el('button', { type: 'button', class: 'dropdown__item', onClick: () => { exportChat(id); menu.remove(); } }, [el('i', { class: 'fa-solid fa-download' }), 'Export as Markdown']),
      el('div', { class: 'dropdown__divider' }),
      el('button', { type: 'button', class: 'dropdown__item dropdown__item--danger', onClick: () => { deleteChat(id); menu.remove(); } }, [el('i', { class: 'fa-solid fa-trash' }), 'Delete'])
    ]);

    document.body.appendChild(menu);
    const rect = anchorBtn.getBoundingClientRect();
    menu.style.top = `${rect.bottom + window.scrollY + 4}px`;
    menu.style.left = `${rect.right - 180 + window.scrollX}px`;

    setTimeout(() => {
      document.addEventListener('click', function closeMenu(e) {
        if (!menu.contains(e.target)) { menu.remove(); document.removeEventListener('click', closeMenu); }
      });
    }, 0);
  }

  async function renameChat(id, currentTitle) {
    if (!window.Swal) return;
    const { value: title } = await Swal.fire({
      title: 'Rename conversation', input: 'text', inputValue: currentTitle,
      showCancelButton: true, confirmButtonText: 'Save', confirmButtonColor: '#C96A43'
    });
    if (!title || !title.trim() || title === currentTitle) return;
    await updateChatTitle(id, title.trim());
  }

  async function updateChatTitle(id, title) {
    try {
      await window.Api.chats.updateTitle(id, title);
      window.Toast.success('Conversation renamed');
      if (id === state.currentChatId) qs('#chat-title-text').textContent = title;
      await loadChatList();
    } catch (err) { window.Toast.error('Could not rename', err.message); }
  }

  async function togglePin(id) {
    try { await window.Api.chats.togglePin(id); await loadChatList(); }
    catch (err) { window.Toast.error('Could not update pin', err.message); }
  }

  async function toggleArchive(id) {
    try {
      const result = await window.Api.chats.toggleArchive(id);
      window.Toast.success(result.data?.isArchived ? 'Conversation archived' : 'Conversation unarchived');
      await loadChatList();
      if (id === state.currentChatId) {
        state.currentChatId = null;
        history.pushState({}, '', 'chat.html');
        renderWelcome();
      }
    } catch (err) { window.Toast.error('Could not archive', err.message); }
  }

  async function exportChat(id) {
    try {
      const response = await window.Api.chats.export(id);
      const disposition = response.headers.get('Content-Disposition') || '';
      const match = disposition.match(/filename="?([^"]+)"?/);
      const filename = match ? match[1] : `conversation_${id}.md`;
      const text = await response.text();
      downloadBlob(text, filename, 'text/markdown');
    } catch (err) { window.Toast.error('Export failed', err.message); }
  }

  async function deleteChat(id) {
    const confirmed = await window.confirmAction({
      title: 'Delete this conversation?', text: 'This will permanently remove the conversation and its messages.', confirmText: 'Delete'
    });
    if (!confirmed) return;
    try {
      await window.Api.chats.delete(id);
      window.Toast.success('Conversation deleted');
      if (id === state.currentChatId) {
        state.currentChatId = null;
        history.pushState({}, '', 'chat.html');
        renderWelcome();
      }
      await loadChatList();
    } catch (err) { window.Toast.error('Could not delete', err.message); }
  }

  // ---------------------------------------------------------------------
  // Thread rendering
  // ---------------------------------------------------------------------

  function navigateToChat(id) {
    history.pushState({}, '', `chat.html?id=${id}`);
    openChat(id);
  }

  async function openChat(id) {
    state.currentChatId = id;
    qs('#chat-title-text').textContent = 'Loading…';
    qs('#chat-header-actions').classList.remove('hidden');

    const messagesEl = qs('#chat-messages');
    messagesEl.innerHTML = '';
    messagesEl.appendChild(el('div', { class: 'page-loader' }, [el('div', { class: 'spinner' }), 'Loading conversation…']));

    try {
      const result = await window.Api.chats.get(id);
      const chat = result.data;
      qs('#chat-title-text').textContent = chat.title || 'Untitled conversation';

      messagesEl.innerHTML = '';
      (chat.messages || []).forEach((msg) => renderMessage(msg.role, msg.content, msg.citations));
      scrollToBottom();
      renderChatList();
    } catch (err) {
      messagesEl.innerHTML = '';
      messagesEl.appendChild(el('div', { class: 'empty-state' }, [
        el('i', { class: 'fa-regular fa-triangle-exclamation empty-state__icon' }),
        el('div', { class: 'empty-state__title' }, ['Could not load this conversation']),
        el('div', { class: 'empty-state__message' }, [err.message || ''])
      ]));
    }
  }

  function renderWelcome() {
    qs('#chat-title-text').textContent = 'New conversation';
    qs('#chat-header-actions').classList.add('hidden');
    const messagesEl = qs('#chat-messages');
    messagesEl.innerHTML = '';
    messagesEl.appendChild(el('div', { class: 'chat-thread__welcome' }, [
      el('i', { class: 'fa-solid fa-scale-balanced' }),
      el('h3', {}, ['Ask about Indian cyber law']),
      el('p', {}, ['Get answers grounded in the IT Act, DPDP Act, and related rules — with every claim traced back to its source section.']),
      el('div', { class: 'chat-thread__suggested-prompts' }, [
        // promptChip('What counts as a data breach under the DPDP Act?'),
        // promptChip('What are the penalties for identity theft under the IT Act?'),
        // promptChip("What are an organization's breach notification duties?")
      ])
    ]));
  }

  function promptChip(text) {
    const chip = el('button', { type: 'button', class: 'suggested-prompt' }, [text]);
    chip.addEventListener('click', () => {
      const ta = qs('#composer-textarea');
      ta.value = text;
      autoGrow(ta);
      ta.focus();
    });
    return chip;
  }

  function renderMessage(role, content, citations) {
    const messagesEl = qs('#chat-messages');
    if (messagesEl.querySelector('.chat-thread__welcome')) messagesEl.innerHTML = '';

    const structured = role === 'assistant' ? parseStructuredAnswer(content) : null;
    const bubbleChildren = [structured ? renderAnswerCard(structured) : renderMarkdown(content)];

    if (role === 'assistant' && citations && citations.length > 0) bubbleChildren.push(renderCitationList(citations));
    if (role === 'assistant') {
      bubbleChildren.push(el('div', { class: 'message__disclaimer' }, [
        el('i', { class: 'fa-solid fa-circle-info', style: 'margin-top:1px;' }),
        el('span', {}, ['Educational information only — not a substitute for legal advice. Consult a qualified professional for your specific situation.'])
      ]));
    }

    const bubble = el('div', { class: 'message__bubble' }, bubbleChildren);
    const actions = role === 'assistant' ? buildMessageActions(content, citations) : null;

    const messageEl = el('div', { class: `message message--${role}` }, [
      el('div', { class: 'message__avatar' }, [el('i', { class: role === 'user' ? 'fa-solid fa-user' : 'fa-solid fa-scale-balanced' })]),
      el('div', { class: 'message__body' }, [bubble, actions].filter(Boolean))
    ]);

    messagesEl.appendChild(messageEl);
    return messageEl;
  }

  // ---------------------------------------------------------------------
  // Structured answer parsing — turns the raw LLM text (which follows
  // ollamaService's "Applicable Act / Applicable Section / Explanation /
  // Legal Excerpt / Source Document / Confidence Score" prompt format)
  // into real fields, instead of relying on styled markdown text matching.
  // ---------------------------------------------------------------------

  const FIELD_PATTERN = /(Applicable Act|Applicable Section|Explanation|Legal Excerpt|Source Document|Confidence Score)\s*:\s*/gi;

  function parseStructuredAnswer(text) {
    if (!text) return null;
    const matches = [...text.matchAll(FIELD_PATTERN)];
    if (matches.length < 3) return null; // not enough structure to justify the card layout

    const fields = {};
    for (let i = 0; i < matches.length; i++) {
      const key = matches[i][1].toLowerCase().replace(/\s+/g, '_');
      const start = matches[i].index + matches[i][0].length;
      const end = i + 1 < matches.length ? matches[i + 1].index : text.length;
      fields[key] = text.slice(start, end).trim().replace(/^["']|["']$/g, '');
    }

    if (!fields.explanation && !fields.legal_excerpt) return null;

    let confidence = null;
    if (fields.confidence_score) {
      const num = parseFloat(fields.confidence_score);
      if (!Number.isNaN(num)) confidence = num > 1 ? num / 100 : num;
    }

    return {
      actName: fields.applicable_act || '',
      section: fields.applicable_section || '',
      explanation: fields.explanation || '',
      legalExcerpt: fields.legal_excerpt || '',
      sourceDocument: fields.source_document || '',
      confidence
    };
  }

  function renderAnswerCard(a) {
    const confidenceClass = a.confidence === null ? null
      : a.confidence >= 0.75 ? 'high' : a.confidence >= 0.45 ? 'medium' : 'low';

    return el('div', { class: 'answer-card' }, [
      el('div', { class: 'answer-card__ref-row' }, [
        a.actName ? el('span', { class: 'answer-card__act-badge' }, [el('i', { class: 'fa-solid fa-gavel' }), a.actName]) : null,
        a.section ? el('span', { class: 'answer-card__section-badge' }, [`Sec. ${a.section}`]) : null,
        confidenceClass ? el('span', { class: `answer-card__confidence answer-card__confidence--${confidenceClass}` }, [
          el('i', { class: 'fa-solid fa-circle-check' }), `${Math.round(a.confidence * 100)}% confidence`
        ]) : null
      ].filter(Boolean)),

      a.explanation ? el('div', { class: 'answer-card__explanation' }, [a.explanation]) : null,

      a.legalExcerpt ? el('div', {}, [
        el('div', { class: 'answer-card__excerpt-label' }, ['Legal excerpt']),
        el('div', { class: 'answer-card__excerpt' }, [`"${a.legalExcerpt.replace(/^"|"$/g, '')}"`])
      ]) : null,

      a.sourceDocument ? el('div', { class: 'answer-card__source' }, [el('i', { class: 'fa-regular fa-file-lines' }), a.sourceDocument]) : null
    ].filter(Boolean));
  }

  function buildMessageActions(content, citations) {
    const copyBtn = el('button', { type: 'button', class: 'message-actions__btn', title: 'Copy' }, [el('i', { class: 'fa-regular fa-copy' })]);
    copyBtn.addEventListener('click', async () => {
      const ok = await copyToClipboard(content);
      window.Toast[ok ? 'success' : 'error'](ok ? 'Copied to clipboard' : 'Could not copy');
    });

    const bookmarkBtn = el('button', { type: 'button', class: 'message-actions__btn', title: 'Bookmark this answer' }, [el('i', { class: 'fa-regular fa-bookmark' })]);
    bookmarkBtn.addEventListener('click', async () => {
      bookmarkBtn.disabled = true;
      try {
        state.messageCounter += 1;
        const firstCitation = (citations && citations[0]) || {};
        await window.Api.bookmarks.create({
          type: 'chat_message',
          chatId: state.currentChatId,
          messageIndex: state.messageCounter,
          title: bookmarkTitleFrom(content, firstCitation.actName),
          content,
          actName: firstCitation.actName || '',
          section: firstCitation.section || '',
          citations: citations || []
        });
        bookmarkBtn.classList.add('is-bookmarked');
        bookmarkBtn.querySelector('i').className = 'fa-solid fa-bookmark';
        window.Toast.success('Bookmarked');
      } catch (err) {
        window.Toast.error('Could not bookmark', err.message);
      } finally {
        bookmarkBtn.disabled = false;
      }
    });

    return el('div', { class: 'message-actions' }, [copyBtn, bookmarkBtn]);
  }

  function bookmarkTitleFrom(content, actName) {
    const firstSentence = (content || '').split(/[.!?]/)[0]?.trim();
    if (firstSentence && firstSentence.length > 8) return firstSentence.slice(0, 100);
    return `Bookmark — ${actName || 'Indian Cyber Law'}`;
  }

  function renderCitationList(citations) {
    const list = el('div', { class: 'citation-list' });
    citations.forEach((c) => list.appendChild(renderCitationCard(c)));
    return list;
  }

  function renderCitationCard(citation) {
    const confidencePct = typeof citation.confidenceScore === 'number' ? Math.round(citation.confidenceScore * 100) : null;

    const card = el('div', { class: 'citation-card citation' }, [
      el('div', { class: 'citation-card__header' }, [
        el('div', { class: 'citation-card__ref' }, [
          el('i', { class: 'fa-solid fa-gavel' }),
          el('span', { class: 'citation__act truncate' }, [citation.actName || citation.title || 'Referenced source']),
          citation.section ? el('span', { class: 'citation__section' }, [`Sec. ${citation.section}`]) : null
        ].filter(Boolean)),
        el('div', { class: 'flex items-center gap-2' }, [
          confidencePct !== null ? el('span', { class: 'citation-card__confidence' }, [`${confidencePct}%`]) : null,
          el('i', { class: 'fa-solid fa-chevron-down citation-card__chevron' })
        ].filter(Boolean))
      ]),
      el('div', { class: 'citation-card__body' }, [
        citation.title ? el('div', { class: 'text-sm font-medium mb-2' }, [citation.title]) : null,
        el('div', { class: 'citation-card__excerpt' }, [citation.content || 'No excerpt available.']),
        el('div', { class: 'citation-card__source' }, [citation.sourcePage ? `Source page ${citation.sourcePage}` : 'Source page unavailable'])
      ].filter(Boolean))
    ]);

    card.querySelector('.citation-card__header').addEventListener('click', () => card.classList.toggle('is-open'));
    return card;
  }

  function renderMarkdown(text) {
    const wrapper = document.createElement('div');
    try {
      const html = window.marked ? window.marked.parse(text || '') : escapeHtml(text || '');
      wrapper.innerHTML = window.DOMPurify ? DOMPurify.sanitize(html) : html;
    } catch (e) {
      wrapper.textContent = text || '';
    }
    return wrapper;
  }

  function scrollToBottom() {
    const messagesEl = qs('#chat-messages');
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  // ---------------------------------------------------------------------
  // Sending messages
  // ---------------------------------------------------------------------

  function bindComposer() {
    const textarea = qs('#composer-textarea');
    const form = qs('#composer-form');

    textarea.addEventListener('input', () => autoGrow(textarea));
    textarea.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); form.requestSubmit(); }
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const text = textarea.value.trim();
      if (!text || state.isSending) return;
      textarea.value = '';
      autoGrow(textarea);
      sendMessage(text);
    });
  }

  function autoGrow(textarea) {
    textarea.style.height = 'auto';
    textarea.style.height = `${Math.min(textarea.scrollHeight, 160)}px`;
  }

  async function sendMessage(question) {
    state.isSending = true;
    setComposerDisabled(true);
    renderMessage('user', question, null);
    scrollToBottom();

    const messagesEl = qs('#chat-messages');
    const typingEl = el('div', { class: 'message message--assistant' }, [
      el('div', { class: 'message__avatar' }, [el('i', { class: 'fa-solid fa-scale-balanced' })]),
      el('div', { class: 'message__body' }, [el('div', { class: 'typing-indicator' }, [el('span'), el('span'), el('span')])])
    ]);
    messagesEl.appendChild(typingEl);
    scrollToBottom();

    try {
      let chatId = state.currentChatId;
      if (!chatId) {
        const created = await window.Api.chats.create();
        chatId = created.data._id;
        state.currentChatId = chatId;
        history.replaceState({}, '', `chat.html?id=${chatId}`);
        qs('#chat-header-actions').classList.remove('hidden');
      }

      const result = await window.Api.chats.sendMessage(chatId, question);
      const data = result.data;

      typingEl.remove();
      renderMessage('assistant', data.message?.content || '', data.citations || []);
      qs('#chat-title-text').textContent = data.chat?.title || qs('#chat-title-text').textContent;
      scrollToBottom();

      renderFollowupSuggestions(question);
      await loadChatList();
    } catch (err) {
      typingEl.remove();
      const failedEl = el('div', { class: 'message message--assistant message--failed' }, [
        el('div', { class: 'message__avatar' }, [el('i', { class: 'fa-solid fa-triangle-exclamation' })]),
        el('div', { class: 'message__body' }, [el('div', { class: 'message__bubble' }, [err.message || 'Something went wrong. Please try again.'])])
      ]);
      qs('#chat-messages').appendChild(failedEl);
      scrollToBottom();
      window.Toast.error('Message failed to send', err.message);
    } finally {
      state.isSending = false;
      setComposerDisabled(false);
      qs('#composer-textarea').focus();
    }
  }

  async function renderFollowupSuggestions(question) {
    try {
      const result = await window.Api.questions.suggestions(question, []);
      const suggestions = result.data || [];
      if (!Array.isArray(suggestions) || suggestions.length === 0) return;

      const pills = el('div', { class: 'followup-pills' });
      suggestions.forEach((s) => {
        const pill = el('button', { type: 'button', class: 'suggested-prompt' }, [s]);
        pill.addEventListener('click', () => sendMessage(s));
        pills.appendChild(pill);
      });
      qs('#chat-messages').appendChild(pills);
      scrollToBottom();
    } catch (err) { /* non-critical */ }
  }

  function setComposerDisabled(disabled) {
    qs('#composer-textarea').disabled = disabled;
    qs('#composer-send-btn').disabled = disabled;
    qs('#composer-send-btn').classList.toggle('is-loading', disabled);
  }

  function bindHeaderActions() {
    qs('#chat-title-text')?.addEventListener('dblclick', () => {
      if (state.currentChatId) renameChat(state.currentChatId, qs('#chat-title-text').textContent);
    });
    qs('#chat-export-btn')?.addEventListener('click', () => { if (state.currentChatId) exportChat(state.currentChatId); });
    qs('#chat-delete-btn')?.addEventListener('click', () => { if (state.currentChatId) deleteChat(state.currentChatId); });
  }

  window.addEventListener('popstate', () => {
    const idParam = window.Utils.getParam('id');
    if (idParam) openChat(idParam);
    else { state.currentChatId = null; renderWelcome(); }
  });

  document.addEventListener('DOMContentLoaded', init);
})();