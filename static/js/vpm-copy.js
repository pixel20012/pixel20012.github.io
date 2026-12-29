// static/js/vpm-copy.js
//
// The Copy button next to the listing URL on /vpm/. The button is hidden in the
// HTML and shown here, so visitors without JavaScript never see a dead button.

const source = document.querySelector('[data-copy-source]');
const button = document.querySelector('[data-copy-button]');
const status = document.querySelector('[data-copy-status]');

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Older browsers, or clipboard access refused: copy the selection instead.
    source.select();
    return document.execCommand('copy');
  }
}

if (source && button && status) {
  let timer;
  button.hidden = false;

  source.addEventListener('focus', () => source.select());

  button.addEventListener('click', async () => {
    const copied = await copyText(source.value);
    if (!copied) source.select();

    button.textContent = copied ? 'Copied' : 'Press Ctrl+C';
    button.classList.toggle('is-copied', copied);
    status.textContent = copied ? 'Listing URL copied.' : 'Could not copy. The URL is selected, press Ctrl+C.';

    clearTimeout(timer);
    timer = setTimeout(() => {
      button.textContent = 'Copy';
      button.classList.remove('is-copied');
      status.textContent = '';
    }, 2500);
  });
}
