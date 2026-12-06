(() => {
  'use strict';

  // Text descriptions used by the zero-shot detector.
  // These are examples; callers can supply their own products in scan().
  const supportedProducts = [
    'Nike shoes',
    'Adidas shoes',
    'Samsung smartphone',
    'iPhone',
    'HP laptop',
    'Dell laptop',
    'television',
    'wristwatch',
    'handbag',
    'bottle of water'
  ];

  const CDN_URL = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers';
  const MODEL_ID = 'Xenova/owlvit-base-patch32';

  let detectorPromise = null;

  function loadScanner(onProgress) {
    if (!detectorPromise) {
      detectorPromise = (async () => {
        const { pipeline } = await import(CDN_URL);
        return pipeline('zero-shot-object-detection', MODEL_ID, {
          progress_callback: onProgress
        });
      })().catch(error => {
        detectorPromise = null;
        throw error;
      });
    }

    return detectorPromise;
  }

  // Opens public web-search pages for the recognised product.
  // Search engines perform the live search; this browser-only module
  // does not scrape search pages or claim to retrieve verified prices.
  function createSearchLinks(productName) {
    const name = String(productName || '').trim();
    if (!name) return [];

    const query = encodeURIComponent(name);
    const priceQuery = encodeURIComponent(name + ' price buy online');

    return [
      {
        title: 'Search Google',
        url: 'https://www.google.com/search?q=' + query
      },
      {
        title: 'Search Google Images',
        url: 'https://www.google.com/search?tbm=isch&q=' + query
      },
      {
        title: 'Search Bing',
        url: 'https://www.bing.com/search?q=' + query
      },
      {
        title: 'Find product prices',
        url: 'https://www.google.com/search?q=' + priceQuery
      }
    ];
  }

  async function scanImage(imageSource, options = {}) {
    if (!imageSource) throw new TypeError('An image is required.');

    const products = Array.isArray(options.products) && options.products.length
      ? options.products
      : supportedProducts;
    const threshold = Number.isFinite(options.threshold)
      ? options.threshold
      : 0.15;

    const detector = await loadScanner(options.onProgress);

    let objectUrl = null;
    const input = imageSource instanceof Blob
      ? (objectUrl = URL.createObjectURL(imageSource))
      : imageSource;

    try {
      const detections = await detector(input, products, { threshold });
      const counts = new Map();

      for (const detection of detections) {
        const current = counts.get(detection.label) || {
          name: detection.label,
          count: 0,
          confidence: 0
        };

        current.count += 1;
        current.confidence = Math.max(
          current.confidence,
          Number(detection.score) || 0
        );

        counts.set(detection.label, current);
      }

      const items = Array.from(counts.values()).sort(
        (a, b) => b.confidence - a.confidence
      );

      try {
        localStorage.setItem('jamal-last-scan', JSON.stringify(items));
      } catch (_) {
        // Scanning still succeeds if browser storage is unavailable.
      }

      return {
        items,
        detections,
        searches: items.map(item => ({
          product: item.name,
          links: createSearchLinks(item.name)
        }))
      };
    } finally {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    }
  }

  function renderScanner(parent) {
    if (!parent) throw new TypeError('A parent element is required.');
    parent.replaceChildren();

    const container = document.createElement('section');
    container.className = 'jamal-product-scanner';
    container.style.cssText =
      'width:100%;max-width:850px;margin:auto;font-family:Arial,sans-serif;';

    const title = document.createElement('h2');
    title.textContent = 'JAMAL PRODUCT SCANNER';

    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.setAttribute('capture', 'environment');
    input.setAttribute('aria-label', 'Take or upload a product photo');
    input.style.cssText =
      'display:block;width:100%;padding:12px;margin:12px 0;box-sizing:border-box;';

    const preview = document.createElement('img');
    preview.alt = 'Selected product';
    preview.style.cssText =
      'display:none;max-width:100%;max-height:300px;margin:12px 0;object-fit:contain;';

    const status = document.createElement('p');
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');

    const results = document.createElement('div');

    const manualSearch = document.createElement('input');
    manualSearch.type = 'search';
    manualSearch.placeholder = 'Enter a product name to search online';
    manualSearch.setAttribute('aria-label', 'Product name');
    manualSearch.style.cssText =
      'width:100%;padding:12px;box-sizing:border-box;margin-top:15px;';

    const manualButton = document.createElement('button');
    manualButton.type = 'button';
    manualButton.textContent = 'Search Internet';
    manualButton.style.cssText = 'padding:12px 20px;margin-top:8px;cursor:pointer;';

    let previewUrl = null;

    function showSearchLinks(productName) {
      const links = createSearchLinks(productName);
      results.replaceChildren();

      if (!links.length) {
        status.textContent = 'Enter a product name first.';
        return;
      }

      const heading = document.createElement('h3');
      heading.textContent = 'Search this product online';

      const label = document.createElement('p');
      label.textContent = 'Product: ' + productName;

      results.append(heading, label);

      links.forEach(link => {
        const anchor = document.createElement('a');
        anchor.href = link.url;
        anchor.target = '_blank';
        anchor.rel = 'noopener noreferrer';
        anchor.textContent = link.title;
        anchor.style.cssText =
          'display:inline-block;padding:10px 14px;margin:5px;background:#1769aa;color:#fff;text-decoration:none;border-radius:5px;';
        results.appendChild(anchor);
      });

      status.textContent =
        'Choose a search link to view live results on the search website.';
    }

    manualButton.addEventListener('click', () => {
      showSearchLinks(manualSearch.value.trim());
    });

    manualSearch.addEventListener('keydown', event => {
      if (event.key === 'Enter') showSearchLinks(manualSearch.value.trim());
    });

    input.addEventListener('change', async () => {
      const file = input.files && input.files[0];
      if (!file) return;

      if (!file.type.startsWith('image/')) {
        status.textContent = 'Please select an image file.';
        return;
      }

      if (previewUrl) URL.revokeObjectURL(previewUrl);
      previewUrl = URL.createObjectURL(file);
      preview.src = previewUrl;
      preview.style.display = 'block';
      results.replaceChildren();
      status.textContent = 'Preparing product recognition...';

      try {
        const result = await scanImage(file, {
          onProgress: info => {
            if (info && info.status === 'progress' &&
                Number.isFinite(info.progress)) {
              status.textContent =
                'Downloading AI model: ' + Math.round(info.progress) + '%';
            }
          }
        });

        if (!result.items.length) {
          status.textContent =
            'No matching product was recognised. Enter its name below to search.';
          return;
        }

        result.items.forEach(item => {
          const row = document.createElement('div');
          row.style.cssText =
            'padding:12px;margin:8px 0;border:1px solid #ddd;border-radius:6px;';

          const name = document.createElement('strong');
          name.textContent = item.name;

          const count = document.createElement('p');
          count.textContent = 'Detected quantity: ' + item.count;

          const confidence = document.createElement('p');
          confidence.textContent =
            'Detection confidence: ' +
            Math.round(item.confidence * 100) + '%';

          const searchButton = document.createElement('button');
          searchButton.type = 'button';
          searchButton.textContent = 'Search This Product Online';
          searchButton.style.cssText = 'padding:10px;cursor:pointer;';
          searchButton.addEventListener('click', () => {
            manualSearch.value = item.name;
            showSearchLinks(item.name);
          });

          row.append(name, count, confidence, searchButton);
          results.appendChild(row);
        });

        const bestMatch = result.items[0];
        manualSearch.value = bestMatch.name;
        showSearchLinks(bestMatch.name);
      } catch (error) {
        status.textContent = 'Scanner error: ' +
          (error && error.message ? error.message : String(error));
      }
    });

    container.append(
      title,
      input,
      preview,
      status,
      results,
      manualSearch,
      manualButton
    );

    parent.appendChild(container);
  }

  window.JAMAL_SCANNER = Object.freeze({
    load: loadScanner,
    scan: scanImage,
    products: supportedProducts.slice(),
    createScanner: renderScanner,
    search: createSearchLinks
  });
})();
