(function () {
  'use strict';

  var DATA = window.ServisBojleraData;
  var LOGIC = window.ServisBojleraLogic;
  var STORAGE = window.ServisBojleraStorage;

  if (!DATA || !LOGIC || !STORAGE) {
    return;
  }

  var STEP_LABELS = [
    '1. Grad i usluga',
    '2. Uređaj i kvar',
    '3. Željeni termin',
    '4. Kontakt podaci',
    '5. Pregled prijave'
  ];

  function escapeHtml(str) {
    return String(str === null || str === undefined ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function createInitialDraft() {
    return {
      city: 'Beograd',
      serviceType: 'popravka',
      brand: 'Gorenje',
      capacity: '80 L',
      problemId: '',
      symptoms: [],
      description: '',
      preferredDate: LOGIC.addDaysYmd(1),
      preferredTime: '08:00–11:00',
      photoPreset: 'none',
      photoName: '',
      photoNote: '',
      customerName: '',
      customerPhone: '',
      customerAddress: ''
    };
  }

  var state = {
    open: false,
    step: 0,
    draft: createInitialDraft(),
    errors: {},
    submittedRecord: null
  };

  var host = document.createElement('div');
  host.id = 'sb-assistant-root';
  document.body.appendChild(host);

  var shadow = host.attachShadow({ mode: 'open' });

  var STYLES = [
    ':host { all: initial; font-family: "Raleway", Arial, sans-serif; color: #333; }',
    '*, *::before, *::after { box-sizing: border-box; font-family: "Raleway", Arial, sans-serif; }',

    /* Floating launcher button */
    '.sb-fab {',
    '  position: fixed; right: 20px; bottom: 56px; z-index: 2147483000;',
    '  display: inline-flex; align-items: center; gap: 10px;',
    '  background: #269041; color: #ffffff; border: 2px solid #000000;',
    '  border-radius: 3px; padding: 14px 20px; cursor: pointer;',
    '  font-size: 14px; font-weight: 700; letter-spacing: 0.4px; text-transform: uppercase;',
    '  line-height: 1; box-shadow: 0 3px 10px rgba(0, 0, 0, 0.22);',
    '  transition: background-color 0.12s ease-in-out;',
    '}',
    '.sb-fab:hover, .sb-fab:focus { background: #000000; color: #ffffff; outline: 2px solid #ff0000; outline-offset: 2px; }',
    '.sb-fab-icon { width: 18px; height: 18px; flex-shrink: 0; display: inline-block; }',

    /* Backdrop & Dialog */
    '.sb-backdrop {',
    '  position: fixed; inset: 0; z-index: 2147483500;',
    '  background: rgba(0, 0, 0, 0.62);',
    '  display: flex; align-items: center; justify-content: center;',
    '  padding: 16px 16px 56px 16px;',
    '}',
    '.sb-backdrop[hidden] { display: none; }',
    '.sb-dialog {',
    '  background: #ffffff; color: #444444; width: 100%; max-width: 740px;',
    '  max-height: calc(100vh - 76px); border: 1px solid #d0d0d0; border-radius: 3px;',
    '  display: flex; flex-direction: column; overflow: hidden;',
    '  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.3);',
    '}',

    /* Header */
    '.sb-header {',
    '  background: #000000; color: #ffffff; padding: 16px 24px;',
    '  display: flex; align-items: center; justify-content: space-between; gap: 12px;',
    '  border-bottom: 3px solid #269041;',
    '}',
    '.sb-header-title { margin: 0; font-size: 18px; font-weight: 700; line-height: 1.25; color: #ffffff; }',
    '.sb-header-sub { margin: 3px 0 0; font-size: 12px; color: #cccccc; font-weight: 400; }',
    '.sb-close-btn {',
    '  background: transparent; color: #ffffff; border: 1px solid #555555;',
    '  border-radius: 3px; width: 34px; height: 34px; cursor: pointer;',
    '  font-size: 20px; line-height: 1; font-weight: 700; flex-shrink: 0;',
    '}',
    '.sb-close-btn:hover, .sb-close-btn:focus { background: #ff0000; border-color: #ff0000; color: #ffffff; }',

    /* Stepper */
    '.sb-steps {',
    '  display: flex; flex-wrap: wrap; gap: 4px; background: #f6f5f2;',
    '  border-bottom: 1px solid #e3e3e3; padding: 10px 24px;',
    '}',
    '.sb-step-item {',
    '  font-size: 11px; font-weight: 700; text-transform: uppercase;',
    '  padding: 5px 8px; border: 1px solid #e3e3e3; background: #ffffff; color: #666666;',
    '  border-radius: 2px;',
    '}',
    '.sb-step-item.is-active { background: #000000; color: #ffffff; border-color: #000000; }',
    '.sb-step-item.is-done { background: #edf7f0; color: #1e6e35; border-color: #b7dec2; }',

    /* Body */
    '.sb-body { padding: 22px 24px; overflow-y: auto; flex: 1; font-size: 15px; line-height: 1.55; }',
    '.sb-step-heading { margin: 0 0 6px; font-size: 22px; font-weight: 700; color: #000000; line-height: 1.25; }',
    '.sb-step-intro { margin: 0 0 18px; font-size: 14px; color: #666666; }',

    /* Form controls */
    '.sb-field { margin-bottom: 16px; }',
    '.sb-row { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }',
    '.sb-label { display: block; font-size: 13px; font-weight: 700; color: #000000; margin-bottom: 6px; text-transform: uppercase; letter-spacing: 0.3px; }',
    '.sb-req { color: #b00020; }',
    '.sb-input, .sb-select, .sb-textarea {',
    '  width: 100%; padding: 11px 12px; font-size: 15px; color: #222222;',
    '  background: #ffffff; border: 1px solid #cccccc; border-radius: 3px;',
    '  box-shadow: inset 1px 1px 2px #f2f2f2; line-height: 1.4;',
    '}',
    '.sb-input:focus, .sb-select:focus, .sb-textarea:focus { border-color: #000000; outline: 1px solid #000000; }',
    '.sb-textarea { min-height: 86px; resize: vertical; }',
    '.sb-error { margin: 5px 0 0; font-size: 13px; font-weight: 700; color: #b00020; }',
    '.sb-help { margin: 5px 0 0; font-size: 12px; color: #666666; }',

    /* Service radio cards */
    '.sb-service-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }',
    '.sb-radio-card {',
    '  display: flex; align-items: flex-start; gap: 10px; padding: 12px;',
    '  border: 1px solid #d6d6d6; border-radius: 3px; background: #ffffff;',
    '  cursor: pointer; text-align: left;',
    '}',
    '.sb-radio-card:hover { border-color: #000000; background: #faf9f6; }',
    '.sb-radio-card.is-selected { border: 2px solid #000000; background: #f6f5f2; padding: 11px; }',
    '.sb-radio-card input { margin-top: 3px; width: auto; flex-shrink: 0; accent-color: #000000; }',
    '.sb-radio-title { display: block; font-size: 14px; font-weight: 700; color: #000000; }',
    '.sb-radio-desc { display: block; font-size: 12px; color: #666666; margin-top: 3px; line-height: 1.35; }',

    /* Symptom checkboxes */
    '.sb-symptom-list { display: flex; flex-direction: column; gap: 8px; }',
    '.sb-check-item {',
    '  display: flex; align-items: flex-start; gap: 10px; padding: 9px 11px;',
    '  border: 1px solid #e3e3e3; border-radius: 3px; background: #ffffff; cursor: pointer;',
    '  font-size: 14px; color: #333333;',
    '}',
    '.sb-check-item:hover { background: #faf9f6; border-color: #bdbdbd; }',
    '.sb-check-item.is-danger-checked { border-color: #b00020; background: #fff5f5; color: #000000; }',
    '.sb-check-item input { margin-top: 3px; width: auto; flex-shrink: 0; accent-color: #b00020; }',
    '.sb-danger-tag { display: inline-block; margin-left: 6px; font-size: 11px; font-weight: 700; text-transform: uppercase; color: #b00020; }',

    /* Boxes: Safety, Pricing, Notice, Demo */
    '.sb-safety-box {',
    '  border: 2px solid #b00020; background: #fff5f5; padding: 14px 16px;',
    '  border-radius: 3px; margin: 14px 0;',
    '}',
    '.sb-safety-title { margin: 0 0 6px; font-size: 14px; font-weight: 700; color: #b00020; text-transform: uppercase; }',
    '.sb-safety-box ul { margin: 6px 0 0 18px; padding: 0; font-size: 13px; color: #222222; }',
    '.sb-safety-box li { margin-bottom: 4px; }',

    '.sb-price-box {',
    '  border: 1px solid #d6d6d6; background: #f6f5f2; padding: 13px 15px;',
    '  border-radius: 3px; margin: 14px 0;',
    '}',
    '.sb-price-title { margin: 0 0 8px; font-size: 13px; font-weight: 700; color: #000000; text-transform: uppercase; }',
    '.sb-price-table { width: 100%; border-collapse: collapse; font-size: 13px; background: #ffffff; }',
    '.sb-price-table td { border: 1px solid #dddddd; padding: 6px 10px; }',
    '.sb-price-table td:last-child { text-align: right; font-weight: 700; color: #000000; white-space: nowrap; }',
    '.sb-disclaimer { margin: 8px 0 0; font-size: 12px; color: #555555; line-height: 1.45; }',

    '.sb-notice-box {',
    '  border-left: 4px solid #339966; background: #f3faf6; border-top: 1px solid #d5eadd;',
    '  border-right: 1px solid #d5eadd; border-bottom: 1px solid #d5eadd;',
    '  padding: 11px 14px; font-size: 13px; color: #222222; margin-bottom: 16px;',
    '}',
    '.sb-demo-banner {',
    '  border-left: 4px solid #000000; background: #f6f5f2; border-top: 1px solid #e3e3e3;',
    '  border-right: 1px solid #e3e3e3; border-bottom: 1px solid #e3e3e3;',
    '  padding: 11px 14px; font-size: 13px; color: #333333; margin-bottom: 16px;',
    '  display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;',
    '}',

    /* Quick date pills */
    '.sb-quick-dates { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 10px; }',
    '.sb-quick-btn {',
    '  background: #ffffff; color: #000000; border: 1px solid #cccccc; border-radius: 3px;',
    '  padding: 7px 12px; font-size: 12px; font-weight: 700; cursor: pointer; text-transform: uppercase;',
    '}',
    '.sb-quick-btn:hover, .sb-quick-btn.is-active { background: #000000; color: #ffffff; border-color: #000000; }',

    /* Summary table */
    '.sb-summary-table { width: 100%; border-collapse: collapse; margin-bottom: 14px; font-size: 14px; }',
    '.sb-summary-table th, .sb-summary-table td { border: 1px solid #e0e0e0; padding: 8px 11px; text-align: left; vertical-align: top; }',
    '.sb-summary-table th { width: 34%; background: #f6f5f2; color: #000000; font-weight: 700; font-size: 13px; }',

    /* Success confirmation */
    '.sb-success-box { border: 2px solid #269041; background: #f3faf6; padding: 18px; border-radius: 3px; margin-bottom: 16px; }',
    '.sb-request-id { font-size: 24px; font-weight: 700; color: #000000; margin: 6px 0; letter-spacing: 0.5px; }',

    /* Footer */
    '.sb-footer {',
    '  background: #f6f5f2; border-top: 1px solid #e3e3e3; padding: 14px 24px;',
    '  display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;',
    '}',
    '.sb-footer-right { display: flex; align-items: center; gap: 10px; margin-left: auto; }',
    '.sb-btn {',
    '  display: inline-flex; align-items: center; justify-content: center; gap: 6px;',
    '  border-radius: 3px; padding: 12px 18px; font-size: 13px; font-weight: 700;',
    '  text-transform: uppercase; cursor: pointer; text-decoration: none; line-height: 1;',
    '  border: 1px solid transparent;',
    '}',
    '.sb-btn-primary { background: #269041; color: #ffffff; border-color: #269041; }',
    '.sb-btn-primary:hover, .sb-btn-primary:focus { background: #1e7434; color: #ffffff; }',
    '.sb-btn-dark { background: #000000; color: #ffffff; border-color: #000000; }',
    '.sb-btn-dark:hover { background: #2b2b2b; border-color: #2b2b2b; color: #ffffff; }',
    '.sb-btn-dark:focus-visible { outline: 2px solid #000000; outline-offset: 2px; }',
    '.sb-btn-secondary { background: #ffffff; color: #000000; border-color: #bdbdbd; }',
    '.sb-btn-secondary:hover, .sb-btn-secondary:focus { border-color: #000000; background: #eeeeee; }',
    '.sb-btn-sm { padding: 7px 11px; font-size: 11px; }',

    /* Photo box */
    '.sb-photo-box { border: 1px dashed #bbbbbb; background: #faf9f6; padding: 12px; border-radius: 3px; }',
    '.sb-photo-status { margin-top: 8px; font-size: 13px; color: #1e6e35; font-weight: 700; }',

    /* Mobile breakpoint matching DESIGN.md <=600px */
    '@media only screen and (max-width: 600px) {',
    '  .sb-fab { right: 12px; padding: 12px 16px; font-size: 13px; }',
    '  .sb-backdrop { padding: 8px 8px 64px 8px; }',
    '  .sb-dialog { max-height: calc(100vh - 76px); }',
    '  .sb-header { padding: 12px 14px; }',
    '  .sb-header-title { font-size: 16px; }',
    '  .sb-steps { padding: 8px 14px; }',
    '  .sb-body { padding: 14px; font-size: 14px; }',
    '  .sb-step-heading { font-size: 19px; }',
    '  .sb-row, .sb-service-grid { grid-template-columns: 1fr; }',
    '  .sb-summary-table th { width: 40%; }',
    '  .sb-footer { padding: 12px 14px; }',
    '  .sb-btn { padding: 11px 14px; font-size: 12px; }',
    '}'
  ].join('\n');

  var styleEl = document.createElement('style');
  styleEl.textContent = STYLES;
  shadow.appendChild(styleEl);

  var wrapper = document.createElement('div');
  shadow.appendChild(wrapper);

  function updateFabOffset() {
    var fab = shadow.querySelector('.sb-fab');
    var notice = document.getElementById('demo-notice');
    if (!fab) return;
    var noticeH = notice ? notice.getBoundingClientRect().height : 0;
    fab.style.bottom = Math.max(16, Math.ceil(noticeH) + 12) + 'px';
  }

  function renderPriceBox(draft) {
    var est = LOGIC.estimateInformativePrices(draft);
    if (!est.items.length) return '';
    var rows = est.items
      .map(function (it) {
        return (
          '<tr><td>' +
          escapeHtml(it.service) +
          '</td><td>' +
          escapeHtml(it.price) +
          '</td></tr>'
        );
      })
      .join('');
    return (
      '<div class="sb-price-box">' +
      '<p class="sb-price-title">Informativni početni cenovnik (sa sajta)</p>' +
      '<table class="sb-price-table"><tbody>' +
      rows +
      '</tbody></table>' +
      '<p class="sb-disclaimer">' +
      escapeHtml(est.disclaimer) +
      '</p>' +
      '</div>'
    );
  }

  function renderSafetyBox(draft) {
    var safety = LOGIC.assessSafetyAndUrgency(draft);
    if (!safety.isDangerous) return '';
    var reasons = safety.warnings
      .map(function (w) {
        return '<li>' + escapeHtml(w) + '</li>';
      })
      .join('');
    var advice = safety.safetyAdvice
      .map(function (a) {
        return '<li>' + escapeHtml(a) + '</li>';
      })
      .join('');
    return (
      '<div class="sb-safety-box" role="alert">' +
      '<p class="sb-safety-title">Bezbednosno upozorenje — preporučena hitna stručna intervencija</p>' +
      '<ul>' +
      reasons +
      '</ul>' +
      '<p style="margin:8px 0 4px;font-size:13px;font-weight:700;color:#000;">Preporučene mere opreza:</p>' +
      '<ul>' +
      advice +
      '</ul>' +
      '</div>'
    );
  }

  function renderStepBody() {
    var d = state.draft;
    var err = state.errors || {};

    if (state.submittedRecord) {
      var rec = state.submittedRecord;
      return (
        '<div class="sb-success-box" role="status">' +
        '<p style="margin:0;font-size:13px;font-weight:700;color:#1e6e35;text-transform:uppercase;">Demonstraciona prijava je uspešno zabeležena</p>' +
        '<div class="sb-request-id" data-testid="request-id">' +
        escapeHtml(rec.id) +
        '</div>' +
        '<p style="margin:6px 0 0;font-size:14px;color:#333;">Zahtev za grad <strong>' +
        escapeHtml(rec.city) +
        '</strong> (' +
        escapeHtml(LOGIC.getLabelById(DATA.SERVICE_TYPES, rec.serviceType)) +
        ') je sačuvan lokalno i odmah je vidljiv u poslovnom panelu.</p>' +
        '</div>' +
        '<div class="sb-notice-box">' +
        '<strong>Napomena o terminu i ceni:</strong> Željeni termin (' +
        escapeHtml(LOGIC.formatDateDisplay(rec.preferredDate)) +
        ', ' +
        escapeHtml(rec.preferredTime) +
        ') predstavlja zahtev, a ne potvrđen termin. Konačnu dijagnostiku i cenu potvrđuje majstor.' +
        '</div>' +
        (rec.isDangerous ? renderSafetyBox(rec) : '') +
        '<p style="font-size:13px;color:#666;margin:0;">Ovo je simulirana prijava u demonstracionom režimu. Nijedan realan zahtev, poziv ili SMS nije poslat.</p>'
      );
    }

    if (state.step === 0) {
      var cityOptions = DATA.CITIES.map(function (c) {
        return (
          '<option value="' +
          escapeHtml(c.id) +
          '"' +
          (d.city === c.id ? ' selected' : '') +
          '>' +
          escapeHtml(c.label) +
          '</option>'
        );
      }).join('');

      var serviceCards = DATA.SERVICE_TYPES.map(function (s) {
        var selected = d.serviceType === s.id;
        return (
          '<label class="sb-radio-card' +
          (selected ? ' is-selected' : '') +
          '">' +
          '<input type="radio" name="sb_service_type" value="' +
          escapeHtml(s.id) +
          '"' +
          (selected ? ' checked' : '') +
          ' />' +
          '<span>' +
          '<span class="sb-radio-title">' +
          escapeHtml(s.label) +
          '</span>' +
          '<span class="sb-radio-desc">' +
          escapeHtml(s.description) +
          '</span>' +
          '</span>' +
          '</label>'
        );
      }).join('');

      return (
        '<h3 class="sb-step-heading">Izaberite grad i vrstu usluge</h3>' +
        '<p class="sb-step-intro">Odaberite lokaciju i tip intervencije kako bismo prilagodili naredna pitanja i prikazali informativni cenovnik.</p>' +
        '<div class="sb-field">' +
        '<label class="sb-label" for="sb-city">Grad <span class="sb-req">*</span></label>' +
        '<select id="sb-city" class="sb-select" data-field="city">' +
        cityOptions +
        '</select>' +
        (err.city ? '<p class="sb-error">' + escapeHtml(err.city) + '</p>' : '') +
        '</div>' +
        '<div class="sb-field">' +
        '<span class="sb-label">Vrsta usluge <span class="sb-req">*</span></span>' +
        '<div class="sb-service-grid">' +
        serviceCards +
        '</div>' +
        (err.serviceType ? '<p class="sb-error">' + escapeHtml(err.serviceType) + '</p>' : '') +
        '</div>' +
        renderPriceBox(d)
      );
    }

    if (state.step === 1) {
      var problems = LOGIC.getProblemsForService(d.serviceType);
      var symptoms = LOGIC.getSymptomsForContext(d.serviceType, d.problemId);

      var brandOptions = DATA.BRANDS.map(function (b) {
        return (
          '<option value="' +
          escapeHtml(b) +
          '"' +
          (d.brand === b ? ' selected' : '') +
          '>' +
          escapeHtml(b) +
          '</option>'
        );
      }).join('');

      var capOptions = DATA.CAPACITIES.map(function (c) {
        return (
          '<option value="' +
          escapeHtml(c) +
          '"' +
          (d.capacity === c ? ' selected' : '') +
          '>' +
          escapeHtml(c) +
          '</option>'
        );
      }).join('');

      var probOptions =
        '<option value="">-- Izaberite opis situacije --</option>' +
        problems
          .map(function (p) {
            return (
              '<option value="' +
              escapeHtml(p.id) +
              '"' +
              (d.problemId === p.id ? ' selected' : '') +
              '>' +
              escapeHtml(p.label) +
              '</option>'
            );
          })
          .join('');

      var symptomHtml = symptoms
        .map(function (s) {
          var checked = d.symptoms.indexOf(s.id) !== -1;
          var cls = 'sb-check-item' + (checked && s.dangerous ? ' is-danger-checked' : '');
          return (
            '<label class="' +
            cls +
            '">' +
            '<input type="checkbox" data-symptom="' +
            escapeHtml(s.id) +
            '"' +
            (checked ? ' checked' : '') +
            ' />' +
            '<span>' +
            escapeHtml(s.label) +
            (s.dangerous ? '<span class="sb-danger-tag">[Bezbednosni simptom]</span>' : '') +
            '</span>' +
            '</label>'
          );
        })
        .join('');

      var photoOptions = DATA.SIMULATED_PHOTOS.map(function (p) {
        return (
          '<option value="' +
          escapeHtml(p.id) +
          '"' +
          (d.photoPreset === p.id ? ' selected' : '') +
          '>' +
          escapeHtml(p.label) +
          '</option>'
        );
      }).join('');

      var problemLabelText =
        d.serviceType === 'montaza'
          ? 'Tip montaže'
          : d.serviceType === 'odrzavanje'
            ? 'Vrsta održavanja'
            : d.serviceType === 'zamena'
              ? 'Razlog zamene'
              : 'Glavni problem sa bojlerom';

      var symptomHeading =
        d.serviceType === 'montaza' || d.serviceType === 'zamena'
          ? 'Dodatne okolnosti (opciono)'
          : 'Relevantni simptomi (izaberite sve što primećujete)';

      return (
        '<h3 class="sb-step-heading">Podaci o bojleru i opis problema</h3>' +
        '<p class="sb-step-intro">Pitanja su prilagođena za uslugu: <strong>' +
        escapeHtml(LOGIC.getLabelById(DATA.SERVICE_TYPES, d.serviceType)) +
        '</strong>.</p>' +
        '<div class="sb-row">' +
        '<div class="sb-field">' +
        '<label class="sb-label" for="sb-brand">Proizvođač bojlera <span class="sb-req">*</span></label>' +
        '<select id="sb-brand" class="sb-select" data-field="brand">' +
        brandOptions +
        '</select>' +
        (err.brand ? '<p class="sb-error">' + escapeHtml(err.brand) + '</p>' : '') +
        '</div>' +
        '<div class="sb-field">' +
        '<label class="sb-label" for="sb-capacity">Zapremina / tip <span class="sb-req">*</span></label>' +
        '<select id="sb-capacity" class="sb-select" data-field="capacity">' +
        capOptions +
        '</select>' +
        (err.capacity ? '<p class="sb-error">' + escapeHtml(err.capacity) + '</p>' : '') +
        '</div>' +
        '</div>' +
        '<div class="sb-field">' +
        '<label class="sb-label" for="sb-problem">' +
        escapeHtml(problemLabelText) +
        ' <span class="sb-req">*</span></label>' +
        '<select id="sb-problem" class="sb-select" data-field="problemId">' +
        probOptions +
        '</select>' +
        (err.problemId ? '<p class="sb-error">' + escapeHtml(err.problemId) + '</p>' : '') +
        '</div>' +
        renderSafetyBox(d) +
        '<div class="sb-field">' +
        '<span class="sb-label">' +
        escapeHtml(symptomHeading) +
        '</span>' +
        '<div class="sb-symptom-list">' +
        symptomHtml +
        '</div>' +
        '</div>' +
        '<div class="sb-field">' +
        '<label class="sb-label" for="sb-description">Detaljniji opis problema ili napomena <span class="sb-req">*</span></label>' +
        '<textarea id="sb-description" class="sb-textarea" data-field="description" placeholder="Npr. Bojler od jutros ne zagreva vodu, lampica svetli ali je voda hladna...">' +
        escapeHtml(d.description) +
        '</textarea>' +
        (err.description ? '<p class="sb-error">' + escapeHtml(err.description) + '</p>' : '') +
        '</div>' +
        '<div class="sb-field">' +
        '<label class="sb-label" for="sb-photo-preset">Simulirani prilog fotografije (opciono)</label>' +
        '<div class="sb-photo-box">' +
        '<select id="sb-photo-preset" class="sb-select" data-field="photoPreset">' +
        photoOptions +
        '</select>' +
        '<div style="margin-top:8px;">' +
        '<label for="sb-photo-file" style="font-size:12px;color:#555;display:block;margin-bottom:4px;">Ili odaberite lokalnu sliku (čuva se samo naziv fajla, bez slanja na server):</label>' +
        '<input id="sb-photo-file" type="file" accept="image/*" style="font-size:13px;" />' +
        '</div>' +
        (d.photoName
          ? '<p class="sb-photo-status">Priloženo (simulacija): ' +
            escapeHtml(d.photoName) +
            (d.photoNote ? ' — ' + escapeHtml(d.photoNote) : '') +
            '</p>'
          : '') +
        '</div>' +
        '</div>' +
        renderPriceBox(d)
      );
    }

    if (state.step === 2) {
      var today = LOGIC.getTodayYmd();
      var tomorrow = LOGIC.addDaysYmd(1);
      var dayAfter = LOGIC.addDaysYmd(2);

      var timeOptions = DATA.TIME_SLOTS.map(function (t) {
        return (
          '<option value="' +
          escapeHtml(t.id) +
          '"' +
          (d.preferredTime === t.id ? ' selected' : '') +
          '>' +
          escapeHtml(t.label) +
          '</option>'
        );
      }).join('');

      return (
        '<h3 class="sb-step-heading">Željeni datum i vreme intervencije</h3>' +
        '<div class="sb-notice-box">' +
        '<strong>Važna napomena:</strong> Odabrani datum i termin predstavljaju vaš <strong>zahtev za termin</strong>, a ne automatski potvrđen dolazak. Majstor potvrđuje tačno vreme intervencije nakon pregleda prijave.' +
        '</div>' +
        '<div class="sb-field">' +
        '<span class="sb-label">Brzi izbor datuma</span>' +
        '<div class="sb-quick-dates">' +
        '<button type="button" class="sb-quick-btn' +
        (d.preferredDate === today ? ' is-active' : '') +
        '" data-quick-date="' +
        today +
        '">Danas (' +
        LOGIC.formatDateDisplay(today) +
        ')</button>' +
        '<button type="button" class="sb-quick-btn' +
        (d.preferredDate === tomorrow ? ' is-active' : '') +
        '" data-quick-date="' +
        tomorrow +
        '">Sutra (' +
        LOGIC.formatDateDisplay(tomorrow) +
        ')</button>' +
        '<button type="button" class="sb-quick-btn' +
        (d.preferredDate === dayAfter ? ' is-active' : '') +
        '" data-quick-date="' +
        dayAfter +
        '">Prekosutra (' +
        LOGIC.formatDateDisplay(dayAfter) +
        ')</button>' +
        '</div>' +
        '</div>' +
        '<div class="sb-row">' +
        '<div class="sb-field">' +
        '<label class="sb-label" for="sb-date">Željeni datum <span class="sb-req">*</span></label>' +
        '<input id="sb-date" type="date" class="sb-input" data-field="preferredDate" value="' +
        escapeHtml(d.preferredDate) +
        '" min="' +
        today +
        '" />' +
        (err.preferredDate ? '<p class="sb-error">' + escapeHtml(err.preferredDate) + '</p>' : '') +
        '</div>' +
        '<div class="sb-field">' +
        '<label class="sb-label" for="sb-time">Željeni vremenski okvir <span class="sb-req">*</span></label>' +
        '<select id="sb-time" class="sb-select" data-field="preferredTime">' +
        timeOptions +
        '</select>' +
        (err.preferredTime ? '<p class="sb-error">' + escapeHtml(err.preferredTime) + '</p>' : '') +
        '</div>' +
        '</div>' +
        '<p class="sb-help">Servis radi svim radnim danima i subotom tokom cele godine.</p>'
      );
    }

    if (state.step === 3) {
      return (
        '<h3 class="sb-step-heading">Demonstracioni kontakt podaci</h3>' +
        '<div class="sb-demo-banner">' +
        '<span><strong>Demonstracioni režim:</strong> Ne unosite prave lične podatke. Unos se čuva samo lokalno u pregledaču.</span>' +
        '<button type="button" class="sb-btn sb-btn-secondary sb-btn-sm" id="sb-fill-demo">Popuni probnim podacima</button>' +
        '</div>' +
        '<div class="sb-field">' +
        '<label class="sb-label" for="sb-name">Ime i prezime (probni podaci) <span class="sb-req">*</span></label>' +
        '<input id="sb-name" type="text" class="sb-input" data-field="customerName" value="' +
        escapeHtml(d.customerName) +
        '" placeholder="Npr. Petar Petrović (Primer)" autocomplete="off" />' +
        (err.customerName ? '<p class="sb-error">' + escapeHtml(err.customerName) + '</p>' : '') +
        '</div>' +
        '<div class="sb-row">' +
        '<div class="sb-field">' +
        '<label class="sb-label" for="sb-phone">Telefon (probni broj) <span class="sb-req">*</span></label>' +
        '<input id="sb-phone" type="text" class="sb-input" data-field="customerPhone" value="' +
        escapeHtml(d.customerPhone) +
        '" placeholder="Npr. 064 000 1234" autocomplete="off" />' +
        (err.customerPhone ? '<p class="sb-error">' + escapeHtml(err.customerPhone) + '</p>' : '') +
        '</div>' +
        '<div class="sb-field">' +
        '<label class="sb-label" for="sb-address">Adresa / opština (probni podaci) <span class="sb-req">*</span></label>' +
        '<input id="sb-address" type="text" class="sb-input" data-field="customerAddress" value="' +
        escapeHtml(d.customerAddress) +
        '" placeholder="Npr. Novi Beograd, Bulevar bb (Primer)" autocomplete="off" />' +
        (err.customerAddress ? '<p class="sb-error">' + escapeHtml(err.customerAddress) + '</p>' : '') +
        '</div>' +
        '</div>'
      );
    }

    // Step 4: Summary & confirmation before submission
    var symptomLabels = LOGIC.getSymptomLabels(d.symptoms);
    var safety = LOGIC.assessSafetyAndUrgency(d);

    return (
      '<h3 class="sb-step-heading">Pregled prijave pre slanja</h3>' +
      '<p class="sb-step-intro">Proverite unete podatke pre simuliranog slanja prijave servisu.</p>' +
      (safety.isDangerous ? renderSafetyBox(d) : '') +
      '<table class="sb-summary-table"><tbody>' +
      '<tr><th>Grad</th><td>' +
      escapeHtml(d.city) +
      '</td></tr>' +
      '<tr><th>Vrsta usluge</th><td>' +
      escapeHtml(LOGIC.getLabelById(DATA.SERVICE_TYPES, d.serviceType)) +
      '</td></tr>' +
      '<tr><th>Bojler</th><td>' +
      escapeHtml(d.brand) +
      ' — ' +
      escapeHtml(d.capacity) +
      '</td></tr>' +
      '<tr><th>Prijavljena situacija</th><td>' +
      escapeHtml(LOGIC.getProblemLabel(d.serviceType, d.problemId)) +
      '</td></tr>' +
      '<tr><th>Simptomi / napomene</th><td>' +
      (symptomLabels.length ? escapeHtml(symptomLabels.join('; ')) : 'Nije dodatno označeno') +
      '</td></tr>' +
      '<tr><th>Opis problema</th><td>' +
      escapeHtml(d.description) +
      '</td></tr>' +
      '<tr><th>Prilog fotografije</th><td>' +
      (d.photoName ? escapeHtml(d.photoName) + ' (simulacija)' : 'Bez fotografije') +
      '</td></tr>' +
      '<tr><th>Željeni termin (zahtev)</th><td>' +
      escapeHtml(LOGIC.formatDateDisplay(d.preferredDate)) +
      ' · ' +
      escapeHtml(d.preferredTime) +
      '<br /><span style="font-size:12px;color:#666;">Zahtev za termin — nije automatski potvrđen</span></td></tr>' +
      '<tr><th>Prioritet procene</th><td><strong>' +
      escapeHtml(LOGIC.getLabelById(DATA.URGENCY_OPTIONS, safety.urgency)) +
      '</strong></td></tr>' +
      '<tr><th>Kontakt (probni podaci)</th><td>' +
      escapeHtml(d.customerName) +
      '<br />' +
      escapeHtml(d.customerPhone) +
      ' · ' +
      escapeHtml(d.customerAddress) +
      '</td></tr>' +
      '</tbody></table>' +
      renderPriceBox(d)
    );
  }

  function renderFooter() {
    if (state.submittedRecord) {
      var panelUrl = 'panel/index.html?request=' + encodeURIComponent(state.submittedRecord.id);
      return (
        '<button type="button" class="sb-btn sb-btn-secondary" id="sb-new-request">Nova prijava</button>' +
        '<div class="sb-footer-right">' +
        '<a class="sb-btn sb-btn-dark" href="' +
        panelUrl +
        '">Otvori poslovni panel &rarr;</a>' +
        '<button type="button" class="sb-btn sb-btn-primary" id="sb-done-close">Zatvori</button>' +
        '</div>'
      );
    }

    var backBtn =
      state.step > 0
        ? '<button type="button" class="sb-btn sb-btn-secondary" id="sb-prev">&larr; Nazad</button>'
        : '<span style="font-size:12px;color:#666;">Korak ' + (state.step + 1) + ' od 5</span>';

    var nextBtn =
      state.step < 4
        ? '<button type="button" class="sb-btn sb-btn-dark" id="sb-next">Dalje &rarr;</button>'
        : '<button type="button" class="sb-btn sb-btn-primary" id="sb-submit">Pošalji probnu prijavu</button>';

    return backBtn + '<div class="sb-footer-right">' + nextBtn + '</div>';
  }

  function render() {
    var stepsHtml = STEP_LABELS.map(function (label, idx) {
      var cls = 'sb-step-item';
      if (state.submittedRecord || idx < state.step) cls += ' is-done';
      else if (idx === state.step) cls += ' is-active';
      return '<span class="' + cls + '">' + escapeHtml(label) + '</span>';
    }).join('');

    wrapper.innerHTML =
      '<button type="button" class="sb-fab" id="sb-open-fab" aria-haspopup="dialog" aria-expanded="' +
      (state.open ? 'true' : 'false') +
      '">' +
      '<svg class="sb-fab-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">' +
      '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>' +
      '</svg>' +
      '<span>Prijavite kvar</span>' +
      '</button>' +
      '<div class="sb-backdrop" id="sb-backdrop"' +
      (state.open ? '' : ' hidden') +
      '>' +
      '<div class="sb-dialog" role="dialog" aria-modal="true" aria-labelledby="sb-dialog-title">' +
      '<div class="sb-header">' +
      '<div>' +
      '<h2 class="sb-header-title" id="sb-dialog-title">Servisni asistent — Prijava kvara i zakazivanje</h2>' +
      '<p class="sb-header-sub">Servis bojlera · Beograd, Novi Sad, Niš, Kragujevac, Čačak (Demonstracija)</p>' +
      '</div>' +
      '<button type="button" class="sb-close-btn" id="sb-close" aria-label="Zatvori servisni asistent">&times;</button>' +
      '</div>' +
      '<div class="sb-steps" aria-label="Napredak prijave">' +
      stepsHtml +
      '</div>' +
      '<div class="sb-body" id="sb-body">' +
      renderStepBody() +
      '</div>' +
      '<div class="sb-footer">' +
      renderFooter() +
      '</div>' +
      '</div>' +
      '</div>';

    bindEvents();
    updateFabOffset();
  }

  function openModal(presetServiceType) {
    if (presetServiceType && !state.submittedRecord) {
      if (state.draft.serviceType !== presetServiceType) {
        state.draft.serviceType = presetServiceType;
        state.draft.problemId = '';
        state.draft.symptoms = [];
      }
    }
    state.open = true;
    render();
    var closeBtn = shadow.getElementById('sb-close');
    if (closeBtn) closeBtn.focus();
  }

  function closeModal() {
    state.open = false;
    render();
  }

  function scrollBodyTop() {
    var body = shadow.getElementById('sb-body');
    if (body) body.scrollTop = 0;
  }

  function bindEvents() {
    var fab = shadow.getElementById('sb-open-fab');
    if (fab) {
      fab.addEventListener('click', function () {
        openModal();
      });
    }

    var closeBtn = shadow.getElementById('sb-close');
    if (closeBtn) {
      closeBtn.addEventListener('click', closeModal);
    }

    var doneClose = shadow.getElementById('sb-done-close');
    if (doneClose) {
      doneClose.addEventListener('click', closeModal);
    }

    var newReqBtn = shadow.getElementById('sb-new-request');
    if (newReqBtn) {
      newReqBtn.addEventListener('click', function () {
        state.draft = createInitialDraft();
        state.errors = {};
        state.submittedRecord = null;
        state.step = 0;
        render();
        scrollBodyTop();
      });
    }

    var backdrop = shadow.getElementById('sb-backdrop');
    if (backdrop) {
      backdrop.addEventListener('click', function (e) {
        if (e.target === backdrop) {
          closeModal();
        }
      });
    }

    // Service type radios
    var radios = shadow.querySelectorAll('input[name="sb_service_type"]');
    for (var i = 0; i < radios.length; i++) {
      radios[i].addEventListener('change', function (e) {
        var nextType = e.target.value;
        if (state.draft.serviceType !== nextType) {
          state.draft.serviceType = nextType;
          state.draft.problemId = '';
          state.draft.symptoms = [];
        }
        delete state.errors.serviceType;
        render();
      });
    }

    // Standard fields (select, input, textarea)
    var fields = shadow.querySelectorAll('[data-field]');
    for (var f = 0; f < fields.length; f++) {
      (function (el) {
        var key = el.getAttribute('data-field');
        var evt = el.tagName === 'SELECT' || el.type === 'date' ? 'change' : 'input';
        el.addEventListener(evt, function (e) {
          var val = e.target.value;
          state.draft[key] = val;
          delete state.errors[key];

          if (key === 'problemId') {
            // Keep only symptoms valid for the newly chosen problem
            var validSyms = LOGIC.getSymptomsForContext(state.draft.serviceType, val).map(function (s) {
              return s.id;
            });
            state.draft.symptoms = state.draft.symptoms.filter(function (id) {
              return validSyms.indexOf(id) !== -1;
            });
            render();
          } else if (key === 'photoPreset') {
            var found = null;
            for (var p = 0; p < DATA.SIMULATED_PHOTOS.length; p++) {
              if (DATA.SIMULATED_PHOTOS[p].id === val) found = DATA.SIMULATED_PHOTOS[p];
            }
            state.draft.photoName = found ? found.fileName : '';
            state.draft.photoNote = found ? found.note : '';
            render();
          } else if (key === 'preferredDate') {
            render();
          }
        });
      })(fields[f]);
    }

    // Simulated local file input (stores metadata only)
    var fileInput = shadow.getElementById('sb-photo-file');
    if (fileInput) {
      fileInput.addEventListener('change', function (e) {
        var file = e.target.files && e.target.files[0];
        if (file) {
          var kb = Math.max(1, Math.round(file.size / 1024));
          state.draft.photoPreset = 'none';
          state.draft.photoName = file.name;
          state.draft.photoNote = 'Lokalna simulacija priloga (' + kb + ' KB — nije poslato na server)';
          render();
        }
      });
    }

    // Symptom checkboxes
    var symInputs = shadow.querySelectorAll('[data-symptom]');
    for (var s = 0; s < symInputs.length; s++) {
      symInputs[s].addEventListener('change', function (e) {
        var symId = e.target.getAttribute('data-symptom');
        var list = state.draft.symptoms.slice();
        var idx = list.indexOf(symId);
        if (e.target.checked && idx === -1) {
          list.push(symId);
        } else if (!e.target.checked && idx !== -1) {
          list.splice(idx, 1);
        }
        state.draft.symptoms = list;
        render();
      });
    }

    // Quick date buttons
    var quickBtns = shadow.querySelectorAll('[data-quick-date]');
    for (var q = 0; q < quickBtns.length; q++) {
      quickBtns[q].addEventListener('click', function (e) {
        state.draft.preferredDate = e.currentTarget.getAttribute('data-quick-date');
        delete state.errors.preferredDate;
        render();
      });
    }

    // Fill demo contact button
    var fillDemoBtn = shadow.getElementById('sb-fill-demo');
    if (fillDemoBtn) {
      fillDemoBtn.addEventListener('click', function () {
        var cityAddresses = {
          Beograd: 'Zvezdara, Bulevar kralja Aleksandra bb (Primer)',
          'Novi Sad': 'Grbavica, Braće Ribnikar bb (Primer)',
          'Niš': 'Palilula, Obilićev venac bb (Primer)',
          Kragujevac: 'Centar, Kralja Petra I bb (Primer)',
          'Čačak': 'Avenija lipa, Bulevar oslobođenja bb (Primer)'
        };
        state.draft.customerName = 'Marko Jovanović (Primer)';
        state.draft.customerPhone = '064 000 2468';
        state.draft.customerAddress =
          cityAddresses[state.draft.city] || state.draft.city + ', Glavna ulica bb (Primer)';
        state.errors = {};
        render();
      });
    }

    // Navigation buttons
    var prevBtn = shadow.getElementById('sb-prev');
    if (prevBtn) {
      prevBtn.addEventListener('click', function () {
        state.errors = {};
        state.step = Math.max(0, state.step - 1);
        render();
        scrollBodyTop();
      });
    }

    var nextBtn = shadow.getElementById('sb-next');
    if (nextBtn) {
      nextBtn.addEventListener('click', function () {
        var res = LOGIC.validateStep(state.step, state.draft);
        if (!res.valid) {
          state.errors = res.errors;
          render();
          return;
        }
        state.errors = {};
        state.step = Math.min(4, state.step + 1);
        render();
        scrollBodyTop();
      });
    }

    var submitBtn = shadow.getElementById('sb-submit');
    if (submitBtn) {
      submitBtn.addEventListener('click', function () {
        var existing = STORAGE.loadRequests().map(function (r) {
          return r.id;
        });
        var record = LOGIC.buildRequestRecord(state.draft, existing, new Date());
        STORAGE.addRequest(record);
        state.submittedRecord = record;
        render();
        scrollBodyTop();
      });
    }
  }

  // Bind secondary entry points on the main page (e.g. near pricing section)
  document.addEventListener('click', function (e) {
    var trigger = e.target && e.target.closest && e.target.closest('[data-open-sb-assistant]');
    if (trigger) {
      e.preventDefault();
      var preset = trigger.getAttribute('data-service-preset') || '';
      openModal(preset);
    }
  });

  // Close dialog on Escape
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && state.open) {
      closeModal();
    }
  });

  window.addEventListener('resize', updateFabOffset);

  // Expose minimal API for integration
  window.ServisBojleraAssistant = {
    open: openModal,
    close: closeModal
  };

  render();
})();
