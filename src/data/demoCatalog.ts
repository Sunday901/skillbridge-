import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import type { Course, Mentor, Scholarship } from '../types';

export const DEMO_COURSES: Omit<Course, 'createdAt' | 'updatedAt'>[] = [
  {
    id: 'demo_course_solar_tvet',
    title: 'Solar Photovoltaic Installation & Microgrid Maintenance',
    titleSw: 'Ufungaji wa Nishati ya Jua na Matengenezo ya Mifumo Midogo',
    provider: 'Turkana Clean Energy & TVET Hub (Demo Partner)',
    category: 'solar_energy',
    level: 'certificate',
    durationWeeks: 10,
    deliveryMode: 'in_person_kakuma',
    location: 'Kakuma 1 Technical Workshop',
    description:
      'Hands-on vocational training covering solar sizing, battery storage, inverter wiring, and safe maintenance for community health posts and households.',
    descriptionSw:
      'Mafunzo ya vitendo yanayohusu upimaji wa mifumo ya jua, uhifadhi wa betri, uunganishaji wa waya, na matengenezo salama.',
    seatsAvailable: 28,
    isDemoData: true,
    active: true,
  },
  {
    id: 'demo_course_web_digital',
    title: 'Practical Web Development & Digital Workplace Skills',
    titleSw: 'Uundaji wa Tovuti na Ujuzi wa Kazi za Kidijitali',
    provider: 'Kakuma Digital Learning Center (Demo Partner)',
    category: 'digital_tech',
    level: 'beginner',
    durationWeeks: 12,
    deliveryMode: 'hybrid',
    location: 'Kakuma 3 & Kalobeyei ICT Lab',
    description:
      'Build responsive websites, manage spreadsheets, and collaborate remotely using low-bandwidth offline learning kits and weekly lab mentoring.',
    descriptionSw:
      'Jenga tovuti zinazofanya kazi kwenye simu, tumia majedwali ya data, na fanya kazi mtandaoni kupitia vifaa vya mafunzo vya ndani.',
    seatsAvailable: 35,
    isDemoData: true,
    active: true,
  },
  {
    id: 'demo_course_community_health',
    title: 'Community Health Promotion & Maternal Care Basics',
    titleSw: 'Elimu ya Afya ya Jamii na Huduma za Msingi za Mama',
    provider: 'Turkana Health Training Initiative (Demo Partner)',
    category: 'healthcare',
    level: 'intermediate',
    durationWeeks: 8,
    deliveryMode: 'in_person_kakuma',
    location: 'Kalobeyei Integrated Health Wing',
    description:
      'Prepares bilingual refugee and host-community volunteers for preventive sanitation outreach, nutrition screening, and maternal referral support.',
    descriptionSw:
      'Huwaandaa wahudumu wa jamii katika kuzuia magonjwa, uchunguzi wa lishe, na rufaa za afya ya mama na mtoto.',
    seatsAvailable: 24,
    isDemoData: true,
    active: true,
  },
  {
    id: 'demo_course_teacher_rpl',
    title: 'Accelerated Pedagogy & Bilingual Classroom Leadership',
    titleSw: 'Mbinu za Kisasa za Ufundishaji na Uongozi wa Darasa',
    provider: 'Kakuma Educators Network (Demo Partner)',
    category: 'teacher_training',
    level: 'certificate',
    durationWeeks: 6,
    deliveryMode: 'hybrid',
    location: 'Kakuma Town Learning Annex',
    description:
      'Designed for displaced teachers seeking alignment with the Kenyan Competency-Based Curriculum (CBC) and structured prior-learning documentation.',
    descriptionSw:
      'Imeundwa kwa walimu wakimbizi wanaolenga kuendana na mtaala wa Kenya (CBC) na maandalizi ya utambuzi wa taaluma.',
    seatsAvailable: 30,
    isDemoData: true,
    active: true,
  },
  {
    id: 'demo_course_agri_business',
    title: 'Dryland Agribusiness & Cooperative Bookkeeping',
    titleSw: 'Biashara ya Kilimo cha Ukame na Uhasibu wa Ushirika',
    provider: 'Turkana Enterprise Guild (Demo Partner)',
    category: 'business_trades',
    level: 'beginner',
    durationWeeks: 8,
    deliveryMode: 'online_offline_kit',
    location: 'Kalobeyei Market Hub',
    description:
      'Covers drip-irrigation micro-enterprises, mobile ledger bookkeeping, cooperative savings, and market pricing for host and refugee traders.',
    descriptionSw:
      'Hufundisha kilimo cha umwagiliaji mdogo, uhasibu wa simu, akiba za ushirika, na upangaji bei sokoni.',
    seatsAvailable: 40,
    isDemoData: true,
    active: true,
  },
];

export const DEMO_SCHOLARSHIPS: Omit<Scholarship, 'createdAt' | 'updatedAt'>[] = [
  {
    id: 'demo_schol_turkana_tvet',
    title: 'Kakuma–Turkana Renewable Energy TVET Bursary',
    titleSw: 'Ufadhili wa Mafunzo ya Ufundi wa Nishati Safi Kakuma–Turkana',
    sponsor: 'East Africa Skills Endowment (Demo Sponsor)',
    studyLevel: 'tvet',
    coverage: 'Full tuition + tools kit + exam fees',
    deadlineDate: '2027-03-15',
    eligibilitySummary:
      'Open to residents of Kakuma camp, Kalobeyei, and Turkana West host communities aged 18–35 with demonstrated trade interest.',
    eligibilitySummarySw:
      'Wazi kwa wakazi wa kambi ya Kakuma, Kalobeyei, na jamii mwenyeji ya Turkana Magharibi wenye umri wa miaka 18–35.',
    applicationUrl: '',
    isDemoData: true,
    active: true,
  },
  {
    id: 'demo_schol_borderless_undergrad',
    title: 'Borderless Scholars Undergraduate Access Grant',
    titleSw: 'Ruzuku ya Shahada ya Kwanza kwa Wanafunzi Wasio na Mipaka',
    sponsor: 'Horn & Great Lakes Higher Education Trust (Demo Sponsor)',
    studyLevel: 'undergraduate',
    coverage: 'Tuition, books, and monthly living stipend',
    deadlineDate: '2027-04-30',
    eligibilitySummary:
      'For displaced and host-community secondary school graduates holding verified or preliminarily assessed secondary qualifications.',
    eligibilitySummarySw:
      'Kwa wahitimu wa sekondari kutoka jamii ya wakimbizi na wenyeji wenye vyeti vilivyothibitishwa au vinavyokaguliwa.',
    applicationUrl: '',
    isDemoData: true,
    active: true,
  },
  {
    id: 'demo_schol_health_fellow',
    title: 'Northern Kenya Community Health & Education Fellowship',
    titleSw: 'Ushirika wa Afya ya Jamii na Elimu Kaskazini mwa Kenya',
    sponsor: 'Turkana Resilience Foundation (Demo Sponsor)',
    studyLevel: 'fellowship',
    coverage: '6-month paid practicum + mentorship',
    deadlineDate: '2027-02-28',
    eligibilitySummary:
      'Supports practitioners with prior nursing, teaching, or social work experience ready to mentor local youth cohorts.',
    eligibilitySummarySw:
      'Husaidia wataalamu wenye uzoefu wa uuguzi, ualimu, au kazi za kijamii wanaotaka kushauri vijana.',
    applicationUrl: '',
    isDemoData: true,
    active: true,
  },
];

export const DEMO_MENTORS: Omit<Mentor, 'createdAt' | 'updatedAt'>[] = [
  {
    id: 'demo_mentor_amina',
    fullName: 'Dr. Amina Lopeyok',
    roleTitle: 'Higher Education & Credential Advisor',
    roleTitleSw: 'Mshauri wa Elimu ya Juu na Utambuzi wa Vyeti',
    organization: 'Turkana Academic Bridge (Demo Mentor)',
    expertiseAreas: ['Qualification Recognition', 'University Admissions', 'Teacher Pathways'],
    languages: ['English', 'Kiswahili', 'Ng’aturkana'],
    availability: 'open',
    bio: 'Supports displaced educators and secondary graduates across Turkana County in preparing credit-transfer dossiers and scholarship essays.',
    bioSw: 'Husaidia walimu na wahitimu wa sekondari katika Kaunti ya Turkana kuandaa nyaraka za utambuzi wa vyeti na maombi ya ufadhili.',
    isDemoData: true,
  },
  {
    id: 'demo_mentor_david',
    fullName: 'Eng. David Deng',
    roleTitle: 'Solar Microgrid & TVET Lead',
    roleTitleSw: 'Mhandisi wa Nishati ya Jua na Mafunzo ya Ufundi',
    organization: 'Kakuma Technical Guild (Demo Mentor)',
    expertiseAreas: ['Solar PV', 'Electrical Trades', 'RPL Portfolios'],
    languages: ['English', 'Kiswahili', 'Arabic'],
    availability: 'open',
    bio: 'Former Kakuma vocational trainee turned regional solar systems engineer guiding technicians on practical competency portfolios.',
    bioSw: 'Mhitimu wa zamani wa mafunzo ya ufundi Kakuma anayesaidia mafundi kuandaa jalada la ujuzi wa vitendo.',
    isDemoData: true,
  },
  {
    id: 'demo_mentor_grace',
    fullName: 'Grace Akinyi Ochieng',
    roleTitle: 'Digital Careers & Remote Work Coach',
    roleTitleSw: 'Mkufunzi wa Kazi za Kidijitali na Teknolojia',
    organization: 'Rift Valley Digital Commons (Demo Mentor)',
    expertiseAreas: ['Web Development', 'Data Literacy', 'CV & Interviews'],
    languages: ['English', 'Kiswahili'],
    availability: 'limited',
    bio: 'Coaches early-career technologists in Kakuma and Kalobeyei on software projects, GitHub portfolios, and international fellowships.',
    bioSw: 'Huwashauri vijana wanaochipukia katika teknolojia huko Kakuma na Kalobeyei kuhusu miradi na ufadhili wa kimataifa.',
    isDemoData: true,
  },
];

export async function seedDemoCatalogToFirestore(): Promise<{ seededCount: number }> {
  let seededCount = 0;

  for (const c of DEMO_COURSES) {
    const ref = doc(db, 'courses', c.id);
    try {
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        await setDoc(ref, {
          title: c.title,
          titleSw: c.titleSw,
          provider: c.provider,
          category: c.category,
          level: c.level,
          durationWeeks: c.durationWeeks,
          deliveryMode: c.deliveryMode,
          location: c.location,
          description: c.description,
          descriptionSw: c.descriptionSw,
          seatsAvailable: c.seatsAvailable,
          isDemoData: true,
          active: c.active,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        seededCount++;
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `courses/${c.id}`);
    }
  }

  for (const s of DEMO_SCHOLARSHIPS) {
    const ref = doc(db, 'scholarships', s.id);
    try {
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        await setDoc(ref, {
          title: s.title,
          titleSw: s.titleSw,
          sponsor: s.sponsor,
          studyLevel: s.studyLevel,
          coverage: s.coverage,
          deadlineDate: s.deadlineDate,
          eligibilitySummary: s.eligibilitySummary,
          eligibilitySummarySw: s.eligibilitySummarySw,
          applicationUrl: s.applicationUrl,
          isDemoData: true,
          active: s.active,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        seededCount++;
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `scholarships/${s.id}`);
    }
  }

  for (const m of DEMO_MENTORS) {
    const ref = doc(db, 'mentors', m.id);
    try {
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        await setDoc(ref, {
          fullName: m.fullName,
          roleTitle: m.roleTitle,
          roleTitleSw: m.roleTitleSw,
          organization: m.organization,
          expertiseAreas: m.expertiseAreas,
          languages: m.languages,
          availability: m.availability,
          bio: m.bio,
          bioSw: m.bioSw,
          isDemoData: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        seededCount++;
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `mentors/${m.id}`);
    }
  }

  return { seededCount };
}
