// National Neonatal Health Protocol 2025 - Pure Clinical Protocol Reader Engine
const TOTAL_PAGES = 420;
let drugsData = [];
let pagesTextData = {};
let currentPageIndex = 0; // 0-indexed (0 to 419)
let currentDrug = null;

// DOM Elements
const searchScreen = document.getElementById('search-screen');
const pageScreen = document.getElementById('page-screen');
const drugSearchInput = document.getElementById('drug-search-input');
const clearSearchBtn = document.getElementById('clear-search-btn');
const drugListContainer = document.getElementById('drug-list');
const searchJumpBtn = document.getElementById('search-jump-btn');

// Page Viewer Elements
const pageImage = document.getElementById('page-image');
const spinner = document.getElementById('image-spinner');
const viewerDrugTitle = document.getElementById('viewer-drug-title');
const viewerPageSubtitle = document.getElementById('viewer-page-subtitle');
const pageJumpPill = document.getElementById('page-jump-pill');
const prevPageBtn = document.getElementById('prev-page-btn');
const nextPageBtn = document.getElementById('next-page-btn');
const backToSearchBtn = document.getElementById('back-to-search-btn');
const directSearchBtn = document.getElementById('direct-search-btn');
const copyTextBtn = document.getElementById('copy-text-btn');
const sharePageBtn = document.getElementById('share-page-btn');

// Jump Modal Elements
const jumpModal = document.getElementById('jump-modal');
const jumpPageInput = document.getElementById('jump-page-input');
const btnCancelJump = document.getElementById('btn-cancel-jump');
const btnConfirmJump = document.getElementById('btn-confirm-jump');

// Text Modal Elements
const textModal = document.getElementById('text-modal');
const textModalTitle = document.getElementById('text-modal-title');
const textModalContent = document.getElementById('text-modal-content');
const btnCloseText = document.getElementById('btn-close-text');
const btnCopyExtracted = document.getElementById('btn-copy-extracted');
const toast = document.getElementById('toast');

// 1. App Initialization
window.addEventListener('DOMContentLoaded', () => {
  initApp();
  registerServiceWorker();
});

async function initApp() {
  try {
    const res = await fetch('drugs_index.json?v=7.0.0');
    drugsData = await res.json();

    const textRes = await fetch('pages_text.json?v=7.0.0');
    pagesTextData = await textRes.json();

    renderDrugList(drugsData);
  } catch (err) {
    console.error('Initialization error:', err);
    showToast('Failed to load data: ' + err.message);
  }
}

// 2. Screen Management
function showScreen(screen) {
  [searchScreen, pageScreen].forEach(s => s && s.classList.remove('active'));
  if (screen === 'search') {
    searchScreen.classList.add('active');
  } else if (screen === 'page') {
    pageScreen.classList.add('active');
  }
}

// 3. Search & Topics List
drugSearchInput.addEventListener('input', (e) => {
  const query = e.target.value.trim().toLowerCase();
  clearSearchBtn.style.display = query ? 'block' : 'none';

  if (!query) {
    renderDrugList(drugsData);
    return;
  }

  const filtered = drugsData.filter(d => 
    (d.name || '').toLowerCase().includes(query) ||
    (d.brand_names || '').toLowerCase().includes(query) ||
    (d.see || '').toLowerCase().includes(query)
  );
  renderDrugList(filtered, query);
});

clearSearchBtn.addEventListener('click', () => {
  drugSearchInput.value = '';
  clearSearchBtn.style.display = 'none';
  renderDrugList(drugsData);
  drugSearchInput.focus();
});

function renderDrugList(topics, query = '') {
  drugListContainer.innerHTML = '';
  if (topics.length === 0) {
    drugListContainer.innerHTML = `
      <div style="padding: 40px; text-align: center; color: #64748b;">
        <p style="font-size: 1.1rem; font-weight: 700; margin-bottom: 6px;">No matching protocols found</p>
        <p style="font-size: 0.85rem;">Try searching by condition, procedure or section</p>
      </div>`;
    return;
  }

  const fragment = document.createDocumentFragment();
  topics.forEach(topic => {
    const item = document.createElement('div');
    item.className = 'drug-item';

    item.innerHTML = `
      <div class="drug-info">
        <div class="drug-name">${highlightMatch(topic.name, query)}</div>
        <div class="drug-brand">${topic.brand_names || ''}</div>
      </div>
      <div class="drug-page-badge">P. ${topic.page_number}</div>
    `;

    item.addEventListener('click', () => {
      currentDrug = topic;
      goToPage(topic.page_index);
      showScreen('page');
    });

    fragment.appendChild(item);
  });
  drugListContainer.appendChild(fragment);
}

function highlightMatch(text, query) {
  if (!query) return text;
  const regex = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
  return text.replace(regex, '<mark>$1</mark>');
}

// 4. Page Viewer
function goToPage(index) {
  currentPageIndex = Math.max(0, Math.min(index, TOTAL_PAGES - 1));
  const pageNum = currentPageIndex + 1;

  const match = drugsData.find(d => d.page_index === currentPageIndex);
  if (currentDrug && currentDrug.page_index === currentPageIndex) {
    viewerDrugTitle.textContent = currentDrug.name;
  } else if (match) {
    viewerDrugTitle.textContent = match.name;
  } else {
    viewerDrugTitle.textContent = 'Neonatal Health Protocol 2025';
  }

  viewerPageSubtitle.textContent = `Page ${pageNum} of ${TOTAL_PAGES}`;
  pageJumpPill.textContent = `${pageNum} / ${TOTAL_PAGES}`;

  loadPageImage(currentPageIndex);
}

function loadPageImage(index) {
  spinner.style.display = 'flex';
  const imgUrl = `pages/page_${index}.webp`;

  pageImage.onload = () => {
    spinner.style.display = 'none';
  };
  pageImage.onerror = () => {
    if (!pageImage.dataset.retried) {
      pageImage.dataset.retried = '1';
      pageImage.src = `pages/page_${index}.webp?t=${Date.now()}`;
      return;
    }
    spinner.style.display = 'none';
    pageImage.alt = 'Error loading page. Tap here to reload latest updates.';
    pageImage.style.cursor = 'pointer';
    pageImage.onclick = () => {
      if ('caches' in window) {
        caches.keys().then((names) => Promise.all(names.map((n) => caches.delete(n)))).then(() => {
          window.location.reload(true);
        });
      } else {
        window.location.reload(true);
      }
    };
  };
  pageImage.dataset.retried = '';
  pageImage.src = imgUrl;
}

prevPageBtn.addEventListener('click', () => goToPage(currentPageIndex - 1));
nextPageBtn.addEventListener('click', () => goToPage(currentPageIndex + 1));
backToSearchBtn.addEventListener('click', () => showScreen('search'));
directSearchBtn.addEventListener('click', () => {
  showScreen('search');
  drugSearchInput.focus();
});

// 5. Jump to Page Modal
searchJumpBtn.addEventListener('click', () => {
  jumpPageInput.value = currentPageIndex + 1;
  jumpModal.classList.add('show');
  jumpPageInput.focus();
});

pageJumpPill.addEventListener('click', () => {
  jumpPageInput.value = currentPageIndex + 1;
  jumpModal.classList.add('show');
  jumpPageInput.focus();
});

btnConfirmJump.addEventListener('click', () => {
  const val = parseInt(jumpPageInput.value, 10);
  if (val >= 1 && val <= TOTAL_PAGES) {
    jumpModal.classList.remove('show');
    goToPage(val - 1);
    showScreen('page');
  } else {
    alert(`Please enter a valid page number between 1 and ${TOTAL_PAGES}.`);
  }
});

btnCancelJump.addEventListener('click', () => {
  jumpModal.classList.remove('show');
});

jumpModal.addEventListener('click', (e) => {
  if (e.target === jumpModal) jumpModal.classList.remove('show');
});

// 6. Text View & Copy Modal
copyTextBtn.addEventListener('click', () => {
  const text = pagesTextData[currentPageIndex] || 'No text extracted for this page.';
  const title = viewerDrugTitle.textContent;
  
  textModalTitle.textContent = `${title} - Page ${currentPageIndex + 1}`;
  textModalContent.textContent = text;
  textModal.classList.add('show');

  // Auto copy
  navigator.clipboard.writeText(text).then(() => {
    showToast('Page text copied to clipboard!');
  }).catch(() => {});
});

btnCloseText.addEventListener('click', () => {
  textModal.classList.remove('show');
});

textModal.addEventListener('click', (e) => {
  if (e.target === textModal) textModal.classList.remove('show');
});

btnCopyExtracted.addEventListener('click', () => {
  const text = textModalContent.textContent;
  navigator.clipboard.writeText(text).then(() => {
    showToast('Copied to clipboard!');
    textModal.classList.remove('show');
  });
});

// 7. Share Page
sharePageBtn.addEventListener('click', async () => {
  const title = viewerDrugTitle.textContent;
  const pageNum = currentPageIndex + 1;
  const url = `${window.location.origin}${window.location.pathname}#p${pageNum}`;

  if (navigator.share) {
    try {
      await navigator.share({
        title: `${title} - Page ${pageNum}`,
        text: `National Neonatal Health Protocol 2025: ${title} (Page ${pageNum})`,
        url: url
      });
    } catch (e) {
      if (e.name !== 'AbortError') copyShareLink(url);
    }
  } else {
    copyShareLink(url);
  }
});

function copyShareLink(url) {
  navigator.clipboard.writeText(url).then(() => {
    showToast('Link copied to clipboard!');
  });
}

function showToast(msg) {
  toast.textContent = msg;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 2500);
}

// 8. Service Worker Registration
function registerServiceWorker() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js?v=5.0.0')
      .then((reg) => console.log('SW registered successfully:', reg.scope))
      .catch((err) => console.warn('SW registration failed:', err));
  }
}
