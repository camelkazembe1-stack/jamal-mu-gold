'use strict';

document.addEventListener('DOMContentLoaded', () => {
  const status = document.getElementById('system-status');
  const businessButton = document.getElementById('business-button');

  if (window.JAMAL && window.JAMAL.ready) {
    window.JAMAL.ready.catch(() => {
      if (status) status.textContent = 'JAMAL services are unavailable. Please try again.';
    });
  }

  if (businessButton) {
    businessButton.addEventListener('click', () => {
      window.dispatchEvent(new CustomEvent('jamal:navigate', {
        detail: { section: 'business' }
      }));
    });
  }

  window.addEventListener('jamal:navigate', (event) => {
    const section = event.detail && event.detail.section;
    if (status && section) {
      status.textContent = section === 'home'
        ? 'Home workspace selected.'
        : `${section.charAt(0).toUpperCase() + section.slice(1)} section selected. Its workspace is not available yet.`;
    }
  });
});
