import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const DATA = require('./data.js');
const LOGIC = require('./logic.js');
const STORAGE = require('./storage.js');

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem(k) {
      return map.has(k) ? map.get(k) : null;
    },
    setItem(k, v) {
      map.set(k, String(v));
    },
    removeItem(k) {
      map.delete(k);
    }
  };
}

test('dynamic problems and symptoms adapt to service type', () => {
  const repairProblems = LOGIC.getProblemsForService('popravka');
  const installProblems = LOGIC.getProblemsForService('montaza');
  assert.ok(repairProblems.some((p) => p.id === 'ne_greje'));
  assert.ok(installProblems.some((p) => p.id === 'nova_ugradnja_kupatilo'));
  assert.ok(!installProblems.some((p) => p.id === 'ne_greje'));

  const noHeatSymptoms = LOGIC.getSymptomsForContext('popravka', 'ne_greje');
  const installSymptoms = LOGIC.getSymptomsForContext('montaza', 'nova_ugradnja_kupatilo');
  assert.ok(noHeatSymptoms.some((s) => s.id === 'iskace_osigurac'));
  assert.ok(installSymptoms.some((s) => s.id === 'kupljen_novi_bojler'));
});

test('safety assessment flags hazardous symptoms and never gives DIY electrical repair instructions', () => {
  const safe = LOGIC.assessSafetyAndUrgency({
    serviceType: 'popravka',
    problemId: 'ne_greje',
    symptoms: ['lampica_svetli_hladna']
  });
  assert.equal(safe.isDangerous, false);
  assert.equal(safe.urgency, 'visok');
  assert.equal(safe.warnings.length, 0);

  const dangerous = LOGIC.assessSafetyAndUrgency({
    serviceType: 'popravka',
    problemId: 'ne_greje',
    symptoms: ['iskace_osigurac', 'pecka_struja']
  });
  assert.equal(dangerous.isDangerous, true);
  assert.equal(dangerous.urgency, 'hitno');
  assert.ok(dangerous.warnings.length >= 2);
  assert.ok(dangerous.safetyAdvice.length >= 2);

  const combinedAdvice = dangerous.safetyAdvice.join(' ').toLowerCase();
  assert.ok(combinedAdvice.includes('ne pokušavajte samostalnu popravku'));
  assert.ok(!combinedAdvice.includes('skinite poklopac'));
  assert.ok(!combinedAdvice.includes('odvrnite grejač'));
});

test('informative pricing uses published site prices and includes non-binding disclaimer', () => {
  const noHeat = LOGIC.estimateInformativePrices({
    serviceType: 'popravka',
    problemId: 'ne_greje',
    symptoms: []
  });
  assert.ok(noHeat.items.some((i) => i.service.includes('Dijagnostika') && i.price.includes('BESPLATNO')));
  assert.ok(noHeat.items.some((i) => i.service.includes('grejača') && i.price === 'od 3.000 din.'));
  assert.ok(noHeat.items.some((i) => i.service.includes('termostata') && i.price === 'od 2.000 din.'));
  assert.ok(noHeat.disclaimer.toLowerCase().includes('informativne početne cene'));

  const install = LOGIC.estimateInformativePrices({
    serviceType: 'montaza',
    problemId: 'nova_ugradnja_kupatilo',
    symptoms: []
  });
  assert.ok(install.items.some((i) => i.service.includes('Montaža') && i.price === 'od 4.000 din.'));
});

test('step validation rejects empty required fields and accepts valid data', () => {
  assert.equal(LOGIC.validateStep(0, { city: '', serviceType: '' }).valid, false);
  assert.equal(LOGIC.validateStep(0, { city: 'Beograd', serviceType: 'popravka' }).valid, true);

  assert.equal(
    LOGIC.validateStep(1, { brand: 'Gorenje', capacity: '80 L', problemId: 'ne_greje', description: 'kratko' }).valid,
    false
  );
  assert.equal(
    LOGIC.validateStep(1, {
      brand: 'Gorenje',
      capacity: '80 L',
      problemId: 'ne_greje',
      description: 'Bojler ne greje vodu od jutros.'
    }).valid,
    true
  );

  assert.equal(LOGIC.validateStep(2, { preferredDate: '', preferredTime: '' }).valid, false);
  assert.equal(LOGIC.validateStep(2, { preferredDate: '2026-12-18', preferredTime: '08:00–11:00' }).valid, true);

  assert.equal(
    LOGIC.validateStep(3, { customerName: 'A', customerPhone: '123', customerAddress: 'BG' }).valid,
    false
  );
  assert.equal(
    LOGIC.validateStep(3, {
      customerName: 'Petar Petrović (Demo)',
      customerPhone: '064 000 1234',
      customerAddress: 'Vračar, Krunska bb (Demo)'
    }).valid,
    true
  );
});

test('unique request ID generation increments past existing IDs', () => {
  const id = LOGIC.generateRequestId(['SB-2026-1001', 'SB-2026-1006'], new Date('2026-12-17T10:00:00Z'));
  assert.equal(id, 'SB-2026-1007');
});

test('filtering, search, stats, and CSV export work accurately', () => {
  const seed = DATA.SEED_REQUESTS;
  const bgOnly = LOGIC.filterRequests(seed, { city: 'Beograd' });
  assert.ok(bgOnly.length >= 2);
  assert.ok(bgOnly.every((r) => r.city === 'Beograd'));

  const urgentOnly = LOGIC.filterRequests(seed, { urgency: 'hitno' });
  assert.ok(urgentOnly.length >= 2);
  assert.ok(urgentOnly.every((r) => r.urgency === 'hitno'));

  const searchRes = LOGIC.filterRequests(seed, { search: 'Metalac' });
  assert.equal(searchRes.length, 1);
  assert.equal(searchRes[0].id, 'SB-2026-1002');

  const stats = LOGIC.computeStats(seed);
  assert.equal(stats.total, seed.length);
  assert.equal(stats.novi + stats.zakazan + stats.u_toku + stats.zavrsen, seed.length);

  const csv = LOGIC.exportRequestsToCsv(seed);
  assert.ok(csv.startsWith('\uFEFF'));
  assert.ok(csv.includes('Broj prijave,Datum kreiranja'));
  assert.ok(csv.includes('SB-2026-1001'));
  assert.ok(csv.includes('Čačak'));
});

test('storage persists added and updated requests and supports reset', () => {
  const mem = createMemoryStorage();
  const initial = STORAGE.loadRequests(mem);
  assert.equal(initial.length, DATA.SEED_REQUESTS.length);

  const created = LOGIC.buildRequestRecord(
    {
      city: 'Beograd',
      serviceType: 'popravka',
      brand: 'Gorenje',
      capacity: '80 L',
      problemId: 'ne_greje',
      symptoms: ['lampica_svetli_hladna'],
      description: 'Bojler više ne greje vodu od sinoć.',
      preferredDate: '2026-12-18',
      preferredTime: '11:00–14:00',
      photoName: 'termostat-demo.jpg',
      photoNote: 'Simulirani prilog',
      customerName: 'Marko Demo',
      customerPhone: '064 000 5555',
      customerAddress: 'Voždovac, Ustanička bb (Demo)'
    },
    initial.map((r) => r.id),
    new Date('2026-12-17T12:00:00Z')
  );

  STORAGE.addRequest(created, mem);
  const afterAdd = STORAGE.loadRequests(mem);
  assert.equal(afterAdd.length, DATA.SEED_REQUESTS.length + 1);
  assert.equal(afterAdd[0].id, created.id);

  STORAGE.updateRequest(
    created.id,
    { status: 'zakazan', technicianId: 'tech-bg-1', technicianName: 'Dragan Petrović', internalNotes: 'Poneti grejač.' },
    mem
  );
  const afterUpdate = STORAGE.loadRequests(mem);
  assert.equal(afterUpdate[0].status, 'zakazan');
  assert.equal(afterUpdate[0].technicianName, 'Dragan Petrović');
  assert.equal(afterUpdate[0].internalNotes, 'Poneti grejač.');

  STORAGE.resetDemoData(mem);
  const afterReset = STORAGE.loadRequests(mem);
  assert.equal(afterReset.length, DATA.SEED_REQUESTS.length);
});
