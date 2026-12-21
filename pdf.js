/* Majumi · generador de PDF compartido (web, generador y stands).
 * MajumiPDF.make(html, nombreArchivo, {selector, onProgress})
 * MajumiPDF.contract(campos, nombreArchivo, {template, iva}): rellena el contrato modelo editable.
 *  - Pinta las páginas dentro de la pantalla (detrás de un aviso), no fuera de ella:
 *    Safari deja en blanco lo que está a -10000px.
 *  - Al terminar enseña un aviso con "Descargar PDF" y, si el móvil lo permite, "Compartir".
 *    En iPhone la descarga tiene que salir de un toque del usuario, no del final de una espera.
 */
(function () {
  const CDN = {
    h2c: 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js',
    pdf: 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js',
    lib: 'https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js'
  };
  const isIOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const load = src => new Promise((ok, ko) => {
    if ([...document.scripts].some(s => s.src === src && s.dataset.ok)) return ok();
    const s = document.createElement('script'); s.src = src;
    s.onload = () => { s.dataset.ok = 1; ok(); }; s.onerror = () => ko(new Error('lib')); document.head.appendChild(s);
  });
  const css = `
  .mjp-ov{position:fixed;inset:0;z-index:2147483000;background:rgba(18,16,16,.92);display:grid;place-items:center;padding:20px;font-family:Jost,system-ui,sans-serif;color:#efe5d8}
  .mjp-box{width:min(100%,380px);text-align:center}
  .mjp-box h3{font-family:"Cormorant Garamond",Georgia,serif;font-weight:500;font-size:30px;color:#fff;margin:0 0 6px}
  .mjp-box p{margin:0 0 18px;color:#cbbcaa;font-size:15px}
  .mjp-bar{height:4px;border-radius:2px;background:rgba(217,166,121,.25);overflow:hidden;margin:0 0 6px}
  .mjp-bar i{display:block;height:100%;width:0;background:#d9a679;transition:width .3s}
  .mjp-b{display:flex;width:100%;justify-content:center;align-items:center;min-height:52px;border-radius:99px;border:0;margin-top:10px;font-size:16px;text-decoration:none;cursor:pointer;font-family:inherit}
  .mjp-b.p{background:#b5713f;color:#fff}.mjp-b.s{background:#1f8f4e;color:#fff}.mjp-b.o{background:none;border:1px solid rgba(217,166,121,.5);color:#efe5d8}
  .mjp-stage{position:fixed;left:0;top:0;z-index:2147482000;pointer-events:none}`;
  function overlay() {
    if (!document.getElementById('mjp-css')) { const st = document.createElement('style'); st.id = 'mjp-css'; st.textContent = css; document.head.appendChild(st); }
    const ov = document.createElement('div'); ov.className = 'mjp-ov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
    ov.innerHTML = '<div class="mjp-box"><h3>Preparando tu PDF</h3><p id="mjp-t">Un momento…</p><div class="mjp-bar"><i id="mjp-i"></i></div></div>';
    document.body.appendChild(ov); return ov;
  }
  // Aviso final con "Descargar PDF" y, si el móvil lo permite, "Compartir".
  function ready(ov, blob, filename, warn) {
    const name = (filename || 'Majumi').replace(/[\\/:*?"<>|#&']/g, '').replace(/\s+/g, ' ').trim() + '.pdf';
    const url = URL.createObjectURL(blob);
    let file = null; try { file = new File([blob], name, { type: 'application/pdf' }); } catch (e) {}
    const canShare = !!(file && navigator.canShare && navigator.canShare({ files: [file] }));
    ov.innerHTML = `<div class="mjp-box"><h3>Tu PDF está listo</h3><p>${name.replace(/</g, '&lt;')}</p>${warn ? `<p style="color:#f0b48a">${warn.replace(/</g, '&lt;')}</p>` : ''}
      <a class="mjp-b p" id="mjp-dl" href="${url}" download="${name.replace(/"/g, '')}">Descargar PDF</a>
      ${canShare ? '<button class="mjp-b s" id="mjp-sh">Compartir o enviar por WhatsApp</button>' : ''}
      <button class="mjp-b o" id="mjp-x">Cerrar</button></div>`;
    const close = () => { ov.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000); };
    ov.querySelector('#mjp-x').onclick = close;
    ov.querySelector('#mjp-dl').addEventListener('click', () => setTimeout(close, 400));
    if (canShare) ov.querySelector('#mjp-sh').onclick = async () => { try { await navigator.share({ files: [file], title: name }); close(); } catch (e) {} };
    ov.querySelector('#mjp-dl').focus();
  }

  /* Contrato: rellena los campos del PDF modelo (contrato/) y lo deja editable,
   * para que el cliente complete sus datos y firme. values = {campo: texto}; opt.iva = 'si' | 'no' | ''. */
  async function contract(values, filename, opt) {
    opt = opt || {};
    const ov = overlay();
    const say = (t, f) => { const a = ov.querySelector('#mjp-t'); if (a) a.textContent = t; const b = ov.querySelector('#mjp-i'); if (b && f != null) b.style.width = Math.round(f * 100) + '%'; };
    try {
      say('Cargando…', .2);
      await load(CDN.lib);
      const res = await fetch(opt.template || 'contrato/Contrato_eventos_Majumi_Beach_Club.pdf', { cache: 'no-cache' });
      if (!res.ok) throw new Error('plantilla');
      say('Rellenando el contrato…', .6);
      const L = window.PDFLib;
      const pdf = await L.PDFDocument.load(await res.arrayBuffer());
      const form = pdf.getForm();
      const fail = [];
      Object.entries(values).forEach(([k, v]) => { try { form.getTextField(k).setText(String(v ?? '')); } catch (e) { fail.push(k); console.warn('Contrato: campo sin rellenar', k, e); } });
      if (opt.iva) { try { form.getRadioGroup('iva_incluido').select(opt.iva); } catch (e) { fail.push('iva_incluido'); console.warn(e); } }
      const bytes = await pdf.save();
      ready(ov, new Blob([bytes], { type: 'application/pdf' }), filename,
        fail.length ? `Ojo: ${fail.length === 1 ? 'un campo no se ha podido rellenar' : fail.length + ' campos no se han podido rellenar'} (${fail.map(f => f.replace(/_/g, ' ')).join(', ')}). Revísalo en el PDF.` : '');
      return true;
    } catch (e) {
      ov.innerHTML = '<div class="mjp-box"><h3>No se pudo crear el contrato</h3><p>Revisa la conexión a internet e inténtalo de nuevo.</p><button class="mjp-b o" id="mjp-x">Cerrar</button></div>';
      ov.querySelector('#mjp-x').onclick = () => ov.remove();
      return false;
    }
  }

  async function make(html, filename, opt) {
    opt = opt || {};
    const sel = opt.selector || '.q-pg';
    const ov = overlay();
    const stage = document.createElement('div'); stage.className = 'mjp-stage'; stage.innerHTML = html;
    stage.querySelectorAll('img').forEach(i => { i.loading = 'eager'; i.decoding = 'sync'; });
    document.body.insertBefore(stage, ov);
    const say = (t, f) => { const a = ov.querySelector('#mjp-t'); if (a) a.textContent = t; const b = ov.querySelector('#mjp-i'); if (b && f != null) b.style.width = Math.round(f * 100) + '%'; };
    try {
      say('Cargando…', .05);
      await load(CDN.h2c); await load(CDN.pdf);
      if (document.fonts && document.fonts.ready) await document.fonts.ready;
      await Promise.all([...stage.querySelectorAll('img')].map(i => i.complete && i.naturalWidth ? 0 : new Promise(r => { i.onload = i.onerror = r; })));
      const pages = stage.querySelectorAll(sel);
      const doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4', compress: true });
      const scale = isIOS ? 1.6 : 2;
      for (let i = 0; i < pages.length; i++) {
        say(`Página ${i + 1} de ${pages.length}`, (i + .5) / pages.length);
        // Solo se copia al lienzo lo que va en el PDF. Si se copia la página entera, las fotos
        // con carga diferida (loading="lazy") nunca terminan de cargar en la copia y se queda colgado.
        const keep = el => el === stage || stage.contains(el) || el.contains(stage) || (el.closest && el.closest('head'));
        const job = window.html2canvas(pages[i], { scale, useCORS: true, backgroundColor: '#f6f0e7', logging: false, imageTimeout: 15000, scrollX: 0, scrollY: 0, windowWidth: document.documentElement.clientWidth, windowHeight: document.documentElement.clientHeight, ignoreElements: el => !keep(el) });
        const c = await Promise.race([job, new Promise((_, ko) => setTimeout(() => ko(new Error('timeout')), 45000))]);
        if (i) doc.addPage();
        doc.addImage(c.toDataURL('image/jpeg', .9), 'JPEG', 0, 0, 210, 297, undefined, 'FAST');
        c.width = c.height = 0;
      }
      stage.remove();
      ready(ov, doc.output('blob'), filename);
      return true;
    } catch (e) {
      stage.remove();
      ov.innerHTML = '<div class="mjp-box"><h3>No se pudo crear el PDF</h3><p>Revisa la conexión a internet e inténtalo de nuevo.</p><button class="mjp-b o" id="mjp-x">Cerrar</button></div>';
      ov.querySelector('#mjp-x').onclick = () => ov.remove();
      return false;
    }
  }
  window.MajumiPDF = { make, contract };
})();
