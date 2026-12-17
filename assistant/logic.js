(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    var data = require('./data.js');
    module.exports = factory(data);
  } else {
    root.ServisBojleraLogic = factory(root.ServisBojleraData);
  }
})(typeof self !== 'undefined' ? self : this, function (DATA) {
  'use strict';

  function getProblemsForService(serviceType) {
    return (DATA.PROBLEMS_BY_SERVICE && DATA.PROBLEMS_BY_SERVICE[serviceType]) || [];
  }

  function getSymptomsForContext(serviceType, problemId) {
    if (!serviceType) return [];
    return DATA.SYMPTOMS.filter(function (s) {
      var serviceMatch = s.services.indexOf(serviceType) !== -1;
      if (!serviceMatch) return false;
      if (!problemId) return true;
      return s.problems.indexOf(problemId) !== -1;
    });
  }

  function getLabelById(list, id) {
    if (!list || !id) return id || '';
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) return list[i].label;
    }
    return id;
  }

  function getProblemLabel(serviceType, problemId) {
    var list = getProblemsForService(serviceType);
    return getLabelById(list, problemId);
  }

  function getSymptomLabels(symptomIds) {
    if (!Array.isArray(symptomIds)) return [];
    return symptomIds.map(function (id) {
      return getLabelById(DATA.SYMPTOMS, id);
    });
  }

  /**
   * Evaluates safety hazards & urgency strictly recommending professional assistance.
   * Never returns DIY electrical repair instructions.
   */
  function assessSafetyAndUrgency(draft) {
    var symptoms = Array.isArray(draft && draft.symptoms) ? draft.symptoms : [];
    var problemId = (draft && draft.problemId) || '';
    var serviceType = (draft && draft.serviceType) || '';
    var warnings = [];

    symptoms.forEach(function (symId) {
      for (var i = 0; i < DATA.SYMPTOMS.length; i++) {
        var s = DATA.SYMPTOMS[i];
        if (s.id === symId && s.dangerous) {
          warnings.push(s.dangerReason);
        }
      }
    });

    if (problemId === 'pregrevanje' && symptoms.indexOf('kljuca_voda') === -1) {
      warnings.push(
        'Pregrevanje vode u bojleru može dovesti do prekomernog pritiska i zahteva hitnu proveru stručnog servisera.'
      );
    }

    if (problemId === 'struja_osigurac' && symptoms.indexOf('iskace_osigurac') === -1 && symptoms.indexOf('pecka_struja') === -1 && symptoms.indexOf('miris_paljevine') === -1) {
      warnings.push(
        'Električni kvar na bojleru nosi rizik od strujnog udara i zahteva intervenciju kvalifikovanog električara.'
      );
    }

    var isDangerous = warnings.length > 0;
    var urgency = 'standardan';
    if (isDangerous) {
      urgency = 'hitno';
    } else if (
      serviceType === 'popravka' &&
      (problemId === 'ne_greje' || problemId === 'curi_voda')
    ) {
      urgency = 'visok';
    } else if (serviceType === 'zamena' && problemId === 'zamena_procureo') {
      urgency = 'visok';
    }

    var safetyAdvice = isDangerous
      ? [
          'Ne koristite bojler i ne tuširajte se dok stručni serviser ne proveri uređaj.',
          'Ukoliko je bezbedno i suvo, isključite napajanje bojlera na spoljnom prekidaču ili osiguraču (ne otvarajte poklopac bojlera i ne dodirujte vlažne delove).',
          'Ne pokušavajte samostalnu popravku električnih delova — pozovite ovlašćenog majstora.'
        ]
      : [];

    return {
      isDangerous: isDangerous,
      urgency: urgency,
      warnings: warnings,
      safetyAdvice: safetyAdvice
    };
  }

  /**
   * Returns relevant published starting prices from the website's price list.
   * Always informative and non-binding; never presents a confirmed diagnosis or final price.
   */
  function estimateInformativePrices(draft) {
    var P = DATA.PUBLISHED_PRICES;
    var items = [];
    var seen = {};

    function add(key) {
      if (P[key] && !seen[key]) {
        seen[key] = true;
        items.push({ service: P[key].service, price: P[key].price });
      }
    }

    var serviceType = (draft && draft.serviceType) || '';
    var problemId = (draft && draft.problemId) || '';
    var symptoms = Array.isArray(draft && draft.symptoms) ? draft.symptoms : [];

    if (serviceType === 'popravka') {
      add('dijagnostika');
      if (problemId === 'ne_greje') {
        add('grejac');
        add('termostat');
      } else if (problemId === 'curi_voda') {
        if (symptoms.indexOf('kaplje_sigurnosni') !== -1) add('ventil');
        if (symptoms.indexOf('vlaze_creva') !== -1) add('creva');
        if (symptoms.indexOf('curi_donji_poklopac') !== -1) add('flansna');
        if (items.length === 1) {
          add('flansna');
          add('ventil');
          add('creva');
        }
      } else if (problemId === 'pregrevanje') {
        add('termostat');
        add('ventil');
      } else if (problemId === 'struja_osigurac') {
        add('grejac');
        add('termostat');
      } else if (problemId === 'zvuci_kamenac') {
        add('kamenac');
        add('grejac');
      } else {
        add('grejac');
        add('termostat');
      }
    } else if (serviceType === 'montaza') {
      add('montaza');
      add('creva');
      add('ventil');
    } else if (serviceType === 'odrzavanje') {
      if (problemId === 'provera_ventila_creva') {
        add('ventil');
        add('creva');
      } else {
        add('kamenac');
        add('godisnji_servis');
      }
    } else if (serviceType === 'zamena') {
      add('montaza');
      add('creva');
      add('ventil');
    }

    return {
      items: items,
      disclaimer:
        'Prikazane su informativne početne cene iz javnog cenovnika sajta. Tačan uzrok kvara i konačnu cenu utvrđuje i potvrđuje majstor nakon pregleda uređaja.'
    };
  }

  function validateStep(stepIndex, draft) {
    var errors = {};
    var d = draft || {};

    if (stepIndex === 0) {
      if (!d.city) errors.city = 'Izaberite grad u kom se nalazi bojler.';
      if (!d.serviceType) errors.serviceType = 'Izaberite vrstu usluge.';
    } else if (stepIndex === 1) {
      if (!d.brand) errors.brand = 'Izaberite marku bojlera.';
      if (!d.capacity) errors.capacity = 'Izaberite zapreminu ili tip bojlera.';
      if (!d.problemId) errors.problemId = 'Izaberite opis situacije ili kvara.';
      if (!d.description || String(d.description).trim().length < 8) {
        errors.description = 'Unesite kratak opis problema (najmanje 8 karaktera).';
      }
    } else if (stepIndex === 2) {
      if (!d.preferredDate) {
        errors.preferredDate = 'Izaberite željeni datum intervencije.';
      }
      if (!d.preferredTime) {
        errors.preferredTime = 'Izaberite željeni vremenski okvir.';
      }
    } else if (stepIndex === 3) {
      if (!d.customerName || String(d.customerName).trim().length < 2) {
        errors.customerName = 'Unesite demonstraciono ime i prezime.';
      }
      var phoneDigits = String(d.customerPhone || '').replace(/\D/g, '');
      if (phoneDigits.length < 6) {
        errors.customerPhone = 'Unesite demonstracioni broj telefona (najmanje 6 cifara).';
      }
      if (!d.customerAddress || String(d.customerAddress).trim().length < 4) {
        errors.customerAddress = 'Unesite demonstracionu adresu ili opštinu.';
      }
    }

    return {
      valid: Object.keys(errors).length === 0,
      errors: errors
    };
  }

  function generateRequestId(existingIds, nowDate) {
    var date = nowDate instanceof Date ? nowDate : new Date();
    var year = date.getFullYear();
    var existing = Array.isArray(existingIds) ? existingIds : [];
    var existingSet = {};
    var maxSeq = 1000;

    for (var i = 0; i < existing.length; i++) {
      var id = String(existing[i] || '');
      existingSet[id] = true;
      var match = id.match(/^SB-\d{4}-(\d+)$/);
      if (match) {
        var num = parseInt(match[1], 10);
        if (!isNaN(num) && num > maxSeq) {
          maxSeq = num;
        }
      }
    }

    var nextSeq = maxSeq + 1;
    var candidate = 'SB-' + year + '-' + nextSeq;
    while (existingSet[candidate]) {
      nextSeq += 1;
      candidate = 'SB-' + year + '-' + nextSeq;
    }
    return candidate;
  }

  function buildRequestRecord(draft, existingIds, nowDate) {
    var safety = assessSafetyAndUrgency(draft);
    var pricing = estimateInformativePrices(draft);
    var now = nowDate instanceof Date ? nowDate : new Date();

    return {
      id: generateRequestId(existingIds, now),
      createdAt: now.toISOString(),
      city: draft.city,
      serviceType: draft.serviceType,
      brand: draft.brand,
      capacity: draft.capacity,
      problemId: draft.problemId,
      symptoms: Array.isArray(draft.symptoms) ? draft.symptoms.slice() : [],
      description: String(draft.description || '').trim(),
      preferredDate: draft.preferredDate,
      preferredTime: draft.preferredTime,
      photoName: draft.photoName || '',
      photoNote: draft.photoNote || '',
      customerName: String(draft.customerName || '').trim(),
      customerPhone: String(draft.customerPhone || '').trim(),
      customerAddress: String(draft.customerAddress || '').trim(),
      urgency: safety.urgency,
      isDangerous: safety.isDangerous,
      safetyWarnings: safety.warnings.slice(),
      informativePrices: pricing.items.slice(),
      status: 'novi',
      technicianId: '',
      technicianName: '',
      internalNotes: ''
    };
  }

  function filterRequests(requests, filters) {
    var list = Array.isArray(requests) ? requests : [];
    var f = filters || {};
    var query = String(f.search || '').trim().toLowerCase();

    return list.filter(function (req) {
      if (f.city && f.city !== 'all' && req.city !== f.city) return false;
      if (f.serviceType && f.serviceType !== 'all' && req.serviceType !== f.serviceType) return false;
      if (f.urgency && f.urgency !== 'all' && req.urgency !== f.urgency) return false;
      if (f.status && f.status !== 'all' && req.status !== f.status) return false;

      if (query) {
        var haystack = [
          req.id,
          req.city,
          req.brand,
          req.capacity,
          req.description,
          req.customerName,
          req.customerPhone,
          req.customerAddress,
          req.technicianName,
          req.internalNotes,
          getLabelById(DATA.SERVICE_TYPES, req.serviceType),
          getProblemLabel(req.serviceType, req.problemId)
        ]
          .join(' ')
          .toLowerCase();
        if (haystack.indexOf(query) === -1) return false;
      }

      return true;
    });
  }

  function computeStats(requests) {
    var list = Array.isArray(requests) ? requests : [];
    var stats = {
      total: list.length,
      novi: 0,
      zakazan: 0,
      u_toku: 0,
      zavrsen: 0,
      hitno: 0
    };

    for (var i = 0; i < list.length; i++) {
      var r = list[i];
      if (stats[r.status] !== undefined) stats[r.status] += 1;
      if (r.urgency === 'hitno') stats.hitno += 1;
    }

    return stats;
  }

  function escapeCsvCell(value) {
    var str = value === null || value === undefined ? '' : String(value);
    if (/[",\r\n;]/.test(str)) {
      return '"' + str.replace(/"/g, '""') + '"';
    }
    return str;
  }

  function exportRequestsToCsv(requests) {
    var list = Array.isArray(requests) ? requests : [];
    var headers = [
      'Broj prijave',
      'Datum kreiranja',
      'Status',
      'Hitnost',
      'Grad',
      'Vrsta usluge',
      'Proizvođač',
      'Zapremina',
      'Problem',
      'Simptomi',
      'Opis',
      'Željeni datum',
      'Željeni termin',
      'Klijent (probni podaci)',
      'Telefon (probni broj)',
      'Adresa (probni podaci)',
      'Dodeljeni majstor',
      'Interne beleške'
    ];

    var lines = [headers.map(escapeCsvCell).join(',')];

    for (var i = 0; i < list.length; i++) {
      var r = list[i];
      var row = [
        r.id,
        r.createdAt,
        getLabelById(DATA.STATUS_OPTIONS, r.status),
        getLabelById(DATA.URGENCY_OPTIONS, r.urgency),
        r.city,
        getLabelById(DATA.SERVICE_TYPES, r.serviceType),
        r.brand,
        r.capacity,
        getProblemLabel(r.serviceType, r.problemId),
        getSymptomLabels(r.symptoms).join(' | '),
        r.description,
        r.preferredDate,
        r.preferredTime,
        r.customerName,
        r.customerPhone,
        r.customerAddress,
        r.technicianName || 'Nedodeljeno',
        r.internalNotes || ''
      ];
      lines.push(row.map(escapeCsvCell).join(','));
    }

    // Include UTF-8 BOM for proper Serbian Latin character rendering in Excel
    return '\uFEFF' + lines.join('\r\n');
  }

  function formatDateDisplay(isoOrYmd) {
    if (!isoOrYmd) return '—';
    var ymd = String(isoOrYmd).match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (ymd) {
      return ymd[3] + '.' + ymd[2] + '.' + ymd[1] + '.';
    }
    var d = new Date(isoOrYmd);
    if (isNaN(d.getTime())) return String(isoOrYmd);
    var dd = String(d.getDate()).padStart(2, '0');
    var mm = String(d.getMonth() + 1).padStart(2, '0');
    var yyyy = d.getFullYear();
    var hh = String(d.getHours()).padStart(2, '0');
    var min = String(d.getMinutes()).padStart(2, '0');
    return dd + '.' + mm + '.' + yyyy + '. ' + hh + ':' + min;
  }

  function getTodayYmd(nowDate) {
    var d = nowDate instanceof Date ? nowDate : new Date();
    var yyyy = d.getFullYear();
    var mm = String(d.getMonth() + 1).padStart(2, '0');
    var dd = String(d.getDate()).padStart(2, '0');
    return yyyy + '-' + mm + '-' + dd;
  }

  function addDaysYmd(days, nowDate) {
    var d = nowDate instanceof Date ? new Date(nowDate.getTime()) : new Date();
    d.setDate(d.getDate() + days);
    return getTodayYmd(d);
  }

  return {
    getProblemsForService: getProblemsForService,
    getSymptomsForContext: getSymptomsForContext,
    getLabelById: getLabelById,
    getProblemLabel: getProblemLabel,
    getSymptomLabels: getSymptomLabels,
    assessSafetyAndUrgency: assessSafetyAndUrgency,
    estimateInformativePrices: estimateInformativePrices,
    validateStep: validateStep,
    generateRequestId: generateRequestId,
    buildRequestRecord: buildRequestRecord,
    filterRequests: filterRequests,
    computeStats: computeStats,
    exportRequestsToCsv: exportRequestsToCsv,
    formatDateDisplay: formatDateDisplay,
    getTodayYmd: getTodayYmd,
    addDaysYmd: addDaysYmd
  };
});
