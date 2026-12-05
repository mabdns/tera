import { cropBounds, mappingDocumentKey, validateMapping, MAPPING_FIELDS } from './fieldMapping.js';

export async function reviewField(doc, mapping, key, value, fromOCR, isCurrent, onConfirm) {
  const pages = doc.pageImages?.length ? doc.pageImages : [{ dataURL: doc.dataURL }];
  validateMapping(mapping, await mappingDocumentKey(doc), pages.length);
  const region = mapping.fields[key];
  if (!region.confirmed) throw new Error('Periksa kotak bidang ini di Pemetaan Bidang, lalu simpan.');
  const image = new Image();
  const url = pages[region.page - 1]?.dataURL;
  if (!url) throw new Error('Halaman scan belum tersedia.');
  image.src = url;
  await image.decode();
  if (!isCurrent()) return;
  const bounds = cropBounds(region, image.naturalWidth, image.naturalHeight);
  const dialog = document.createElement('dialog');
  dialog.className = 'field-map-dialog field-review-dialog';
  dialog.setAttribute('aria-labelledby', 'field-review-title');
  dialog.innerHTML = `<h2 id="field-review-title"></h2><p></p><canvas aria-label="Potongan bidang pada scan asli"></canvas>
    <form><p class="field-review-suggestion" hidden></p><label>Bacaan sesuai buku<input type="text" required autocomplete="off"></label>
    <footer><button type="button" class="btn btn-secondary">Batal</button><button class="btn btn-primary">Konfirmasi bacaan</button></footer></form>`;
  dialog.querySelector('h2').textContent = MAPPING_FIELDS.find(field => field.key === key).label;
  dialog.querySelector('p').textContent = doc.fileName + ' · Halaman ' + region.page;
  const canvas = dialog.querySelector('canvas');
  canvas.width = bounds.w; canvas.height = bounds.h;
  canvas.getContext('2d').drawImage(image, bounds.x, bounds.y, bounds.w, bounds.h, 0, 0, bounds.w, bounds.h);
  const input = dialog.querySelector('input');
  if (fromOCR && value) {
    const hint = dialog.querySelector('.field-review-suggestion');
    hint.textContent = 'Saran OCR · ' + value;
    hint.hidden = false;
  } else {
    input.value = value;
  }
  dialog.querySelector('[type="button"]').onclick = () => dialog.close();
  dialog.querySelector('form').onsubmit = event => {
    event.preventDefault();
    if (!input.value.trim()) { input.focus(); return; }
    dialog.close();
    if (isCurrent()) onConfirm(input.value.trim());
  };
  dialog.addEventListener('close', () => dialog.remove(), { once: true });
  document.body.append(dialog);
  dialog.showModal();
}
