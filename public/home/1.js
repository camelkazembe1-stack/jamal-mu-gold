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
      if (status) status.textContent = 'Business workspace is not connected yet.';
    });
  }
});
