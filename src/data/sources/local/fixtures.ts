import type { Announcement, Book, Kalam, RabbaniEvent, ShijraDocument } from '@/data/models';
import { bundled } from '@/data/models';

/**
 * Bundled dummy content.
 *
 * This is the ONLY place in the app where content is hard-coded. It exists so the
 * whole product can be built, demoed and tested before the backend exists. When the
 * backend lands, `HttpDataSource` replaces `LocalDataSource` in `src/data/container.ts`
 * and this file is deleted — no screen, hook or component changes.
 *
 * Dates are generated relative to "now" so the upcoming/past split is always
 * meaningful, whenever the app happens to be opened.
 */

/** Injectable clock so tests can pin "now" and assert on the upcoming/past split. */
export type Clock = () => Date;

const atOffset = (now: Date, days: number, hour: number, minute: number): string => {
  const date = new Date(now);
  date.setDate(date.getDate() + days);
  date.setHours(hour, minute, 0, 0);
  return date.toISOString();
};

const hoursLater = (iso: string, hours: number): string =>
  new Date(new Date(iso).getTime() + hours * 60 * 60 * 1000).toISOString();

export function buildEvents(now: Date = new Date()): RabbaniEvent[] {
  const halqa = atOffset(now, 1, 20, 30);
  const mehfil = atOffset(now, 4, 19, 0);
  const urs = atOffset(now, 7, 17, 0);
  const bayanAhmedabad = atOffset(now, 11, 21, 0);
  const zikr = atOffset(now, 16, 20, 0);
  const jumma = atOffset(now, -3, 13, 30);
  const pastMehfil = atOffset(now, -10, 19, 30);
  const pastHalqa = atOffset(now, -17, 20, 30);

  return [
    {
      id: 'evt-halqa-surat',
      title: 'Halqa Sharif',
      category: 'halqa',
      speakerDetails: 'Maulana Abdul Qadir — Muqarrir',
      venue: { name: 'Masjid-e-Rabbani', city: 'Surat' },
      startsAt: halqa,
      endsAt: hoursLater(halqa, 2),
      description:
        'The weekly Halqa Sharif with bayan, zikr and collective dua. Muridee and guests are welcome; please arrive ten minutes before the bayan begins.',
      links: [
        {
          kind: 'maps',
          label: 'Open in Google Maps',
          url: 'https://maps.google.com/?q=Masjid-e-Rabbani,+Surat',
        },
      ],
    },
    {
      id: 'evt-mehfil-ahmedabad',
      title: 'Mehfil-e-Naat',
      category: 'mehfil',
      speakerDetails: 'Qari Ilyas Rabbani — Muqarrir',
      venue: { name: 'Rabbani Markaz', city: 'Ahmedabad' },
      startsAt: mehfil,
      endsAt: hoursLater(mehfil, 3),
      description:
        'An evening of naat and kalam in the presence of the Shaikh, followed by langar for all attendees.',
      links: [
        {
          kind: 'maps',
          label: 'Open in Google Maps',
          url: 'https://maps.google.com/?q=Rabbani+Markaz,+Ahmedabad',
        },
        {
          kind: 'youtube',
          label: 'Watch live on YouTube',
          url: 'https://www.youtube.com/@rabbaniactivities',
        },
      ],
    },
    {
      id: 'evt-urs-bharuch',
      title: 'Urs Mubarak',
      category: 'urs',
      speakerDetails: 'Shaikh Sayyed Rabbani — Muqarrir',
      venue: { name: 'Dargah Sharif', city: 'Bharuch' },
      startsAt: urs,
      endsAt: hoursLater(urs, 6),
      description:
        'Annual Urs Mubarak with Quran khwani through the afternoon, bayan at Maghrib and langar afterwards. Volunteers for langar and parking may register at the markaz office.',
      links: [
        {
          kind: 'maps',
          label: 'Open in Google Maps',
          url: 'https://maps.google.com/?q=Dargah+Sharif,+Bharuch',
        },
      ],
      // The annual Urs is the calendar's biggest occasion — styling-only, no label.
      highlighted: true,
    },
    {
      id: 'evt-bayan-ahmedabad',
      title: 'Bayan-e-Tasawwuf',
      category: 'bayan',
      speakerDetails: 'Maulana Abdul Qadir — Muqarrir',
      venue: { name: 'Jamia Masjid', city: 'Vadodara' },
      startsAt: bayanAhmedabad,
      endsAt: hoursLater(bayanAhmedabad, 2),
      description:
        'A bayan on the adab of the Silsila and the manners of the seeker, followed by questions.',
      links: [],
    },
    {
      id: 'evt-zikr-navsari',
      title: 'Mehfil-e-Zikr',
      category: 'program',
      speakerDetails: 'Qari Ilyas Rabbani — Muqarrir',
      venue: { name: 'Rabbani Markaz', city: 'Navsari' },
      startsAt: zikr,
      endsAt: hoursLater(zikr, 2),
      description:
        'Collective zikr followed by salaam. Separate arrangements for elders and for children have been made near the main hall.',
      links: [],
    },
    {
      id: 'evt-jumma-surat',
      title: 'Jumma Bayan',
      category: 'bayan',
      speakerDetails: 'Maulana Abdul Qadir — Muqarrir',
      venue: { name: 'Masjid-e-Rabbani', city: 'Surat' },
      startsAt: jumma,
      endsAt: hoursLater(jumma, 1),
      description: 'Recorded bayan on the adab of the Silsila, available to watch on YouTube.',
      links: [
        {
          kind: 'youtube',
          label: 'Watch on YouTube',
          url: 'https://www.youtube.com/@rabbaniactivities',
        },
      ],
    },
    {
      id: 'evt-mehfil-past',
      title: 'Mehfil-e-Milad',
      category: 'mehfil',
      speakerDetails: 'Shaikh Sayyed Rabbani — Muqarrir',
      venue: { name: 'Rabbani Markaz', city: 'Ahmedabad' },
      startsAt: pastMehfil,
      endsAt: hoursLater(pastMehfil, 3),
      description: 'Mehfil-e-Milad with naat, bayan and langar.',
      links: [
        {
          kind: 'youtube',
          label: 'Watch on YouTube',
          url: 'https://www.youtube.com/@rabbaniactivities',
        },
      ],
    },
    {
      id: 'evt-halqa-past',
      title: 'Halqa Sharif',
      category: 'halqa',
      speakerDetails: 'Maulana Abdul Qadir — Muqarrir',
      venue: { name: 'Masjid-e-Rabbani', city: 'Surat' },
      startsAt: pastHalqa,
      endsAt: hoursLater(pastHalqa, 2),
      description: 'The weekly Halqa Sharif with bayan, zikr and collective dua.',
      links: [],
    },
  ];
}

/**
 * `require` returns an opaque numeric asset id that expo-asset resolves at runtime.
 *
 * Most Kalam ship as a typeset/calligraphy PDF rather than a transcription, so a
 * rendition normally carries `pdf`, not `lyrics`. There is no real Kalam PDF asset
 * bundled yet — these reuse the bundled Shijra PDFs as a placeholder, the same way
 * the Shijra PDFs themselves are placeholders (see the README's "Before release"
 * checklist), purely so the PDF reading experience is demonstrable end to end.
 */
const KALAM_PDF_PLACEHOLDER = bundled(require('@assets/pdf/shijra-ur.pdf') as number);

export const KALAM: readonly Kalam[] = [
  {
    id: 'klm-ya-nabi',
    title: 'Ya Nabi Salam Alaika',
    author: 'Imam al-Busiri',
    tags: ['salaam', 'naat'],
    renditions: [
      {
        language: 'ur-Latn',
        lyrics:
          'Ya Nabi salam alaika\nYa Rasool salam alaika\n\nYa Habib salam alaika\nSalawatullah alaika\n\nAsh-hadu anna la ilaha illallah\nWa ash-hadu anna Muhammadur Rasulullah',
      },
      // Urdu ships as a typeset PDF sheet only, like most real Kalam — no lyrics
      // transcription, so the reader shows the PDF directly with no Text/PDF toggle.
      { language: 'ur', pdf: KALAM_PDF_PLACEHOLDER },
      {
        language: 'gu',
        lyrics:
          'યા નબી સલામ અલૈક\nયા રસૂલ સલામ અલૈક\n\nયા હબીબ સલામ અલૈક\nસલવાતુલ્લાહ અલૈક\n\nઅશ્હદુ અન્ ના લા ઇલાહ ઇલ્લલ્લાહ\nવ અશ્હદુ અન્ ના મુહમ્મદુર્ રસૂલુલ્લાહ',
      },
      {
        language: 'hi',
        lyrics:
          'या नबी सलाम अलैक\nया रसूल सलाम अलैक\n\nया हबीब सलाम अलैक\nसलवातुल्लाह अलैक\n\nअश्हदु अन् ना ला इलाह इल्लल्लाह\nव अश्हदु अन् ना मुहम्मदुर् रसूलुल्लाह',
      },
    ],
  },
  {
    id: 'klm-balaghal-ula',
    title: 'Balaghal Ula Bi Kamalihi',
    author: 'Shaikh Saadi',
    tags: ['qasida'],
    renditions: [
      {
        language: 'ur-Latn',
        lyrics:
          'Balaghal ula bi kamalihi\nKashafad duja bi jamalihi\n\nHasunat jami‘u khisalihi\nSallu alaihi wa aalihi',
      },
      { language: 'ur', pdf: KALAM_PDF_PLACEHOLDER },
      {
        language: 'gu',
        lyrics:
          'બલગલ ઉલા બિ કમાલિહી\nકશફદ્ દુજા બિ જમાલિહી\n\nહસુનત જમીઉ ખિસાલિહી\nસલ્લૂ અલૈહિ વ આલિહી',
      },
      {
        language: 'hi',
        lyrics:
          'बलगल उला बि कमालिही\nकशफद् दुजा बि जमालिही\n\nहसुनत जमीउ ख़िसालिही\nसल्लू अलैहि व आलिही',
      },
    ],
  },
  {
    id: 'klm-mustafa-jaan',
    title: 'Mustafa Jaan-e-Rahmat',
    author: 'Imam Ahmed Raza',
    tags: ['salaam'],
    renditions: [
      {
        language: 'ur-Latn',
        lyrics:
          'Mustafa jaan-e-rahmat pe lakhon salam\nShama-e-bazm-e-hidayat pe lakhon salam\n\nUs sukhan-e-shirin par lakhon salam\nUs jamal-e-munawwar pe lakhon salam',
      },
      {
        language: 'ur',
        lyrics:
          'مصطفٰی جانِ رحمت پہ لاکھوں سلام\nشمعِ بزمِ ہدایت پہ لاکھوں سلام\n\nاس سخنِ شیریں پر لاکھوں سلام\nاس جمالِ منور پہ لاکھوں سلام',
      },
      {
        language: 'hi',
        lyrics: 'मुस्तफ़ा जान-ए-रहमत पे लाखों सलाम\nशमा-ए-बज़्म-ए-हिदायत पे लाखों सलाम',
      },
    ],
  },
  {
    id: 'klm-sarkar-ka-madina',
    title: 'Sarkar Ka Madina',
    author: 'Hafeez Taib',
    tags: ['naat'],
    renditions: [
      {
        language: 'ur-Latn',
        lyrics: 'Sarkar ka Madina, mehboob ka Madina\nDil chahta hai jaaun, dekhun wo sabz gumbad',
      },
      {
        language: 'ur',
        lyrics: 'سرکار کا مدینہ، محبوب کا مدینہ\nدل چاہتا ہے جاؤں، دیکھوں وہ سبز گنبد',
      },
      {
        language: 'gu',
        lyrics: 'સરકાર કા મદીના, મહબૂબ કા મદીના\nદિલ ચાહતા હૈ જાઉં, દેખૂં વો સબ્ઝ ગુંબદ',
      },
    ],
  },
  {
    id: 'klm-ay-sabaa',
    title: 'Ay Sabaa Manzil-e-Jaanaan',
    author: 'Traditional',
    tags: ['kalam'],
    renditions: [
      {
        language: 'ur-Latn',
        lyrics:
          'Ay sabaa manzil-e-jaanaan se guzar hoke chalein\nUn ke kooche ki hawaon se sanwar hoke chalein',
      },
      {
        language: 'ur',
        lyrics: 'اے صبا منزلِ جاناں سے گزر ہو کے چلیں\nان کے کوچے کی ہواؤں سے سنور ہو کے چلیں',
      },
    ],
  },
  {
    id: 'klm-hasbi-rabbi',
    title: 'Hasbi Rabbi Jallallah',
    author: 'Traditional',
    tags: ['zikr'],
    renditions: [
      {
        language: 'ur-Latn',
        lyrics:
          'Hasbi Rabbi jallallah\nMa fi qalbi ghairullah\n\nNoor Muhammad sallallah\nLa ilaha illallah',
      },
      {
        language: 'ur',
        lyrics: 'حسبی ربی جل اللہ\nما فی قلبی غیر اللہ\n\nنور محمد صلی اللہ\nلا الہ الا اللہ',
      },
      {
        language: 'gu',
        lyrics: 'હસ્બી રબ્બી જલ્લલ્લાહ\nમા ફી કલ્બી ગૈરુલ્લાહ',
      },
      {
        language: 'hi',
        lyrics: 'हस्बी रब्बी जल्लल्लाह\nमा फ़ी क़ल्बी ग़ैरुल्लाह',
      },
    ],
  },
];

export const SHIJRA_DOCUMENTS: readonly ShijraDocument[] = [
  {
    id: 'shijra-gu',
    language: 'gu',
    title: 'Gujarati Shijra Sharif',
    description: 'Gujarati Shijra Sharif · 6 pages',
    pageCount: 6,
    source: bundled(require('@assets/pdf/shijra-gu.pdf') as number),
    revision: '2026-08-01',
  },
  {
    id: 'shijra-hi',
    language: 'hi',
    title: 'Hindi Shijra Sharif',
    description: 'Hindi Shijra Sharif · 6 pages',
    pageCount: 6,
    source: bundled(require('@assets/pdf/shijra-hi.pdf') as number),
    revision: '2026-08-01',
  },
  {
    id: 'shijra-ur',
    language: 'ur',
    title: 'Urdu Shijra Sharif',
    description: 'Urdu Shijra Sharif · 8 pages',
    pageCount: 8,
    source: bundled(require('@assets/pdf/shijra-ur.pdf') as number),
    revision: '2026-08-01',
  },
  {
    id: 'shijra-en',
    language: 'en',
    title: 'English Shijra Sharif',
    description: 'English Shijra Sharif · 5 pages',
    pageCount: 5,
    source: bundled(require('@assets/pdf/shijra-en.pdf') as number),
    revision: '2026-08-01',
  },
];

export const BOOKS: readonly Book[] = [
  {
    id: 'bk-fazail',
    title: 'Fazail-e-Amaal',
    author: 'Shaikh Zakariya',
    category: 'Tasawwuf',
    language: 'Urdu',
    spineLabel: 'Fazail',
    downloadUrl: 'https://drive.google.com/drive/folders/rabbani-library',
    sizeLabel: 'PDF · 12 MB',
    // Placeholder so "View" is demonstrable end to end — see the Kalam PDF comment
    // above. Real book PDFs are not bundled yet; every other book below correctly
    // has no `pdfSource` and falls back to Download only.
    pdfSource: bundled(require('@assets/pdf/shijra-en.pdf') as number),
  },
  {
    id: 'bk-malfuzat',
    title: 'Malfuzat-e-Rabbani',
    author: 'Compiled by the Silsila',
    category: 'Malfuzat',
    language: 'Gujarati',
    spineLabel: 'Malfuzat',
    downloadUrl: 'https://drive.google.com/drive/folders/rabbani-library',
    sizeLabel: 'PDF · 8 MB',
  },
  {
    id: 'bk-anwar',
    title: 'Anwar-e-Silsila',
    author: 'Maulana Abdul Qadir',
    category: 'History',
    language: 'Urdu',
    spineLabel: 'Anwar',
    downloadUrl: 'https://drive.google.com/drive/folders/rabbani-library',
    sizeLabel: 'PDF · 5 MB',
  },
  {
    id: 'bk-kalam-majmua',
    title: 'Majmua-e-Kalam',
    author: 'Compiled by the Silsila',
    category: 'Kalam',
    language: 'Urdu · Gujarati',
    spineLabel: 'Kalam',
    downloadUrl: 'https://drive.google.com/drive/folders/rabbani-library',
    sizeLabel: 'PDF · 15 MB',
  },
  {
    id: 'bk-adab',
    title: 'Adab-e-Tariqat',
    author: 'Shaikh Sayyed Rabbani',
    category: 'Tasawwuf',
    language: 'Gujarati',
    spineLabel: 'Adab',
    downloadUrl: 'https://drive.google.com/drive/folders/rabbani-library',
    sizeLabel: 'PDF · 4 MB',
  },
];

export function buildAnnouncements(now: Date = new Date()): Announcement[] {
  const daysAgo = (days: number): string => {
    const date = new Date(now);
    date.setDate(date.getDate() - days);
    date.setHours(10, 0, 0, 0);
    return date.toISOString();
  };

  return [
    {
      id: 'ann-halqa-schedule',
      kind: 'important',
      title: 'New Halqa Sharif schedule',
      summary: 'New Halqa Sharif schedule has been published',
      body: 'The weekly Halqa Sharif will now be held every Tuesday at 8:30 PM at Masjid-e-Rabbani, Surat. Muridee are requested to arrive ten minutes before the bayan begins.\n\nSeparate arrangements for elders and for children have been made near the main hall.',
      publishedAt: daysAgo(2),
      link: { label: 'View full schedule', url: 'https://rabbaniactivities.org/schedule' },
      relatedEventId: 'evt-halqa-surat',
    },
    {
      id: 'ann-urs-registration',
      kind: 'event',
      title: 'Urs Mubarak registration open',
      summary: 'Volunteers for langar and parking may register at the markaz office.',
      body: 'Registration for the annual Urs Mubarak at Dargah Sharif, Bharuch is now open.\n\nVolunteers for langar and parking may register at the markaz office, or with the local representative in their city.',
      publishedAt: daysAgo(4),
      relatedEventId: 'evt-urs-bharuch',
    },
    {
      id: 'ann-kalam-update',
      kind: 'notice',
      title: 'Kalam collection updated',
      summary: 'Eight new kalam added with Gujarati and Urdu text.',
      body: 'Eight new kalam have been added to the collection, with Gujarati and Urdu text and, where available, the calligraphic sheet.\n\nMore translations will follow, InshaAllah.',
      publishedAt: daysAgo(9),
    },
  ];
}
