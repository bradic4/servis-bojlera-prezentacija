(function () {
  'use strict';

  var DATA = window.ServisBojleraData;
  var LOGIC = window.ServisBojleraLogic;
  var STORAGE = window.ServisBojleraStorage;

  if (!DATA || !LOGIC || !STORAGE) {
    return;
  }

  function escapeHtml(str) {
    return String(str === null || str === undefined ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getQueryParam(name) {
    try {
      var params = new URLSearchParams(window.location.search);
      return params.get(name) || '';
    } catch (e) {
      return '';
    }
  }

  var state = {
    requests: STORAGE.loadRequests(),
    selectedId: '',
    filters: {
      search: '',
      city: 'all',
      serviceType: 'all',
      urgency: 'all',
      status: 'all'
    },
    toastTimer: null
  };

  var requestedFromUrl = getQueryParam('request');
  if (
    requestedFromUrl &&
    state.requests.some(function (r) {
      return r.id === requestedFromUrl;
    })
  ) {
    state.selectedId = requestedFromUrl;
  } else if (state.requests.length > 0) {
    state.selectedId = state.requests[0].id;
  }

  // DOM refs
  var elStats = document.getElementById('stats-grid');
  var elList = document.getElementById('request-list');
  var elDetail = document.getElementById('request-detail');
  var elDetailTitle = document.getElementById('detail-pane-title');
  var elVisibleCount = document.getElementById('visible-count');
  var elToast = document.getElementById('panel-toast');

  var elSearch = document.getElementById('filter-search');
  var elCity = document.getElementById('filter-city');
  var elService = document.getElementById('filter-service');
  var elUrgency = document.getElementById('filter-urgency');
  var elStatus = document.getElementById('filter-status');
  var elClearFilters = document.getElementById('btn-clear-filters');

  var elExportCsv = document.getElementById('btn-export-csv');
  var elResetOpen = document.getElementById('btn-reset-open');
  var elResetModal = document.getElementById('reset-modal');
  var elResetCancel = document.getElementById('btn-reset-cancel');
  var elResetConfirm = document.getElementById('btn-reset-confirm');

  function populateFilterOptions() {
    DATA.CITIES.forEach(function (c) {
      var opt = document.createElement('option');
      opt.value = c.id;
      opt.textContent = c.label;
      elCity.appendChild(opt);
    });

    DATA.SERVICE_TYPES.forEach(function (s) {
      var opt = document.createElement('option');
      opt.value = s.id;
      opt.textContent = s.label;
      elService.appendChild(opt);
    });

    DATA.URGENCY_OPTIONS.forEach(function (u) {
      var opt = document.createElement('option');
      opt.value = u.id;
      opt.textContent = u.label;
      elUrgency.appendChild(opt);
    });

    DATA.STATUS_OPTIONS.forEach(function (st) {
      var opt = document.createElement('option');
      opt.value = st.id;
      opt.textContent = st.label;
      elStatus.appendChild(opt);
    });
  }

  function showToast(message) {
    if (!elToast) return;
    elToast.textContent = message;
    elToast.hidden = false;
    if (state.toastTimer) clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(function () {
      elToast.hidden = true;
    }, 4000);
  }

  function syncNavTabs() {
    var tabs = document.querySelectorAll('[data-quick-status]');
    for (var i = 0; i < tabs.length; i++) {
      var st = tabs[i].getAttribute('data-quick-status');
      tabs[i].classList.toggle('is-active', state.filters.status === st);
    }
  }

  function renderStats() {
    var s = LOGIC.computeStats(state.requests);
    elStats.innerHTML =
      '<button type="button" class="stat-card" data-stat-filter="all">' +
      '<span class="stat-label">Ukupno prijava</span>' +
      '<span class="stat-value" data-testid="stat-total">' +
      s.total +
      '</span>' +
      '</button>' +
      '<button type="button" class="stat-card is-new" data-stat-filter="status:novi">' +
      '<span class="stat-label">Novi zahtevi</span>' +
      '<span class="stat-value" data-testid="stat-novi">' +
      s.novi +
      '</span>' +
      '</button>' +
      '<button type="button" class="stat-card is-scheduled" data-stat-filter="status:zakazan">' +
      '<span class="stat-label">Zakazano</span>' +
      '<span class="stat-value" data-testid="stat-zakazan">' +
      s.zakazan +
      '</span>' +
      '</button>' +
      '<button type="button" class="stat-card" data-stat-filter="status:u_toku">' +
      '<span class="stat-label">U toku</span>' +
      '<span class="stat-value" data-testid="stat-u_toku">' +
      s.u_toku +
      '</span>' +
      '</button>' +
      '<button type="button" class="stat-card" data-stat-filter="status:zavrsen">' +
      '<span class="stat-label">Završeno</span>' +
      '<span class="stat-value" data-testid="stat-zavrsen">' +
      s.zavrsen +
      '</span>' +
      '</button>' +
      '<button type="button" class="stat-card is-danger" data-stat-filter="urgency:hitno">' +
      '<span class="stat-label">Hitni / bezbednosni</span>' +
      '<span class="stat-value" data-testid="stat-hitno">' +
      s.hitno +
      '</span>' +
      '</button>';

    var cards = elStats.querySelectorAll('[data-stat-filter]');
    for (var i = 0; i < cards.length; i++) {
      cards[i].addEventListener('click', function (e) {
        var val = e.currentTarget.getAttribute('data-stat-filter');
        if (val === 'all') {
          state.filters.status = 'all';
          state.filters.urgency = 'all';
        } else if (val.indexOf('status:') === 0) {
          state.filters.status = val.slice(7);
          state.filters.urgency = 'all';
        } else if (val.indexOf('urgency:') === 0) {
          state.filters.urgency = val.slice(8);
          state.filters.status = 'all';
        }
        elStatus.value = state.filters.status;
        elUrgency.value = state.filters.urgency;
        renderAll();
      });
    }
  }

  function renderList(filtered) {
    elVisibleCount.textContent = String(filtered.length);

    if (filtered.length === 0) {
      elList.innerHTML =
        '<div class="empty-state">Nema prijava koje odgovaraju izabranim filterima.</div>';
      return;
    }

    elList.innerHTML = filtered
      .map(function (req) {
        var selected = req.id === state.selectedId;
        var cls = 'request-row';
        if (selected) cls += ' is-selected';
        if (req.urgency === 'hitno') cls += ' is-urgent';

        var statusLabel = LOGIC.getLabelById(DATA.STATUS_OPTIONS, req.status);
        var urgencyLabel = LOGIC.getLabelById(DATA.URGENCY_OPTIONS, req.urgency);
        var serviceLabel = LOGIC.getLabelById(DATA.SERVICE_TYPES, req.serviceType);
        var problemLabel = LOGIC.getProblemLabel(req.serviceType, req.problemId);

        return (
          '<button type="button" class="' +
          cls +
          '" data-request-id="' +
          escapeHtml(req.id) +
          '" aria-pressed="' +
          (selected ? 'true' : 'false') +
          '">' +
          '<div class="row-top">' +
          '<span class="row-id">' +
          escapeHtml(req.id) +
          ' &middot; ' +
          escapeHtml(req.city) +
          '</span>' +
          '<span class="row-badges">' +
          '<span class="badge badge-urgency-' +
          escapeHtml(req.urgency) +
          '">' +
          escapeHtml(urgencyLabel) +
          '</span>' +
          '<span class="badge badge-status-' +
          escapeHtml(req.status) +
          '">' +
          escapeHtml(statusLabel) +
          '</span>' +
          '</span>' +
          '</div>' +
          '<p class="row-title">' +
          escapeHtml(serviceLabel) +
          ' — ' +
          escapeHtml(req.brand) +
          ' (' +
          escapeHtml(req.capacity) +
          ')</p>' +
          '<div class="row-meta">' +
          '<span>' +
          escapeHtml(problemLabel) +
          '</span>' +
          '</div>' +
          '<div class="row-meta" style="margin-top:4px;">' +
          '<span>Klijent: <strong>' +
          escapeHtml(req.customerName) +
          '</strong></span>' +
          '<span>Termin: ' +
          escapeHtml(LOGIC.formatDateDisplay(req.preferredDate)) +
          ' (' +
          escapeHtml(req.preferredTime) +
          ')</span>' +
          '<span>Majstor: <strong>' +
          escapeHtml(req.technicianName || 'Nedodeljeno') +
          '</strong></span>' +
          '</div>' +
          '</button>'
        );
      })
      .join('');

    var rows = elList.querySelectorAll('[data-request-id]');
    for (var i = 0; i < rows.length; i++) {
      rows[i].addEventListener('click', function (e) {
        state.selectedId = e.currentTarget.getAttribute('data-request-id');
        renderAll();
      });
    }
  }

  function renderDetail(filtered) {
    var selected = null;
    for (var i = 0; i < state.requests.length; i++) {
      if (state.requests[i].id === state.selectedId) {
        selected = state.requests[i];
        break;
      }
    }

    if (!selected && filtered.length > 0) {
      selected = filtered[0];
      state.selectedId = selected.id;
    }

    if (!selected) {
      elDetailTitle.textContent = 'Detalji prijave';
      elDetail.innerHTML =
        '<div class="empty-state">Izaberite prijavu sa liste za pregled i obradu.</div>';
      return;
    }

    elDetailTitle.textContent = 'Detalji prijave — ' + selected.id;

    var statusLabel = LOGIC.getLabelById(DATA.STATUS_OPTIONS, selected.status);
    var urgencyLabel = LOGIC.getLabelById(DATA.URGENCY_OPTIONS, selected.urgency);
    var serviceLabel = LOGIC.getLabelById(DATA.SERVICE_TYPES, selected.serviceType);
    var problemLabel = LOGIC.getProblemLabel(selected.serviceType, selected.problemId);
    var symptomLabels = LOGIC.getSymptomLabels(selected.symptoms);

    // Build technician options prioritizing technicians in the same city
    var localTechs = DATA.TECHNICIANS.filter(function (t) {
      return t.city === selected.city;
    });
    var otherTechs = DATA.TECHNICIANS.filter(function (t) {
      return t.city !== selected.city;
    });

    function buildTechOpts(list) {
      return list
        .map(function (t) {
          var sel = selected.technicianId === t.id ? ' selected' : '';
          return (
            '<option value="' +
            escapeHtml(t.id) +
            '"' +
            sel +
            '>' +
            escapeHtml(t.name) +
            ' (' +
            escapeHtml(t.city) +
            ' — ' +
            escapeHtml(t.role) +
            ')</option>'
          );
        })
        .join('');
    }

    var techOptionsHtml =
      '<option value="">-- Nedodeljeno --</option>' +
      (localTechs.length
        ? '<optgroup label="Majstori za ' +
          escapeHtml(selected.city) +
          '">' +
          buildTechOpts(localTechs) +
          '</optgroup>'
        : '') +
      (otherTechs.length
        ? '<optgroup label="Ostali gradovi">' + buildTechOpts(otherTechs) + '</optgroup>'
        : '');

    var statusOptionsHtml = DATA.STATUS_OPTIONS.map(function (st) {
      return (
        '<option value="' +
        escapeHtml(st.id) +
        '"' +
        (selected.status === st.id ? ' selected' : '') +
        '>' +
        escapeHtml(st.label) +
        '</option>'
      );
    }).join('');

    var timeOptionsHtml = DATA.TIME_SLOTS.map(function (t) {
      return (
        '<option value="' +
        escapeHtml(t.id) +
        '"' +
        (selected.preferredTime === t.id ? ' selected' : '') +
        '>' +
        escapeHtml(t.label) +
        '</option>'
      );
    }).join('');

    var safetyHtml = '';
    if (selected.isDangerous && selected.safetyWarnings && selected.safetyWarnings.length) {
      safetyHtml =
        '<div class="safety-alert" role="alert">' +
        '<p class="safety-alert-title">Bezbednosno upozorenje (Hitna provera)</p>' +
        '<ul>' +
        selected.safetyWarnings
          .map(function (w) {
            return '<li>' + escapeHtml(w) + '</li>';
          })
          .join('') +
        '</ul>' +
        '</div>';
    }

    var pricesHtml = '—';
    if (selected.informativePrices && selected.informativePrices.length) {
      pricesHtml = selected.informativePrices
        .map(function (p) {
          return escapeHtml(p.service) + ': <strong>' + escapeHtml(p.price) + '</strong>';
        })
        .join('<br />');
    }

    elDetail.innerHTML =
      '<div class="detail-header-bar">' +
      '<div>' +
      '<div class="detail-id">' +
      escapeHtml(selected.id) +
      '</div>' +
      '<div class="detail-created">Kreirano: ' +
      escapeHtml(LOGIC.formatDateDisplay(selected.createdAt)) +
      '</div>' +
      '</div>' +
      '<div class="row-badges">' +
      '<span class="badge badge-urgency-' +
      escapeHtml(selected.urgency) +
      '">' +
      escapeHtml(urgencyLabel) +
      '</span>' +
      '<span class="badge badge-status-' +
      escapeHtml(selected.status) +
      '" data-testid="detail-status-badge">' +
      escapeHtml(statusLabel) +
      '</span>' +
      '</div>' +
      '</div>' +
      safetyHtml +
      '<table class="detail-table"><tbody>' +
      '<tr><th>Grad</th><td>' +
      escapeHtml(selected.city) +
      '</td></tr>' +
      '<tr><th>Klijent (probni podaci)</th><td><strong>' +
      escapeHtml(selected.customerName) +
      '</strong><br />' +
      escapeHtml(selected.customerPhone) +
      '<br />' +
      escapeHtml(selected.customerAddress) +
      '</td></tr>' +
      '<tr><th>Vrsta usluge</th><td>' +
      escapeHtml(serviceLabel) +
      '</td></tr>' +
      '<tr><th>Uređaj</th><td>' +
      escapeHtml(selected.brand) +
      ' &mdash; ' +
      escapeHtml(selected.capacity) +
      '</td></tr>' +
      '<tr><th>Prijavljena situacija</th><td>' +
      escapeHtml(problemLabel) +
      '</td></tr>' +
      '<tr><th>Simptomi</th><td>' +
      (symptomLabels.length ? escapeHtml(symptomLabels.join('; ')) : 'Nije označeno') +
      '</td></tr>' +
      '<tr><th>Opis klijenta</th><td>' +
      escapeHtml(selected.description) +
      '</td></tr>' +
      '<tr><th>Fotografija (simulacija)</th><td>' +
      (selected.photoName
        ? '<strong>' +
          escapeHtml(selected.photoName) +
          '</strong>' +
          (selected.photoNote ? '<br /><span style="font-size:12px;color:#666;">' + escapeHtml(selected.photoNote) + '</span>' : '')
        : 'Bez priloga') +
      '</td></tr>' +
      '<tr><th>Informativne cene</th><td>' +
      pricesHtml +
      '<div style="font-size:11px;color:#666;margin-top:4px;">Početne cene informativnog karaktera — potvrđuje majstor.</div></td></tr>' +
      '</tbody></table>' +
      '<h3 class="detail-section-title">Obrada i raspored intervencije</h3>' +
      '<form class="edit-form" id="detail-edit-form">' +
      '<div class="form-grid">' +
      '<div class="form-field">' +
      '<label for="edit-status">Status prijave</label>' +
      '<select id="edit-status" name="status">' +
      statusOptionsHtml +
      '</select>' +
      '</div>' +
      '<div class="form-field">' +
      '<label for="edit-technician">Dodeljeni majstor</label>' +
      '<select id="edit-technician" name="technicianId">' +
      techOptionsHtml +
      '</select>' +
      '</div>' +
      '</div>' +
      '<div class="form-grid">' +
      '<div class="form-field">' +
      '<label for="edit-date">Datum intervencije</label>' +
      '<input id="edit-date" name="preferredDate" type="date" value="' +
      escapeHtml(selected.preferredDate || '') +
      '" />' +
      '</div>' +
      '<div class="form-field">' +
      '<label for="edit-time">Termin intervencije</label>' +
      '<select id="edit-time" name="preferredTime">' +
      timeOptionsHtml +
      '</select>' +
      '</div>' +
      '</div>' +
      '<div class="form-field">' +
      '<label for="edit-notes">Interne beleške (za majstora / dispečera)</label>' +
      '<textarea id="edit-notes" name="internalNotes" placeholder="Unesite napomene o delovima, pristupu ili dogovoru sa klijentom...">' +
      escapeHtml(selected.internalNotes || '') +
      '</textarea>' +
      '</div>' +
      '<div class="form-actions">' +
      '<span class="save-note">Izmene se čuvaju lokalno u pregledaču.</span>' +
      '<button type="submit" class="btn btn-primary" id="btn-save-changes">Sačuvaj izmene</button>' +
      '</div>' +
      '</form>';

    var form = document.getElementById('detail-edit-form');
    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var nextStatus = document.getElementById('edit-status').value;
        var nextTechId = document.getElementById('edit-technician').value;
        var nextDate = document.getElementById('edit-date').value;
        var nextTime = document.getElementById('edit-time').value;
        var nextNotes = document.getElementById('edit-notes').value;

        var techName = '';
        for (var t = 0; t < DATA.TECHNICIANS.length; t++) {
          if (DATA.TECHNICIANS[t].id === nextTechId) {
            techName = DATA.TECHNICIANS[t].name;
            break;
          }
        }

        var result = STORAGE.updateRequest(selected.id, {
          status: nextStatus,
          technicianId: nextTechId,
          technicianName: techName,
          preferredDate: nextDate,
          preferredTime: nextTime,
          internalNotes: nextNotes
        });

        state.requests = result.requests;
        renderAll();
        showToast('Izmene za prijavu ' + selected.id + ' su uspešno sačuvane.');
      });
    }
  }

  function renderAll() {
    syncNavTabs();
    renderStats();
    var filtered = LOGIC.filterRequests(state.requests, state.filters);
    if (
      filtered.length > 0 &&
      !filtered.some(function (r) {
        return r.id === state.selectedId;
      })
    ) {
      state.selectedId = filtered[0].id;
    }
    renderList(filtered);
    renderDetail(filtered);
  }

  // Bind filter & action controls
  populateFilterOptions();

  elSearch.addEventListener('input', function (e) {
    state.filters.search = e.target.value;
    renderAll();
  });

  elCity.addEventListener('change', function (e) {
    state.filters.city = e.target.value;
    renderAll();
  });

  elService.addEventListener('change', function (e) {
    state.filters.serviceType = e.target.value;
    renderAll();
  });

  elUrgency.addEventListener('change', function (e) {
    state.filters.urgency = e.target.value;
    renderAll();
  });

  elStatus.addEventListener('change', function (e) {
    state.filters.status = e.target.value;
    renderAll();
  });

  elClearFilters.addEventListener('click', function () {
    state.filters = {
      search: '',
      city: 'all',
      serviceType: 'all',
      urgency: 'all',
      status: 'all'
    };
    elSearch.value = '';
    elCity.value = 'all';
    elService.value = 'all';
    elUrgency.value = 'all';
    elStatus.value = 'all';
    renderAll();
  });

  var navTabs = document.querySelectorAll('[data-quick-status]');
  for (var i = 0; i < navTabs.length; i++) {
    navTabs[i].addEventListener('click', function (e) {
      state.filters.status = e.currentTarget.getAttribute('data-quick-status');
      elStatus.value = state.filters.status;
      renderAll();
    });
  }

  // CSV Export
  elExportCsv.addEventListener('click', function () {
    var filtered = LOGIC.filterRequests(state.requests, state.filters);
    var csv = LOGIC.exportRequestsToCsv(filtered);
    var blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'servis-bojlera-prijave-' + LOGIC.getTodayYmd() + '.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1000);
    showToast('CSV izvoz završen (' + filtered.length + ' prijava).');
  });

  // Reset Demo Data modal
  elResetOpen.addEventListener('click', function () {
    elResetModal.hidden = false;
    elResetConfirm.focus();
  });

  elResetCancel.addEventListener('click', function () {
    elResetModal.hidden = true;
  });

  elResetModal.addEventListener('click', function (e) {
    if (e.target === elResetModal) {
      elResetModal.hidden = true;
    }
  });

  elResetConfirm.addEventListener('click', function () {
    state.requests = STORAGE.resetDemoData();
    state.selectedId = state.requests.length ? state.requests[0].id : '';
    elResetModal.hidden = true;
    renderAll();
    showToast('Demonstracioni podaci su vraćeni na početno stanje.');
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !elResetModal.hidden) {
      elResetModal.hidden = true;
    }
  });

  // Cross-tab sync
  window.addEventListener('storage', function (e) {
    if (e.key === STORAGE.STORAGE_KEY) {
      state.requests = STORAGE.loadRequests();
      renderAll();
    }
  });

  renderAll();
})();
