/**
 * BigQuery Release Notes Hub - Frontend Controller
 * Plain JavaScript, SEO-friendly, with dynamic states, filters, and Tweet composer.
 */

document.addEventListener('DOMContentLoaded', () => {
  // --- APPLICATION STATE ---
  let allEntries = [];
  let selectedUpdates = new Map(); // Store checked update items: id -> { date, type, rawText, link }
  let currentCategory = 'all';
  let searchQuery = '';
  let isFetching = false;

  // --- DOM ELEMENTS ---
  const refreshBtn = document.getElementById('refreshBtn');
  const refreshIcon = document.getElementById('refreshIcon');
  const lastUpdatedMeta = document.getElementById('lastUpdatedMeta');
  const releaseTimeline = document.getElementById('releaseTimeline');
  const skeletonLoader = document.getElementById('skeletonLoader');
  const emptyState = document.getElementById('emptyState');
  const searchInput = document.getElementById('searchInput');
  
  // Tag Filter Buttons
  const filterBtns = {
    all: document.getElementById('filterAll'),
    Feature: document.getElementById('filterFeature'),
    Change: document.getElementById('filterChange'),
    Deprecation: document.getElementById('filterDeprecation')
  };

  // Stats Elements
  const totalUpdatesCount = document.getElementById('totalUpdates');
  const featureCount = document.getElementById('featureCount');
  const changeCount = document.getElementById('changeCount');
  const deprecationCount = document.getElementById('deprecationCount');

  // Selection Card Elements
  const selectionCard = document.getElementById('selectionCard');
  const selectedCountLabel = document.getElementById('selectedCount');
  const clearSelectionBtn = document.getElementById('clearSelectionBtn');
  const tweetSelectedBtn = document.getElementById('tweetSelectedBtn');

  // Tweet Modal Elements
  const tweetModal = document.getElementById('tweetModal');
  const tweetTextarea = document.getElementById('tweetTextarea');
  const closeModalBtn = document.getElementById('closeModalBtn');
  const cancelTweetBtn = document.getElementById('cancelTweetBtn');
  const postTweetBtn = document.getElementById('postTweetBtn');
  const charCountLabel = document.getElementById('charCount');
  const charProgressRing = document.getElementById('charProgress');

  // --- INITIALIZATION ---
  init();

  function init() {
    fetchFeed();
    setupEventListeners();
    initProgressRing();
  }

  // --- EVENT LISTENERS ---
  function setupEventListeners() {
    // Refresh button
    refreshBtn.addEventListener('click', () => {
      if (!isFetching) fetchFeed();
    });

    // Search input (with basic input debounce)
    let searchTimeout;
    searchInput.addEventListener('input', (e) => {
      clearTimeout(searchTimeout);
      searchTimeout = setTimeout(() => {
        searchQuery = e.target.value.toLowerCase().trim();
        renderTimeline();
      }, 200);
    });

    // Category Filter clicks
    Object.keys(filterBtns).forEach(category => {
      filterBtns[category].addEventListener('click', () => {
        // Update active class
        Object.values(filterBtns).forEach(btn => btn.classList.remove('active'));
        filterBtns[category].classList.add('active');
        
        currentCategory = category;
        renderTimeline();
      });
    });

    // Selection controls
    clearSelectionBtn.addEventListener('click', clearAllSelections);
    tweetSelectedBtn.addEventListener('click', openCombinedTweetModal);

    // Modal controls
    closeModalBtn.addEventListener('click', hideTweetModal);
    cancelTweetBtn.addEventListener('click', hideTweetModal);
    tweetTextarea.addEventListener('input', updateCharLimitUI);
    postTweetBtn.addEventListener('click', executeTweetIntent);
    
    // Close modal on escape key
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !tweetModal.classList.contains('hidden')) {
        hideTweetModal();
      }
    });
  }

  // --- FEED API ACTIONS ---
  async function fetchFeed() {
    isFetching = true;
    showLoadingState(true);
    
    try {
      const response = await fetch('/api/feed');
      const data = await response.json();
      
      if (data.success) {
        allEntries = data.entries;
        updateStats();
        renderTimeline();
        lastUpdatedMeta.textContent = `Last checked: ${new Date().toLocaleTimeString()}`;
      } else {
        showErrorState(data.error || 'Failed to fetch release notes.');
      }
    } catch (err) {
      showErrorState('Network error occurred while fetching release notes.');
      console.error(err);
    } finally {
      isFetching = false;
      showLoadingState(false);
    }
  }

  // --- UI STATE MUTATIONS ---
  function showLoadingState(loading) {
    if (loading) {
      refreshIcon.classList.add('spin');
      skeletonLoader.classList.remove('hidden');
      releaseTimeline.classList.add('hidden');
      emptyState.classList.add('hidden');
    } else {
      refreshIcon.classList.remove('spin');
      skeletonLoader.classList.add('hidden');
      releaseTimeline.classList.remove('hidden');
    }
  }

  function showErrorState(errorMsg) {
    releaseTimeline.innerHTML = `
      <div class="empty-state">
        <i class="fa-solid fa-triangle-exclamation empty-icon" style="color: var(--color-deprecation)"></i>
        <h3>Error Fetching Feed</h3>
        <p>${errorMsg}</p>
        <button class="btn btn-secondary" onclick="window.location.reload()">Reload Page</button>
      </div>
    `;
  }

  function updateStats() {
    let totalNotes = 0;
    let features = 0;
    let changes = 0;
    let deprecations = 0;

    allEntries.forEach(entry => {
      entry.items.forEach(item => {
        totalNotes++;
        if (item.type.toLowerCase().includes('feature')) features++;
        else if (item.type.toLowerCase().includes('change')) changes++;
        else if (item.type.toLowerCase().includes('deprecation') || item.type.toLowerCase().includes('warning')) deprecations++;
      });
    });

    totalUpdatesCount.textContent = totalNotes;
    featureCount.textContent = features;
    changeCount.textContent = changes;
    deprecationCount.textContent = deprecations;
  }

  // --- RENDER TIMELINE FEED ---
  function renderTimeline() {
    releaseTimeline.innerHTML = '';
    let renderedCount = 0;

    allEntries.forEach(entry => {
      // Filter items in this entry
      const filteredItems = entry.items.filter(item => {
        // Category Filter
        const matchesCategory = currentCategory === 'all' || 
          (currentCategory === 'Feature' && item.type.toLowerCase().includes('feature')) ||
          (currentCategory === 'Change' && item.type.toLowerCase().includes('change')) ||
          (currentCategory === 'Deprecation' && (item.type.toLowerCase().includes('deprecation') || item.type.toLowerCase().includes('warning')));
        
        // Search Filter
        const cleanDesc = stripHtml(item.description).toLowerCase();
        const matchesSearch = searchQuery === '' || 
          cleanDesc.includes(searchQuery) || 
          item.type.toLowerCase().includes(searchQuery) ||
          entry.date.toLowerCase().includes(searchQuery);

        return matchesCategory && matchesSearch;
      });

      if (filteredItems.length === 0) return; // Skip this date block if empty after filters

      // Create Day Block container
      const dayBlock = document.createElement('div');
      dayBlock.className = 'day-block';

      // Node dot on the vertical timeline
      const node = document.createElement('div');
      node.className = 'day-node';
      dayBlock.appendChild(node);

      // Date Header
      const dateHeader = document.createElement('h3');
      dateHeader.className = 'day-title';
      dateHeader.textContent = entry.date;
      dayBlock.appendChild(dateHeader);

      // Render items for this day
      filteredItems.forEach(item => {
        renderedCount++;
        const updateCard = document.createElement('article');
        updateCard.className = 'update-card';
        updateCard.id = `card-${item.id}`;

        const isChecked = selectedUpdates.has(item.id);
        const typeClass = getItemTypeClass(item.type);

        updateCard.innerHTML = `
          <div class="card-header-meta">
            <span class="type-pill ${typeClass}">${item.type}</span>
            
            <div class="card-selectors">
              <label class="custom-checkbox-container" id="check-label-${item.id}">
                <input type="checkbox" id="check-${item.id}" ${isChecked ? 'checked' : ''}>
                <span class="checkmark"></span>
                <span class="checkbox-label">Select</span>
              </label>
            </div>
          </div>
          
          <div class="update-description">
            ${item.description}
          </div>
          
          <div class="card-actions">
            <button class="btn btn-secondary btn-sm" id="tweet-btn-${item.id}">
              <i class="fa-brands fa-x-twitter"></i>
              <span>Tweet This</span>
            </button>
          </div>
        `;

        // Add event listeners for checkbox change
        const checkbox = updateCard.querySelector(`#check-${item.id}`);
        checkbox.addEventListener('change', (e) => {
          handleItemSelection(e.target.checked, item, entry.date, entry.link);
        });

        // Add event listener for individual tweet button
        const tweetBtn = updateCard.querySelector(`#tweet-btn-${item.id}`);
        tweetBtn.addEventListener('click', () => {
          openSingleTweetModal(item, entry.date, entry.link);
        });

        dayBlock.appendChild(updateCard);
      });

      releaseTimeline.appendChild(dayBlock);
    });

    // Check empty state
    if (renderedCount === 0) {
      emptyState.classList.remove('hidden');
    } else {
      emptyState.classList.add('hidden');
    }
  }

  function getItemTypeClass(type) {
    const lType = type.toLowerCase();
    if (lType.includes('feature')) return 'feature';
    if (lType.includes('change')) return 'change';
    if (lType.includes('deprecation') || lType.includes('warning')) return 'deprecation';
    return 'general';
  }

  // --- SELECTION DRAWER LOGIC ---
  function handleItemSelection(isChecked, item, date, link) {
    if (isChecked) {
      selectedUpdates.set(item.id, {
        id: item.id,
        date: date,
        type: item.type,
        rawText: stripHtml(item.description),
        link: link
      });
      // Add subtle glow to card
      document.getElementById(`card-${item.id}`).style.borderColor = 'var(--accent-primary)';
    } else {
      selectedUpdates.delete(item.id);
      // Remove glow
      document.getElementById(`card-${item.id}`).style.borderColor = '';
    }
    
    updateSelectionUI();
  }

  function updateSelectionUI() {
    const count = selectedUpdates.size;
    selectedCountLabel.textContent = count;
    
    if (count > 0) {
      selectionCard.style.display = 'block';
    } else {
      selectionCard.style.display = 'none';
    }
  }

  function clearAllSelections() {
    selectedUpdates.forEach((val, id) => {
      const checkbox = document.getElementById(`check-${id}`);
      if (checkbox) checkbox.checked = false;
      const card = document.getElementById(`card-${id}`);
      if (card) card.style.borderColor = '';
    });
    
    selectedUpdates.clear();
    updateSelectionUI();
  }

  // --- TWEET DRAFTING & COMPOSING ---
  function openSingleTweetModal(item, date, link) {
    const typeLabel = item.type.toUpperCase();
    const rawText = stripHtml(item.description);
    
    // Standard template: "BigQuery FEATURE (July 01, 2026): Description... Read more: [link] #BigQuery #GoogleCloud"
    const prefix = `BigQuery ${typeLabel} (${date}): `;
    const suffix = `\n\nRead more: ${link} #BigQuery #GoogleCloud`;
    
    // Max characters available for description
    const maxDescLen = 280 - prefix.length - suffix.length;
    let desc = rawText;
    if (desc.length > maxDescLen) {
      desc = desc.substring(0, maxDescLen - 3) + '...';
    }
    
    tweetTextarea.value = `${prefix}${desc}${suffix}`;
    showTweetModal();
  }

  function openCombinedTweetModal() {
    if (selectedUpdates.size === 0) return;
    
    let draft = `BigQuery Release Updates Roundup! 🚀\n`;
    
    selectedUpdates.forEach(item => {
      const bullet = `\n• [${item.type}] ${item.rawText}`;
      // Truncate individual items if needed
      draft += bullet;
    });

    const link = "https://docs.cloud.google.com/bigquery/docs/release-notes";
    const suffix = `\n\nFull details: ${link} #BigQuery #GoogleCloud`;
    
    // Intelligently truncate draft if total length exceeds limit
    const maxBodyLen = 280 - suffix.length;
    if (draft.length > maxBodyLen) {
      draft = draft.substring(0, maxBodyLen - 3) + '...';
    }
    
    tweetTextarea.value = `${draft}${suffix}`;
    showTweetModal();
  }

  function showTweetModal() {
    tweetModal.classList.remove('hidden');
    // Lock background scroll
    document.body.style.overflow = 'hidden';
    updateCharLimitUI();
    // Focus textarea
    setTimeout(() => tweetTextarea.focus(), 100);
  }

  function hideTweetModal() {
    tweetModal.classList.add('hidden');
    // Restore background scroll
    document.body.style.overflow = '';
  }

  // --- PROGRESS RING MATH ---
  const ringRadius = 14;
  const ringCircumference = 2 * Math.PI * ringRadius; // ~87.96

  function initProgressRing() {
    charProgressRing.style.strokeDasharray = `${ringCircumference} ${ringCircumference}`;
    charProgressRing.style.strokeDashoffset = ringCircumference;
  }

  function setProgressRing(percent, isLimitExceeded) {
    const offset = ringCircumference - (percent / 100 * ringCircumference);
    charProgressRing.style.strokeDashoffset = offset;
    
    if (isLimitExceeded) {
      charProgressRing.style.stroke = 'var(--color-deprecation)';
    } else if (percent > 90) {
      charProgressRing.style.stroke = 'var(--color-change)';
    } else {
      charProgressRing.style.stroke = 'var(--accent-primary)';
    }
  }

  function updateCharLimitUI() {
    const textLen = tweetTextarea.value.length;
    const remaining = 280 - textLen;
    charCountLabel.textContent = remaining;
    
    const percent = Math.min((textLen / 280) * 100, 100);
    const limitExceeded = textLen > 280;
    
    setProgressRing(percent, limitExceeded);

    if (limitExceeded) {
      charCountLabel.classList.add('danger');
      postTweetBtn.disabled = true;
      postTweetBtn.style.opacity = 0.5;
      postTweetBtn.style.cursor = 'not-allowed';
    } else {
      charCountLabel.classList.remove('danger');
      if (remaining <= 20) {
        charCountLabel.classList.add('warning');
      } else {
        charCountLabel.classList.remove('warning');
      }
      postTweetBtn.disabled = false;
      postTweetBtn.style.opacity = 1;
      postTweetBtn.style.cursor = 'pointer';
    }
  }

  // --- TWITTER INTEGRATION INTENT ---
  function executeTweetIntent() {
    const tweetText = tweetTextarea.value;
    if (tweetText.length > 280) return;
    
    const intentUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(tweetText)}`;
    window.open(intentUrl, '_blank', 'noopener,noreferrer');
    
    hideTweetModal();
  }

  // --- HELPER UTILS ---
  function stripHtml(html) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    return doc.body.textContent || "";
  }
});
