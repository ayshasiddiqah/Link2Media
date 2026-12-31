const form = document.getElementById('form');
const statusText = document.getElementById('status');
const buttons = form.querySelectorAll('button');

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const format = e.submitter?.value || 'mp4';
  const url = document.getElementById('url').value.trim();

  buttons.forEach(b => b.disabled = true);
  statusText.textContent = 'Preparing your file. This can take a few minutes.';

  try {
    const res = await fetch('/api/download?' + new URLSearchParams({ url, format }));
    if (!res.ok) throw new Error((await res.json()).error);

    const header = res.headers.get('Content-Disposition') || '';
    const match = header.match(/filename\*=UTF-8''([^;]+)/i) || header.match(/filename="([^"]+)"/i);
    const name = match ? decodeURIComponent(match[1].replace(/%(?![0-9a-f]{2})/gi, '%25')) : 'download.' + format;

    const link = document.createElement('a');
    link.href = URL.createObjectURL(await res.blob());
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    statusText.textContent = 'Downloaded ' + name;
  } catch (err) {
    statusText.textContent = err.message;
  } finally {
    buttons.forEach(b => b.disabled = false);
  }
});
