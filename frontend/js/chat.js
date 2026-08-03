/**
 * chat.js
 * Real flow (confirmed against chatController/chatService/questionService):
 *   No existing chat -> POST /chats, then POST /chats/:id/messages
 *   Existing chat     -> POST /chats/:id/messages directly
 * message.content is the RAW LLM text (already contains "Applicable Act /
 * Section / Explanation / Legal Excerpt" as plain text per ollamaService's
 * prompt) — rendered as markdown. `citations` is a SEPARATE structured
 * array from retrieval, rendered as expandable cards below the bubble.
 */
(function () {
  'use strict';

  const { qs, qsa, el, escapeHtml, formatDate, debounce, copyToClipboard, downloadBlob } = window.Utils;

  const state = { currentChatId: null, chats: [], isSearching: false, isSending: false, currentMessageIndex: 0 };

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
        menuBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          openChatMenu(menuBtn, chat);
        });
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
      title: 'Rename conversation',
      input: 'text',
      inputValue: currentTitle,
      showCancelButton: true,
      confirmButtonText: 'Save',
      confirmButtonColor: '#0F766E'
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
    } catch (err) {
      window.Toast.error('Could not rename', err.message);
    }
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
    } catch (err) {
      window.Toast.error('Could not archive', err.message);
    }
  }

  async function exportChat(id) {
    try {
      const response = await window.Api.chats.export(id);
      const disposition = response.headers.get('Content-Disposition') || '';
      const match = disposition.match(/filename="?([^"]+)"?/);
      const filename = match ? match[1] : `conversation_${id}.md`;
      const text = await response.text();
      downloadBlob(text, filename, 'text/markdown');
    } catch (err) {
      window.Toast.error('Export failed', err.message);
    }
  }

  async function deleteChat(id) {
    const confirmed = await window.confirmAction({
      title: 'Delete this conversation?',
      text: 'This will permanently remove the conversation and its messages.',
      confirmText: 'Delete'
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
    } catch (err) {
      window.Toast.error('Could not delete', err.message);
    }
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
      (chat.messages || []).forEach((msg, index) => {
        state.currentMessageIndex = index;
        renderMessage(msg.role, msg.content, msg.citations);
      });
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
        promptChip('What counts as a data breach under the DPDP Act?'),
        promptChip('What are the penalties for identity theft under the IT Act?'),
        promptChip("What are an organization's breach notification duties?")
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

    const bubbleChildren = [renderMarkdown(content)];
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

  /**
   * Generate a bookmark title from content
   */
  function generateBookmarkTitle(content, actName) {
    if (!content) return `Bookmark - ${actName || 'Indian Cyber Law'}`;
    
    // Try to extract first sentence
    const firstSentence = content.split(/[.!?]/)[0] || '';
    if (firstSentence && firstSentence.length > 10) {
      return firstSentence.trim().slice(0, 100);
    }
    
    // Try to extract first meaningful line
    const lines = content.split('\n').filter(line => line.trim().length > 10);
    if (lines.length > 0) {
      return lines[0].trim().slice(0, 100);
    }
    
    // Fallback
    return `Bookmark - ${actName || 'Indian Cyber Law'}`;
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
        let actName = 'Indian Cyber Law';
        let section = '';
        
        if (citations && citations.length > 0) {
          const firstCitation = citations[0];
          if (firstCitation.actName) actName = firstCitation.actName;
          if (firstCitation.section) section = firstCitation.section;
        }
        
        const title = generateBookmarkTitle(content, actName);
        state.currentMessageIndex = (state.currentMessageIndex || 0) + 1;
        
        const payload = {
          type: 'chat_message',
          chatId: state.currentChatId,
          messageIndex: state.currentMessageIndex,
          title: title,
          content: content,
          actName: actName,
          section: section,
          citations: citations || [],
          tags: ['chat', 'ai-response']
        };
        
        // Use toggle endpoint if available, otherwise use create
        if (window.Api.bookmarks.toggle) {
          const result = await window.Api.bookmarks.toggle({
            chatId: state.currentChatId,
            messageIndex: state.currentMessageIndex,
            type: 'chat_message',
            title: title,
            content: content,
            actName: actName,
            section: section
          });
          
          if (result.data && result.data.action === 'added') {
            bookmarkBtn.classList.add('is-bookmarked');
            bookmarkBtn.querySelector('i').className = 'fa-solid fa-bookmark';
            window.Toast.success('Bookmarked!');
          } else {
            bookmarkBtn.classList.remove('is-bookmarked');
            bookmarkBtn.querySelector('i').className = 'fa-regular fa-bookmark';
            window.Toast.info('Bookmark removed');
          }
        } else {
          await window.Api.bookmarks.create(payload);
          bookmarkBtn.classList.add('is-bookmarked');
          bookmarkBtn.querySelector('i').className = 'fa-solid fa-bookmark';
          window.Toast.success('Bookmarked');
        }
      } catch (err) {
        console.error('Bookmark error:', err);
        window.Toast.error('Could not bookmark', err.message || 'Please try again');
      } finally {
        bookmarkBtn.disabled = false;
      }
    });

    return el('div', { class: 'message-actions' }, [copyBtn, bookmarkBtn]);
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

  // ---------------------------------------------------------------------
  // Enhanced Markdown Rendering
  // ---------------------------------------------------------------------

  /**
   * Enhanced markdown rendering with better formatting for legal content
   */
  function renderMarkdown(text) {
    if (!text) return document.createTextNode('');
    
    const wrapper = document.createElement('div');
    wrapper.className = 'markdown-content';
    
    try {
      // Clean up the text first
      let cleanedText = text;
      
      // Fix common formatting issues
      cleanedText = cleanedText
        // Ensure proper spacing after headers
        .replace(/\*\*(Applicable Act|Applicable Section|Explanation|Legal Excerpt|Source Document|Confidence Score):/g, '\n\n**$1:**')
        // Clean up multiple newlines
        .replace(/\n{3,}/g, '\n\n')
        // Ensure proper list formatting
        .replace(/^(\d+)\.\s*/gm, '\n$1. ')
        // Fix citation references
        .replace(/\[(\d+)\]/g, '[$1]')
        // Clean up extra spaces
        .replace(/[ \t]+/g, ' ');
      
      // Parse markdown if available
      let html = cleanedText;
      if (window.marked) {
        // Configure marked for better output
        const renderer = new marked.Renderer();
        
        // Custom heading rendering
        renderer.heading = function(text, level) {
          const className = `markdown-h${level}`;
          return `<h${level} class="${className}">${text}</h${level}>`;
        };
        
        // Custom paragraph rendering with better spacing
        renderer.paragraph = function(text) {
          // Check if this looks like a legal excerpt (contains quotes)
          if (text.includes('"') && text.length > 80) {
            return `<blockquote class="markdown-blockquote">${text}</blockquote>`;
          }
          return `<p class="markdown-p">${text}</p>`;
        };
        
        // Custom list rendering
        renderer.list = function(body, ordered, start) {
          const type = ordered ? 'ol' : 'ul';
          const attrs = ordered && start !== 1 ? ` start="${start}"` : '';
          return `<${type}${attrs} class="markdown-list">${body}</${type}>`;
        };
        
        // Custom list item rendering
        renderer.listitem = function(text) {
          return `<li class="markdown-li">${text}</li>`;
        };
        
        // Custom code block rendering
        renderer.code = function(code, language) {
          return `<pre class="markdown-pre"><code class="language-${language || 'text'}">${escapeHtml(code)}</code></pre>`;
        };
        
        // Custom blockquote rendering
        renderer.blockquote = function(quote) {
          return `<blockquote class="markdown-blockquote">${quote}</blockquote>`;
        };
        
        // Custom table rendering
        renderer.table = function(header, body) {
          return `<table class="markdown-table"><thead>${header}</thead><tbody>${body}</tbody></table>`;
        };
        
        marked.setOptions({
          renderer: renderer,
          breaks: true,
          gfm: true,
          headerIds: false,
          mangle: false
        });
        
        html = marked.parse(cleanedText);
      } else {
        // Fallback: simple formatting
        html = cleanedText
          .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
          .replace(/\n/g, '<br>')
          .replace(/\b(Applicable Act|Applicable Section|Explanation|Legal Excerpt|Source Document|Confidence Score):/g, '<strong>$1:</strong>');
      }
      
      // Sanitize
      if (window.DOMPurify) {
        wrapper.innerHTML = DOMPurify.sanitize(html, {
          ADD_ATTR: ['target'],
          FORBID_TAGS: ['script', 'style']
        });
      } else {
        wrapper.innerHTML = html;
      }
      
      // Enhance content structure for better visual hierarchy
      enhanceContentStructure(wrapper);
      
    } catch (e) {
      console.error('Markdown render error:', e);
      wrapper.textContent = text || '';
    }
    
    return wrapper;
  }

  /**
   * Enhance content structure for better readability
   */
  function enhanceContentStructure(wrapper) {
    // Style section headers
    const headers = wrapper.querySelectorAll('h1, h2, h3, strong');
    headers.forEach(el => {
      const text = el.textContent;
      
      if (text.includes('Applicable Act')) {
        el.style.color = 'var(--color-accent)';
        el.style.fontSize = '1.1em';
        el.style.display = 'block';
        el.style.marginTop = '12px';
        el.style.marginBottom = '2px';
        el.style.fontWeight = '600';
        el.style.borderBottom = '1px solid var(--color-accent-soft)';
        el.style.paddingBottom = '4px';
      }
      if (text.includes('Applicable Section')) {
        el.style.color = 'var(--color-primary)';
        el.style.display = 'block';
        el.style.marginTop = '8px';
        el.style.marginBottom = '2px';
        el.style.fontWeight = '600';
        el.style.fontSize = '1em';
      }
      if (text.includes('Explanation')) {
        el.style.color = 'var(--color-text-primary)';
        el.style.display = 'block';
        el.style.marginTop = '12px';
        el.style.marginBottom = '2px';
        el.style.fontWeight = '600';
        el.style.fontSize = '1em';
      }
      if (text.includes('Legal Excerpt')) {
        el.style.color = 'var(--color-text-secondary)';
        el.style.display = 'block';
        el.style.marginTop = '10px';
        el.style.marginBottom = '2px';
        el.style.fontWeight = '600';
        el.style.fontSize = '0.95em';
      }
      if (text.includes('Source Document')) {
        el.style.color = 'var(--color-text-tertiary)';
        el.style.display = 'block';
        el.style.marginTop = '8px';
        el.style.marginBottom = '2px';
        el.style.fontWeight = '500';
        el.style.fontSize = '0.9em';
        el.style.fontStyle = 'italic';
      }
      if (text.includes('Confidence Score')) {
        el.style.color = 'var(--color-success)';
        el.style.display = 'block';
        el.style.marginTop = '8px';
        el.style.marginBottom = '2px';
        el.style.fontWeight = '500';
        el.style.fontSize = '0.9em';
      }
    });

    // Style paragraphs
    const paragraphs = wrapper.querySelectorAll('p');
    paragraphs.forEach(p => {
      const text = p.textContent;
      // Check if this is a legal excerpt (quoted text)
      if (text.includes('"') && text.length > 80) {
        p.style.padding = '10px 14px';
        p.style.background = 'var(--color-bg)';
        p.style.borderLeft = '3px solid var(--color-accent)';
        p.style.borderRadius = '4px';
        p.style.margin = '6px 0';
        p.style.fontStyle = 'italic';
        p.style.color = 'var(--color-text-secondary)';
      }
    });

    // Style blockquotes
    const blockquotes = wrapper.querySelectorAll('blockquote');
    blockquotes.forEach(bq => {
      bq.style.borderLeft = '3px solid var(--color-accent)';
      bq.style.padding = '8px 14px';
      bq.style.margin = '8px 0';
      bq.style.background = 'var(--color-bg)';
      bq.style.borderRadius = '4px';
      bq.style.color = 'var(--color-text-secondary)';
      bq.style.fontStyle = 'italic';
    });

    // Style lists
    const lists = wrapper.querySelectorAll('ul, ol');
    lists.forEach(list => {
      list.style.paddingLeft = '24px';
      list.style.margin = '6px 0';
      list.style.color = 'var(--color-text-secondary)';
    });

    // Style list items
    const listItems = wrapper.querySelectorAll('li');
    listItems.forEach(item => {
      item.style.marginBottom = '2px';
    });

    // Style code blocks
    const codeBlocks = wrapper.querySelectorAll('pre');
    codeBlocks.forEach(pre => {
      pre.style.background = 'var(--color-bg)';
      pre.style.padding = '10px 14px';
      pre.style.borderRadius = '6px';
      pre.style.overflowX = 'auto';
      pre.style.margin = '6px 0';
      pre.style.fontSize = '13px';
    });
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
      state.currentMessageIndex = (state.currentMessageIndex || 0) + 1;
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