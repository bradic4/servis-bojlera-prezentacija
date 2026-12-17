(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.ServisBojleraData = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const CITIES = [
    { id: 'Beograd', label: 'Beograd' },
    { id: 'Novi Sad', label: 'Novi Sad' },
    { id: 'Niš', label: 'Niš' },
    { id: 'Kragujevac', label: 'Kragujevac' },
    { id: 'Čačak', label: 'Čačak' }
  ];

  const SERVICE_TYPES = [
    {
      id: 'popravka',
      label: 'Popravka bojlera',
      shortLabel: 'Popravka',
      description: 'Otklanjanje kvara (grejač, termostat, curenje, instalacije, ventil).'
    },
    {
      id: 'montaza',
      label: 'Montaža (ugradnja) bojlera',
      shortLabel: 'Montaža',
      description: 'Postavljanje novog akumulacionog, kuhinjskog ili protočnog bojlera.'
    },
    {
      id: 'odrzavanje',
      label: 'Redovan servis i čišćenje kamenca',
      shortLabel: 'Održavanje',
      description: 'Godišnje održavanje, čišćenje kamenca i provera bezbednosti.'
    },
    {
      id: 'zamena',
      label: 'Zamena starog bojlera novim',
      shortLabel: 'Zamena',
      description: 'Demontaža dotrajalog bojlera i ugradnja novog uređaja.'
    }
  ];

  const BRANDS = [
    'Gorenje',
    'Metalac',
    'Termorad',
    'Elit Inox',
    'Bosch',
    'DOM Pančevo',
    'Platinum',
    'Ariston',
    'Končar',
    'Elmac',
    'Magnohrom',
    'Leov',
    'Drugi proizvođač / Ne znam'
  ];

  const CAPACITIES = [
    '5–10 L (kuhinjski)',
    '30 L',
    '50 L',
    '80 L',
    '100 L ili više',
    'Protočni bojler',
    'Nisam siguran/na'
  ];

  const TIME_SLOTS = [
    { id: '08:00–11:00', label: '08:00–11:00 (Jutarnji)' },
    { id: '11:00–14:00', label: '11:00–14:00 (Prepodne)' },
    { id: '14:00–17:00', label: '14:00–17:00 (Popodne)' },
    { id: '17:00–20:00', label: '17:00–20:00 (Večernji)' },
    { id: 'Po dogovoru (što pre)', label: 'Po dogovoru / što pre' }
  ];

  // Published informative starting prices from index.html ("Cenovnik usluga servisa bojlera")
  const PUBLISHED_PRICES = {
    dijagnostika: {
      service: 'Dijagnostika kvara (besplatno uz popravku)',
      price: 'BESPLATNO uz popravku'
    },
    grejac: {
      service: 'Zamena grejača bojlera',
      price: 'od 3.000 din.'
    },
    montaza: {
      service: 'Montaža bojlera (ugradnja)',
      price: 'od 4.000 din.'
    },
    termostat: {
      service: 'Zamena termostata na bojleru',
      price: 'od 2.000 din.'
    },
    kamenac: {
      service: 'Čišćenje kamenca iz bojlera',
      price: 'od 3.000 din.'
    },
    flansna: {
      service: 'Zamena flanšne bojlera',
      price: 'od 2.000 din.'
    },
    creva: {
      service: 'Zamena brinoks creva bojlera',
      price: 'od 1.800 din.'
    },
    ventil: {
      service: 'Zamena sigurnosnog ventila',
      price: 'od 2.000 din.'
    },
    godisnji_servis: {
      service: 'Redovan godišnji servis bojlera',
      price: 'od 3.000 din.'
    }
  };

  // Problem categories tailored per service type
  const PROBLEMS_BY_SERVICE = {
    popravka: [
      { id: 'ne_greje', label: 'Bojler ne greje vodu ili greje slabo' },
      { id: 'curi_voda', label: 'Bojler curi ili kaplje voda' },
      { id: 'pregrevanje', label: 'Voda se pregreva ili ključa u bojleru' },
      { id: 'struja_osigurac', label: 'Iskače osigurač / problem sa strujom' },
      { id: 'zvuci_kamenac', label: 'Pucketanje, šištanje ili brzo nestaje topla voda' },
      { id: 'drugo_popravka', label: 'Drugi kvar na bojleru' }
    ],
    montaza: [
      { id: 'nova_ugradnja_kupatilo', label: 'Ugradnja novog bojlera u kupatilu' },
      { id: 'nova_ugradnja_kuhinja', label: 'Ugradnja kuhinjskog bojlera (iznad/ispod sudopere)' },
      { id: 'ugradnja_protocni', label: 'Ugradnja protočnog bojlera' },
      { id: 'horizontalna_montaza', label: 'Horizontalna montaža bojlera' }
    ],
    odrzavanje: [
      { id: 'ciscenje_kamenca', label: 'Čišćenje kamenca iz kazana bojlera' },
      { id: 'redovan_godisnji', label: 'Redovan godišnji preventivni servis' },
      { id: 'provera_ventila_creva', label: 'Preventivna provera sigurnosnog ventila i creva' }
    ],
    zamena: [
      { id: 'zamena_procureo', label: 'Stari bojler je procureo – potrebna zamena' },
      { id: 'zamena_dotrajao', label: 'Stari bojler je dotrajao – skidanje i postavljanje novog' },
      { id: 'zamena_sa_nabavkom', label: 'Potreban savet/nabavka i montaža novog bojlera' }
    ]
  };

  // Symptoms with safety severity metadata
  const SYMPTOMS = [
    // Heating / general symptoms
    {
      id: 'lampica_ne_svetli',
      label: 'Indikatorska lampica na bojleru ne svetli',
      services: ['popravka'],
      problems: ['ne_greje', 'struja_osigurac', 'drugo_popravka'],
      dangerous: false
    },
    {
      id: 'lampica_svetli_hladna',
      label: 'Lampica svetli, ali je voda hladna ili mlaka',
      services: ['popravka'],
      problems: ['ne_greje', 'zvuci_kamenac', 'drugo_popravka'],
      dangerous: false
    },
    {
      id: 'sporo_grejanje',
      label: 'Voda se zagreva znatno sporije nego ranije',
      services: ['popravka', 'odrzavanje'],
      problems: ['ne_greje', 'zvuci_kamenac', 'ciscenje_kamenca', 'redovan_godisnji'],
      dangerous: false
    },
    {
      id: 'pucketanje_sistanje',
      label: 'Čuje se pucketanje, šištanje ili lupanje u kazanu',
      services: ['popravka', 'odrzavanje'],
      problems: ['ne_greje', 'pregrevanje', 'zvuci_kamenac', 'ciscenje_kamenca', 'redovan_godisnji'],
      dangerous: false
    },
    {
      id: 'kaplje_sigurnosni',
      label: 'Kaplje voda sa sigurnosnog ventila',
      services: ['popravka', 'odrzavanje'],
      problems: ['curi_voda', 'pregrevanje', 'provera_ventila_creva', 'drugo_popravka'],
      dangerous: false
    },
    {
      id: 'vlaze_creva',
      label: 'Vlaže ili su oštećena brinoks creva',
      services: ['popravka', 'odrzavanje'],
      problems: ['curi_voda', 'provera_ventila_creva', 'drugo_popravka'],
      dangerous: false
    },
    {
      id: 'curi_donji_poklopac',
      label: 'Voda curi iz donjeg poklopca ili oko flanšne',
      services: ['popravka', 'zamena'],
      problems: ['curi_voda', 'zamena_procureo', 'drugo_popravka'],
      dangerous: true,
      dangerReason: 'Voda u blizini donjeg poklopca može doći u kontakt sa električnim instalacijama bojlera.'
    },
    {
      id: 'jako_curenje',
      label: 'Jako curenje vode (mlaz iz kazana ili creva)',
      services: ['popravka', 'zamena'],
      problems: ['curi_voda', 'zamena_procureo', 'drugo_popravka'],
      dangerous: true,
      dangerReason: 'Pojačano curenje može izazvati materijalnu štetu i električni rizik u kupatilu.'
    },
    {
      id: 'kljuca_voda',
      label: 'Voda ključa, izlazi para ili se kazaljka naglo penje do maksimuma',
      services: ['popravka'],
      problems: ['pregrevanje', 'ne_greje', 'zvuci_kamenac', 'drugo_popravka'],
      dangerous: true,
      dangerReason: 'Pregrevanje i ključanje vode u bojleru predstavljaju ozbiljan bezbednosni rizik usled visokog pritiska.'
    },
    {
      id: 'iskace_osigurac',
      label: 'Iskače osigurač ili FID sklopka kada se uključi bojler',
      services: ['popravka'],
      problems: ['ne_greje', 'struja_osigurac', 'curi_voda', 'drugo_popravka'],
      dangerous: true,
      dangerReason: 'Iskakanje osigurača ili FID sklopke ukazuje na mogući kratak spoj ili probijanje izolacije grejača/instalacije.'
    },
    {
      id: 'pecka_struja',
      label: 'Oseća se peckanje struje pri dodiru vode ili slavine',
      services: ['popravka', 'zamena'],
      problems: ['struja_osigurac', 'ne_greje', 'curi_voda', 'drugo_popravka', 'zamena_procureo'],
      dangerous: true,
      dangerReason: 'Prisustvo napona na vodi ili slavinama je neposredna opasnost od strujnog udara.'
    },
    {
      id: 'miris_paljevine',
      label: 'Oseća se miris paljevine, topljene plastike ili se vidi dim',
      services: ['popravka', 'zamena'],
      problems: ['struja_osigurac', 'pregrevanje', 'ne_greje', 'drugo_popravka'],
      dangerous: true,
      dangerReason: 'Miris paljevine ili dim ukazuju na oštećenje električnih vodova ili termičko opterećenje instalacije.'
    },
    // Installation / replacement / maintenance specific context options
    {
      id: 'zid_nosivost',
      label: 'Zid je od gipsa, siporeksa ili nije sigurno da li postoje tiplovi',
      services: ['montaza', 'zamena'],
      problems: ['nova_ugradnja_kupatilo', 'nova_ugradnja_kuhinja', 'horizontalna_montaza', 'zamena_procureo', 'zamena_dotrajao', 'zamena_sa_nabavkom'],
      dangerous: false
    },
    {
      id: 'potrebna_demontaza',
      label: 'Potrebno je prvo skinuti i isprazniti stari bojler',
      services: ['montaza', 'zamena'],
      problems: ['nova_ugradnja_kupatilo', 'nova_ugradnja_kuhinja', 'ugradnja_protocni', 'horizontalna_montaza', 'zamena_procureo', 'zamena_dotrajao', 'zamena_sa_nabavkom'],
      dangerous: false
    },
    {
      id: 'kupljen_novi_bojler',
      label: 'Novi bojler je već kupljen i nalazi se na adresi',
      services: ['montaza', 'zamena'],
      problems: ['nova_ugradnja_kupatilo', 'nova_ugradnja_kuhinja', 'ugradnja_protocni', 'horizontalna_montaza', 'zamena_procureo', 'zamena_dotrajao'],
      dangerous: false
    },
    {
      id: 'vise_od_godine_servis',
      label: 'Prošlo je više od 12 meseci od poslednjeg čišćenja kamenca',
      services: ['odrzavanje', 'popravka'],
      problems: ['ciscenje_kamenca', 'redovan_godisnji', 'ne_greje', 'zvuci_kamenac'],
      dangerous: false
    },
    {
      id: 'veci_racun_struja',
      label: 'Primetno je povećana potrošnja električne energije',
      services: ['odrzavanje', 'popravka'],
      problems: ['ciscenje_kamenca', 'redovan_godisnji', 'zvuci_kamenac', 'ne_greje'],
      dangerous: false
    }
  ];

  const SIMULATED_PHOTOS = [
    { id: 'none', label: 'Bez fotografije', fileName: '', note: '' },
    {
      id: 'bojler-dno',
      label: 'Simulirana fotografija: Donji poklopac i priključci (bojler-prikljucci-primer.jpg)',
      fileName: 'bojler-prikljucci-primer.jpg',
      note: 'Simulirani prilog – prikaz donjeg poklopca i brinoks creva (245 KB)'
    },
    {
      id: 'termostat-lampica',
      label: 'Simulirana fotografija: Termostat i indikatorska lampica (termostat-primer.jpg)',
      fileName: 'termostat-primer.jpg',
      note: 'Simulirani prilog – prikaz prednje maske i skale temperature (198 KB)'
    },
    {
      id: 'sigurnosni-ventil',
      label: 'Simulirana fotografija: Sigurnosni ventil i cev (ventil-primer.jpg)',
      fileName: 'ventil-primer.jpg',
      note: 'Simulirani prilog – prikaz sigurnosnog ventila i dovodne cevi (312 KB)'
    }
  ];

  const TECHNICIANS = [
    { id: 'tech-bg-1', name: 'Dragan Petrović', city: 'Beograd', role: 'Električar / serviser bojlera' },
    { id: 'tech-bg-2', name: 'Nikola Jovanović', city: 'Beograd', role: 'Vodoinstalater / monter' },
    { id: 'tech-ns-1', name: 'Milan Đorđević', city: 'Novi Sad', role: 'Serviser bojlera' },
    { id: 'tech-ni-1', name: 'Stefan Stanković', city: 'Niš', role: 'Električar / serviser' },
    { id: 'tech-kg-1', name: 'Marko Ilić', city: 'Kragujevac', role: 'Serviser i monter bojlera' },
    { id: 'tech-ca-1', name: 'Dejan Nikolić', city: 'Čačak', role: 'Serviser bojlera' }
  ];

  const STATUS_OPTIONS = [
    { id: 'novi', label: 'Novi zahtev' },
    { id: 'zakazan', label: 'Zakazano' },
    { id: 'u_toku', label: 'U toku' },
    { id: 'zavrsen', label: 'Završeno' }
  ];

  const URGENCY_OPTIONS = [
    { id: 'hitno', label: 'Hitno (bezbednosni rizik)' },
    { id: 'visok', label: 'Visok prioritet' },
    { id: 'standardan', label: 'Standardno' }
  ];

  const SEED_REQUESTS = [
    {
      id: 'SB-2026-1001',
      createdAt: '2026-12-17T07:15:00.000Z',
      city: 'Beograd',
      serviceType: 'popravka',
      brand: 'Gorenje',
      capacity: '80 L',
      problemId: 'pregrevanje',
      symptoms: ['kljuca_voda', 'pucketanje_sistanje'],
      description: 'Od jutros se čuje jako ključanje iz bojlera u kupatilu, kazaljka je otišla skroz u crveno. Isključili smo bojler na prekidaču izvan kupatila.',
      preferredDate: '2026-12-17',
      preferredTime: '08:00–11:00',
      photoName: 'termostat-primer.jpg',
      photoNote: 'Simulirani prilog – prikaz prednje maske i skale temperature (198 KB)',
      customerName: 'Jelena Marković (Primer)',
      customerPhone: '064 000 1122',
      customerAddress: 'Vračar, Krunska bb (Primer)',
      urgency: 'hitno',
      isDangerous: true,
      safetyWarnings: [
        'Pregrevanje i ključanje vode u bojleru predstavljaju ozbiljan bezbednosni rizik usled visokog pritiska.'
      ],
      informativePrices: [
        { service: 'Dijagnostika kvara (besplatno uz popravku)', price: 'BESPLATNO uz popravku' },
        { service: 'Zamena termostata na bojleru', price: 'od 2.000 din.' }
      ],
      status: 'novi',
      technicianId: '',
      technicianName: '',
      internalNotes: 'Klijent isključio prekidač. Prioritet za jutarnji izlazak na Vračaru.'
    },
    {
      id: 'SB-2026-1002',
      createdAt: '2026-12-17T08:05:00.000Z',
      city: 'Novi Sad',
      serviceType: 'popravka',
      brand: 'Metalac',
      capacity: '80 L',
      problemId: 'ne_greje',
      symptoms: ['lampica_svetli_hladna', 'sporo_grejanje'],
      description: 'Bojler stoji uključen celu noć, lampica radi ali je voda potpuno hladna. Star je oko 4 godine.',
      preferredDate: '2026-12-17',
      preferredTime: '14:00–17:00',
      photoName: '',
      photoNote: '',
      customerName: 'Nemanja Kovačević (Primer)',
      customerPhone: '063 000 3344',
      customerAddress: 'Liman 3, Narodnog fronta bb (Primer)',
      urgency: 'visok',
      isDangerous: false,
      safetyWarnings: [],
      informativePrices: [
        { service: 'Dijagnostika kvara (besplatno uz popravku)', price: 'BESPLATNO uz popravku' },
        { service: 'Zamena grejača bojlera', price: 'od 3.000 din.' },
        { service: 'Zamena termostata na bojleru', price: 'od 2.000 din.' }
      ],
      status: 'zakazan',
      technicianId: 'tech-ns-1',
      technicianName: 'Milan Đorđević',
      internalNotes: 'Poneti standardni grejač 2kW i dihtung flanšne za Metalac 80L.'
    },
    {
      id: 'SB-2026-1003',
      createdAt: '2026-12-16T15:40:00.000Z',
      city: 'Niš',
      serviceType: 'odrzavanje',
      brand: 'Elit Inox',
      capacity: '80 L',
      problemId: 'ciscenje_kamenca',
      symptoms: ['pucketanje_sistanje', 'vise_od_godine_servis', 'veci_racun_struja'],
      description: 'Prošlo je skoro dve godine od poslednjeg servisa. Bojler pucketa kada greje i čini se da troši više struje.',
      preferredDate: '2026-12-18',
      preferredTime: '11:00–14:00',
      photoName: '',
      photoNote: '',
      customerName: 'Ivana Savić (Primer)',
      customerPhone: '065 000 5566',
      customerAddress: 'Medijana, Bulevar Nemanjića bb (Primer)',
      urgency: 'standardan',
      isDangerous: false,
      safetyWarnings: [],
      informativePrices: [
        { service: 'Čišćenje kamenca iz bojlera', price: 'od 3.000 din.' },
        { service: 'Redovan godišnji servis bojlera', price: 'od 3.000 din.' }
      ],
      status: 'u_toku',
      technicianId: 'tech-ni-1',
      technicianName: 'Stefan Stanković',
      internalNotes: 'Majstor na adresi, u toku pražnjenje kazana i čišćenje kamenca.'
    },
    {
      id: 'SB-2026-1004',
      createdAt: '2026-12-16T10:20:00.000Z',
      city: 'Kragujevac',
      serviceType: 'montaza',
      brand: 'Termorad',
      capacity: '50 L',
      problemId: 'nova_ugradnja_kupatilo',
      symptoms: ['kupljen_novi_bojler'],
      description: 'Kupili smo novi Termorad 50L sa prohromskim kazanom, potrebna montaža u renoviranom kupatilu i priključenje novih creva.',
      preferredDate: '2026-12-18',
      preferredTime: '08:00–11:00',
      photoName: '',
      photoNote: '',
      customerName: 'Miloš Ristić (Primer)',
      customerPhone: '061 000 7788',
      customerAddress: 'Aerodrom, Atinska bb (Primer)',
      urgency: 'standardan',
      isDangerous: false,
      safetyWarnings: [],
      informativePrices: [
        { service: 'Montaža bojlera (ugradnja)', price: 'od 4.000 din.' },
        { service: 'Zamena brinoks creva bojlera', price: 'od 1.800 din.' }
      ],
      status: 'zakazan',
      technicianId: 'tech-kg-1',
      technicianName: 'Marko Ilić',
      internalNotes: 'Potvrđen dolazak za sutra u 09:00. Zid je od pune cigle.'
    },
    {
      id: 'SB-2026-1005',
      createdAt: '2026-12-15T13:10:00.000Z',
      city: 'Čačak',
      serviceType: 'zamena',
      brand: 'DOM Pančevo',
      capacity: '80 L',
      problemId: 'zamena_procureo',
      symptoms: ['curi_donji_poklopac', 'potrebna_demontaza', 'kupljen_novi_bojler'],
      description: 'Stari kazan je procurio odozdo, zatvorili smo ventil i isključili struju. Imamo spreman novi Elit Inox 80L za montažu.',
      preferredDate: '2026-12-16',
      preferredTime: '11:00–14:00',
      photoName: 'bojler-prikljucci-primer.jpg',
      photoNote: 'Simulirani prilog – prikaz donjeg poklopca i brinoks creva (245 KB)',
      customerName: 'Zorica Pavlović (Primer)',
      customerPhone: '062 000 9900',
      customerAddress: 'Ljubić, Balkanska bb (Primer)',
      urgency: 'hitno',
      isDangerous: true,
      safetyWarnings: [
        'Voda u blizini donjeg poklopca može doći u kontakt sa električnim instalacijama bojlera.'
      ],
      informativePrices: [
        { service: 'Montaža bojlera (ugradnja)', price: 'od 4.000 din.' },
        { service: 'Zamena sigurnosnog ventila', price: 'od 2.000 din.' }
      ],
      status: 'zavrsen',
      technicianId: 'tech-ca-1',
      technicianName: 'Dejan Nikolić',
      internalNotes: 'Skinut stari bojler, ugrađen novi Elit Inox 80L sa novim sigurnosnim ventilom. Provereno pod pritiskom, izdata garancija.'
    },
    {
      id: 'SB-2026-1006',
      createdAt: '2026-12-16T18:30:00.000Z',
      city: 'Beograd',
      serviceType: 'popravka',
      brand: 'Bosch',
      capacity: '5–10 L (kuhinjski)',
      problemId: 'curi_voda',
      symptoms: ['kaplje_sigurnosni', 'vlaze_creva'],
      description: 'Ispod sudopere kaplje voda iz kuhinjskog bojlera, čini se da popušta sigurnosni ventil ili jedno brinoks crevo.',
      preferredDate: '2026-12-17',
      preferredTime: '17:00–20:00',
      photoName: 'ventil-primer.jpg',
      photoNote: 'Simulirani prilog – prikaz sigurnosnog ventila i dovodne cevi (312 KB)',
      customerName: 'Aleksandar Simić (Primer)',
      customerPhone: '060 000 4411',
      customerAddress: 'Novi Beograd, Blok 45, Jurija Gagarina bb (Primer)',
      urgency: 'standardan',
      isDangerous: false,
      safetyWarnings: [],
      informativePrices: [
        { service: 'Dijagnostika kvara (besplatno uz popravku)', price: 'BESPLATNO uz popravku' },
        { service: 'Zamena sigurnosnog ventila', price: 'od 2.000 din.' },
        { service: 'Zamena brinoks creva bojlera', price: 'od 1.800 din.' }
      ],
      status: 'novi',
      technicianId: '',
      technicianName: '',
      internalNotes: ''
    }
  ];

  return {
    CITIES: CITIES,
    SERVICE_TYPES: SERVICE_TYPES,
    BRANDS: BRANDS,
    CAPACITIES: CAPACITIES,
    TIME_SLOTS: TIME_SLOTS,
    PUBLISHED_PRICES: PUBLISHED_PRICES,
    PROBLEMS_BY_SERVICE: PROBLEMS_BY_SERVICE,
    SYMPTOMS: SYMPTOMS,
    SIMULATED_PHOTOS: SIMULATED_PHOTOS,
    TECHNICIANS: TECHNICIANS,
    STATUS_OPTIONS: STATUS_OPTIONS,
    URGENCY_OPTIONS: URGENCY_OPTIONS,
    SEED_REQUESTS: SEED_REQUESTS
  };
});
