/**
 * Mock Setu — Expanded 9-Sector Exam Catalog & Bilingual Question Bank
 * Pure ES6+ static data and initial seeding helpers (zero external dependencies).
 */

window.MockSetuData = (() => {
  function makeSubjects(names, totalDurationMin, poolMapper) {
    const base = Math.floor(totalDurationMin / names.length);
    let rem = totalDurationMin % names.length;
    return names.map((name, idx) => {
      const durationMin = base + (rem > 0 ? 1 : 0);
      if (rem > 0) rem -= 1;
      const id = name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_|_$/g, '');
      return {
        id: `${id}_${idx + 1}`,
        name,
        durationMin,
        pool: poolMapper(name)
      };
    });
  }

  function mapSubjectToPool(name) {
    const n = name.toLowerCase();
    if (n.includes('hindi') && !n.includes('english')) return 'hindi';
    if (n.includes('english') || n.includes('verbal') || n.includes('comprehension')) return 'english';
    if (n.includes('pedagogy') || n.includes('cdp') || n.includes('teaching') || n.includes('research') || n.includes('higher education')) return 'pedagogy_cdp';
    if (n.includes('computer') || n.includes('ict') || n.includes('it')) return 'computer';
    if (n.includes('physics') || n.includes('chemistry')) return 'physics_chem';
    if (n.includes('science') || n.includes('botany') || n.includes('zoology') || n.includes('evs') || n.includes('environmental') || n.includes('environment')) return 'science';
    if (n.includes('polity') || n.includes('constitution') || n.includes('law') || n.includes('economy')) return 'polity_law';
    if (n.includes('current affairs') || n.includes('current events')) return 'current_affairs';
    if (n.includes('reasoning') || n.includes('intelligence') || n.includes('mental') || n.includes('raga') || n.includes('iq') || n.includes('csat')) return 'reasoning';
    if (n.includes('math') || n.includes('quant') || n.includes('numerical') || n.includes('arithmetic') || n.includes('data interpretation') || n.includes('numeracy')) return 'quant';
    return 'gk_ga';
  }

  const EXAM_CATALOG = [
    {
      id: 'ssc',
      name: 'SSC',
      fullName: 'Staff Selection Commission',
      exams: [
        {
          id: 'ssc_cgl',
          name: 'SSC CGL (Tier 1)',
          positiveMarks: 2,
          negativeMarks: 0.5,
          subjects: makeSubjects(
            ['General Intelligence & Reasoning', 'General Awareness', 'Quantitative Aptitude', 'English Comprehension'],
            60,
            mapSubjectToPool
          )
        },
        {
          id: 'ssc_chsl',
          name: 'SSC CHSL (Tier 1)',
          positiveMarks: 2,
          negativeMarks: 0.5,
          subjects: makeSubjects(
            ['English Language', 'General Intelligence', 'Quantitative Aptitude', 'General Awareness'],
            60,
            mapSubjectToPool
          )
        },
        {
          id: 'ssc_gd',
          name: 'SSC GD Constable',
          positiveMarks: 2,
          negativeMarks: 0.25,
          subjects: makeSubjects(
            ['General Intelligence & Reasoning', 'General Knowledge & Awareness', 'Elementary Mathematics', 'Hindi / English'],
            60,
            mapSubjectToPool
          )
        },
        {
          id: 'ssc_mts',
          name: 'SSC MTS',
          positiveMarks: 3,
          negativeMarks: 1,
          subjects: makeSubjects(
            ['Numerical & Mathematical Ability', 'Reasoning Ability', 'General Awareness', 'English Language'],
            90,
            mapSubjectToPool
          )
        },
        {
          id: 'ssc_cpo',
          name: 'SSC CPO (Paper 1)',
          positiveMarks: 1,
          negativeMarks: 0.25,
          subjects: makeSubjects(
            ['General Intelligence & Reasoning', 'General Knowledge', 'Quantitative Aptitude', 'English Comprehension'],
            120,
            mapSubjectToPool
          )
        },
        {
          id: 'ssc_steno',
          name: 'SSC Stenographer (Grade C & D)',
          positiveMarks: 1,
          negativeMarks: 0.25,
          subjects: makeSubjects(
            ['General Intelligence & Reasoning', 'General Awareness', 'English Language & Comprehension'],
            120,
            mapSubjectToPool
          )
        }
      ]
    },
    {
      id: 'banking',
      name: 'Banking & Insurance',
      fullName: 'IBPS, SBI, RBI & LIC',
      exams: [
        {
          id: 'ibps_po',
          name: 'IBPS PO (Prelims)',
          positiveMarks: 1,
          negativeMarks: 0.25,
          subjects: makeSubjects(['English Language', 'Quantitative Aptitude', 'Reasoning Ability'], 60, mapSubjectToPool)
        },
        {
          id: 'ibps_clerk',
          name: 'IBPS Clerk (Prelims)',
          positiveMarks: 1,
          negativeMarks: 0.25,
          subjects: makeSubjects(['English Language', 'Numerical Ability', 'Reasoning Ability'], 60, mapSubjectToPool)
        },
        {
          id: 'sbi_po',
          name: 'SBI PO (Prelims)',
          positiveMarks: 1,
          negativeMarks: 0.25,
          subjects: makeSubjects(['English Language', 'Quantitative Aptitude', 'Reasoning Ability'], 60, mapSubjectToPool)
        },
        {
          id: 'sbi_clerk',
          name: 'SBI Clerk (Prelims)',
          positiveMarks: 1,
          negativeMarks: 0.25,
          subjects: makeSubjects(['English Language', 'Numerical Ability', 'Reasoning Ability'], 60, mapSubjectToPool)
        },
        {
          id: 'ibps_rrb',
          name: 'IBPS RRB PO / Clerk (Prelims)',
          positiveMarks: 1,
          negativeMarks: 0.25,
          subjects: makeSubjects(['Reasoning Ability', 'Numerical Ability'], 45, mapSubjectToPool)
        },
        {
          id: 'rbi_assistant',
          name: 'RBI Assistant (Prelims)',
          positiveMarks: 1,
          negativeMarks: 0.25,
          subjects: makeSubjects(['English Language', 'Numerical Ability', 'Reasoning Ability'], 60, mapSubjectToPool)
        },
        {
          id: 'lic_aao',
          name: 'LIC AAO (Prelims)',
          positiveMarks: 1,
          negativeMarks: 0,
          subjects: makeSubjects(['Reasoning Ability', 'Quantitative Aptitude', 'English Language'], 60, mapSubjectToPool)
        }
      ]
    },
    {
      id: 'railways',
      name: 'Railways (RRB / RPF)',
      fullName: 'Railway Recruitment Board & RPF',
      exams: [
        {
          id: 'rrb_ntpc',
          name: 'RRB NTPC (CBT 1)',
          positiveMarks: 1,
          negativeMarks: 0.33,
          subjects: makeSubjects(['Mathematics', 'General Intelligence & Reasoning', 'General Awareness'], 90, mapSubjectToPool)
        },
        {
          id: 'rrb_group_d',
          name: 'RRB Group D',
          positiveMarks: 1,
          negativeMarks: 0.33,
          subjects: makeSubjects(
            ['General Science', 'Mathematics', 'General Intelligence & Reasoning', 'General Awareness & Current Affairs'],
            90,
            mapSubjectToPool
          )
        },
        {
          id: 'rrb_alp',
          name: 'RRB ALP (CBT 1)',
          positiveMarks: 1,
          negativeMarks: 0.33,
          subjects: makeSubjects(['Mathematics', 'Mental Ability (Reasoning)', 'General Science', 'General Awareness'], 60, mapSubjectToPool)
        },
        {
          id: 'rrb_je',
          name: 'RRB JE (CBT 1)',
          positiveMarks: 1,
          negativeMarks: 0.33,
          subjects: makeSubjects(['Mathematics', 'General Intelligence & Reasoning', 'General Awareness', 'General Science'], 90, mapSubjectToPool)
        },
        {
          id: 'rpf_constable_si',
          name: 'RPF Constable / SI',
          positiveMarks: 1,
          negativeMarks: 0.33,
          subjects: makeSubjects(['General Awareness', 'Arithmetic', 'General Intelligence & Reasoning'], 90, mapSubjectToPool)
        }
      ]
    },
    {
      id: 'teaching',
      name: 'Teaching Exams',
      fullName: 'TET, Central & State Teaching',
      exams: [
        {
          id: 'ctet_p1',
          name: 'CTET (Paper 1 - Primary)',
          positiveMarks: 1,
          negativeMarks: 0,
          subjects: makeSubjects(
            ['Child Development & Pedagogy (CDP)', 'Hindi', 'English', 'Mathematics', 'Environmental Studies (EVS)'],
            150,
            mapSubjectToPool
          )
        },
        {
          id: 'ctet_p2',
          name: 'CTET (Paper 2 - Upper Primary)',
          positiveMarks: 1,
          negativeMarks: 0,
          subjects: makeSubjects(
            ['Child Development & Pedagogy (CDP)', 'Hindi', 'English', 'Mathematics & Science', 'Social Studies'],
            150,
            mapSubjectToPool
          )
        },
        {
          id: 'uptet',
          name: 'UPTET / State TET',
          positiveMarks: 1,
          negativeMarks: 0,
          subjects: makeSubjects(
            ['Child Development & Pedagogy (CDP)', 'Hindi', 'English / Sanskrit', 'Mathematics', 'Environmental Studies (EVS)'],
            150,
            mapSubjectToPool
          )
        },
        {
          id: 'kvs_nvs',
          name: 'KVS / NVS (PRT / TGT)',
          positiveMarks: 1,
          negativeMarks: 0,
          subjects: makeSubjects(
            ['General English', 'General Hindi', 'GK & Current Affairs', 'Reasoning Ability', 'Computer Literacy', 'Pedagogy'],
            180,
            mapSubjectToPool
          )
        },
        {
          id: 'dsssb',
          name: 'DSSSB (PRT / TGT / PGT)',
          positiveMarks: 1,
          negativeMarks: 0.25,
          subjects: makeSubjects(
            ['General Awareness', 'General Intelligence & Reasoning', 'Arithmetical & Numerical Ability', 'Hindi', 'English', 'Teaching Methodology'],
            120,
            mapSubjectToPool
          )
        },
        {
          id: 'super_tet',
          name: 'Super TET',
          positiveMarks: 1,
          negativeMarks: 0,
          subjects: makeSubjects(
            ['Language (Hindi/English/Sanskrit)', 'Science', 'Mathematics', 'EVS & Social Studies', 'Teaching Methodology & CDP', 'GK & Current Affairs', 'Reasoning & IT'],
            150,
            mapSubjectToPool
          )
        },
        {
          id: 'ugc_net_p1',
          name: 'UGC NET (Paper 1)',
          positiveMarks: 2,
          negativeMarks: 0,
          subjects: makeSubjects(
            ['Teaching Aptitude', 'Research Aptitude', 'Logical & Mathematical Reasoning', 'Data Interpretation', 'ICT', 'People & Environment', 'Higher Education'],
            60,
            mapSubjectToPool
          )
        }
      ]
    },
    {
      id: 'defence',
      name: 'Defence & Army',
      fullName: 'Agniveer, NDA, CDS, AFCAT & CAPF',
      exams: [
        {
          id: 'army_agniveer_gd',
          name: 'Indian Army Agniveer (GD)',
          positiveMarks: 2,
          negativeMarks: 0.5,
          subjects: makeSubjects(['General Knowledge', 'General Science', 'Mathematics', 'Logical Reasoning'], 60, mapSubjectToPool)
        },
        {
          id: 'army_agniveer_clerk',
          name: 'Indian Army Agniveer (Clerk / SKT)',
          positiveMarks: 4,
          negativeMarks: 1,
          subjects: makeSubjects(['General Knowledge', 'General Science', 'Mathematics', 'Computer Science', 'General English'], 60, mapSubjectToPool)
        },
        {
          id: 'army_agniveer_tech',
          name: 'Indian Army Agniveer (Technical)',
          positiveMarks: 4,
          negativeMarks: 1,
          subjects: makeSubjects(['General Knowledge', 'Mathematics', 'Physics', 'Chemistry'], 60, mapSubjectToPool)
        },
        {
          id: 'airforce_agniveer',
          name: 'Airforce Agniveer Vayu (X & Y Group)',
          positiveMarks: 1,
          negativeMarks: 0.25,
          subjects: makeSubjects(['English', 'Physics', 'Mathematics', 'RAGA (Reasoning & General Awareness)'], 85, mapSubjectToPool)
        },
        {
          id: 'navy_agniveer',
          name: 'Indian Navy Agniveer (SSR / MR)',
          positiveMarks: 1,
          negativeMarks: 0.25,
          subjects: makeSubjects(['English', 'Science', 'Mathematics', 'General Awareness'], 60, mapSubjectToPool)
        },
        {
          id: 'nda',
          name: 'NDA (Mathematics & GAT)',
          positiveMarks: 2.5,
          negativeMarks: 0.83,
          subjects: makeSubjects(['Mathematics', 'English', 'General Knowledge & Science'], 150, mapSubjectToPool)
        },
        {
          id: 'cds',
          name: 'CDS (IMA / INA / AFA / OTA)',
          positiveMarks: 1,
          negativeMarks: 0.33,
          subjects: makeSubjects(['English', 'General Knowledge', 'Elementary Mathematics'], 120, mapSubjectToPool)
        },
        {
          id: 'afcat',
          name: 'AFCAT',
          positiveMarks: 3,
          negativeMarks: 1,
          subjects: makeSubjects(['General Awareness', 'Verbal Ability in English', 'Numerical Ability', 'Reasoning & Military Aptitude'], 120, mapSubjectToPool)
        },
        {
          id: 'capf',
          name: 'CAPF (Assistant Commandant)',
          positiveMarks: 2,
          negativeMarks: 0.66,
          subjects: makeSubjects(
            ['General Mental Ability', 'General Science', 'Current Events', 'Indian Polity & Economy', 'History & Geography'],
            120,
            mapSubjectToPool
          )
        }
      ]
    },
    {
      id: 'police',
      name: 'Police & Law Enforcement',
      fullName: 'State & Central Police Recruitment',
      exams: [
        {
          id: 'up_police_constable',
          name: 'UP Police Constable',
          positiveMarks: 2,
          negativeMarks: 0.5,
          subjects: makeSubjects(
            ['General Knowledge', 'General Hindi', 'Numerical & Mental Ability', 'Mental Aptitude / IQ / Reasoning'],
            120,
            mapSubjectToPool
          )
        },
        {
          id: 'up_police_si',
          name: 'UP Police SI (Sub-Inspector)',
          positiveMarks: 2.5,
          negativeMarks: 0,
          subjects: makeSubjects(
            ['General Hindi', 'Basic Law / Constitution & GK', 'Numerical & Mental Ability', 'Reasoning'],
            120,
            mapSubjectToPool
          )
        },
        {
          id: 'delhi_police',
          name: 'Delhi Police Constable',
          positiveMarks: 1,
          negativeMarks: 0.25,
          subjects: makeSubjects(['GK & Current Affairs', 'Reasoning', 'Numerical Ability', 'Computer Fundamentals'], 90, mapSubjectToPool)
        },
        {
          id: 'bihar_police',
          name: 'Bihar Police Constable',
          positiveMarks: 1,
          negativeMarks: 0,
          subjects: makeSubjects(
            ['Hindi', 'English', 'Mathematics', 'Social Science (History/Geography/Polity)', 'General Science', 'GK & Current Affairs'],
            120,
            mapSubjectToPool
          )
        },
        {
          id: 'mp_raj_police',
          name: 'MP / Rajasthan Police Constable',
          positiveMarks: 1,
          negativeMarks: 0,
          subjects: makeSubjects(
            ['GK & State GK', 'Reasoning & Logical Ability', 'Mathematics', 'General Science', 'Computer Knowledge'],
            120,
            mapSubjectToPool
          )
        }
      ]
    },
    {
      id: 'upsc_psc',
      name: 'UPSC & State PSC',
      fullName: 'Civil Services & State PCS',
      exams: [
        {
          id: 'upsc_gs1',
          name: 'UPSC CSE Prelims (GS Paper 1)',
          positiveMarks: 2,
          negativeMarks: 0.66,
          subjects: makeSubjects(
            ['History', 'Geography', 'Indian Polity', 'Economy', 'Environment & Ecology', 'Science & Tech', 'Current Affairs'],
            120,
            mapSubjectToPool
          )
        },
        {
          id: 'upsc_csat',
          name: 'UPSC CSE Prelims (CSAT Paper 2)',
          positiveMarks: 2.5,
          negativeMarks: 0.83,
          subjects: makeSubjects(['Comprehension', 'Logical Reasoning', 'Basic Numeracy & Data Interpretation'], 120, mapSubjectToPool)
        },
        {
          id: 'state_pcs',
          name: 'State PCS Prelims (UPPSC / BPSC / MPPSC / RAS)',
          positiveMarks: 1.33,
          negativeMarks: 0.44,
          subjects: makeSubjects(
            ['History', 'Polity', 'Geography', 'Economy', 'General Science', 'State Special GK', 'Current Affairs'],
            120,
            mapSubjectToPool
          )
        }
      ]
    },
    {
      id: 'state_govt',
      name: 'State Govt & Clerical',
      fullName: 'UPSSSC PET, Lekhpal, Patwari & High Court',
      exams: [
        {
          id: 'upsssc_pet',
          name: 'UPSSSC PET',
          positiveMarks: 1,
          negativeMarks: 0.25,
          subjects: makeSubjects(
            ['History & Geography', 'Indian Economy & Polity', 'General Science', 'Elementary Arithmetic', 'General Hindi & English', 'Reasoning', 'Current Affairs & GA'],
            120,
            mapSubjectToPool
          )
        },
        {
          id: 'lekhpal_vdo',
          name: 'Lekhpal / Patwari / VDO',
          positiveMarks: 1,
          negativeMarks: 0.25,
          subjects: makeSubjects(
            ['General Hindi', 'Mathematics', 'General Knowledge', 'Computer Knowledge', 'Rural Development / State GK'],
            120,
            mapSubjectToPool
          )
        },
        {
          id: 'hc_ro_aro',
          name: 'High Court RO / ARO',
          positiveMarks: 1,
          negativeMarks: 0,
          subjects: makeSubjects(['General Studies', 'General Hindi', 'General English', 'Computer Knowledge'], 180, mapSubjectToPool)
        }
      ]
    },
    {
      id: 'entrance',
      name: 'Entrance Exams',
      fullName: 'CUET, JEE Main & NEET (UG)',
      exams: [
        {
          id: 'cuet_ug',
          name: 'CUET (UG)',
          positiveMarks: 5,
          negativeMarks: 1,
          subjects: makeSubjects(
            ['Language (English / Hindi)', 'General Test (GK, Reasoning, Quant)', 'Domain Subjects (Science / Commerce / Humanities)'],
            60,
            mapSubjectToPool
          )
        },
        {
          id: 'jee_main',
          name: 'JEE Main',
          positiveMarks: 4,
          negativeMarks: 1,
          subjects: makeSubjects(['Physics', 'Chemistry', 'Mathematics'], 180, mapSubjectToPool)
        },
        {
          id: 'neet_ug',
          name: 'NEET (UG)',
          positiveMarks: 4,
          negativeMarks: 1,
          subjects: makeSubjects(['Physics', 'Chemistry', 'Botany', 'Zoology'], 200, mapSubjectToPool)
        }
      ]
    }
  ];

  // ==================== REUSABLE BILINGUAL QUESTION POOLS ====================
  const QUESTION_POOLS = {
    reasoning: [
      {
        question_en: 'Find the missing number in the series: 4, 9, 19, 39, 79, ?',
        question_hi: 'श्रृंखला में लुप्त संख्या ज्ञात कीजिए: 4, 9, 19, 39, 79, ?',
        options_en: ['149', '159', '169', '139'],
        options_hi: ['149', '159', '169', '139'],
        correctIndex: 1
      },
      {
        question_en: 'If "CLOCK" is coded as "KCOLC", how is "STEPS" coded?',
        question_hi: 'यदि "CLOCK" को "KCOLC" लिखा जाता है, तो "STEPS" को कैसे लिखा जाएगा?',
        options_en: ['SPETS', 'STPES', 'SEPTS', 'SPTES'],
        options_hi: ['SPETS', 'STPES', 'SEPTS', 'SPTES'],
        correctIndex: 0
      },
      {
        question_en: 'Pointing to a photograph, Rohan said, "He is the son of the only daughter of my grandfather." How is the boy related to Rohan?',
        question_hi: 'एक तस्वीर की ओर इशारा करते हुए रोहन ने कहा, "वह मेरे दादा की इकलौती बेटी का बेटा है।" वह लड़का रोहन से किस प्रकार संबंधित है?',
        options_en: ['Brother / Cousin', 'Uncle', 'Father', 'Nephew'],
        options_hi: ['भाई / चचेरा-ममेरा भाई', 'चाचा / मामा', 'पिता', 'भतीजा'],
        correctIndex: 0
      },
      {
        question_en: 'Select the odd word from the given alternatives:',
        question_hi: 'दिए गए विकल्पों में से विषम शब्द चुनिए:',
        options_en: ['Square', 'Triangle', 'Rectangle', 'Cube'],
        options_hi: ['वर्ग', 'त्रिभुज', 'आयत', 'घन'],
        correctIndex: 3
      }
    ],
    quant: [
      {
        question_en: 'A train 150 m long passes a pole in 15 seconds. What is its speed in km/h?',
        question_hi: '150 मीटर लंबी एक ट्रेन एक खंभे को 15 सेकंड में पार करती है। इसकी गति किमी/घंटा में क्या है?',
        options_en: ['32 km/h', '36 km/h', '40 km/h', '45 km/h'],
        options_hi: ['32 किमी/घंटा', '36 किमी/घंटा', '40 किमी/घंटा', '45 किमी/घंटा'],
        correctIndex: 1
      },
      {
        question_en: 'If 20% of a number is 45, what is 60% of that number?',
        question_hi: 'यदि किसी संख्या का 20%, 45 है, तो उस संख्या का 60% क्या होगा?',
        options_en: ['120', '135', '150', '180'],
        options_hi: ['120', '135', '150', '180'],
        correctIndex: 1
      },
      {
        question_en: 'The average of 5 consecutive odd numbers is 27. What is the largest number?',
        question_hi: '5 क्रमागत विषम संख्याओं का औसत 27 है। सबसे बड़ी संख्या क्या है?',
        options_en: ['29', '31', '33', '35'],
        options_hi: ['29', '31', '33', '35'],
        correctIndex: 1
      },
      {
        question_en: 'A shopkeeper buys an item for ₹800 and sells it for ₹920. Find the profit percentage.',
        question_hi: 'एक दुकानदार ₹800 में एक वस्तु खरीदता है और ₹920 में बेचता है। लाभ प्रतिशत ज्ञात कीजिए।',
        options_en: ['12%', '15%', '18%', '20%'],
        options_hi: ['12%', '15%', '18%', '20%'],
        correctIndex: 1
      }
    ],
    gk_ga: [
      {
        question_en: 'Who was the first woman Governor of an Indian state?',
        question_hi: 'किसी भारतीय राज्य की पहली महिला राज्यपाल कौन थीं?',
        options_en: ['Indira Gandhi', 'Sarojini Naidu', 'Sucheta Kriplani', 'Vijaya Lakshmi Pandit'],
        options_hi: ['इंदिरा गांधी', 'सरोजिनी नायडू', 'सुचेता कृपलानी', 'विजया लक्ष्मी पंडित'],
        correctIndex: 1
      },
      {
        question_en: 'Which river is known as the "Dakshin Ganga"?',
        question_hi: 'किस नदी को "दक्षिण गंगा" के नाम से जाना जाता है?',
        options_en: ['Krishna', 'Kaveri', 'Godavari', 'Narmada'],
        options_hi: ['कृष्णा', 'कावेरी', 'गोदावरी', 'नर्मदा'],
        correctIndex: 2
      },
      {
        question_en: 'In which year did the Quit India Movement begin?',
        question_hi: 'भारत छोड़ो आंदोलन किस वर्ष शुरू हुआ था?',
        options_en: ['1930', '1940', '1942', '1945'],
        options_hi: ['1930', '1940', '1942', '1945'],
        correctIndex: 2
      },
      {
        question_en: 'Which is the largest freshwater lake in India?',
        question_hi: 'भारत की सबसे बड़ी मीठे पानी की झील कौन सी है?',
        options_en: ['Dal Lake', 'Wular Lake', 'Chilika Lake', 'Loktak Lake'],
        options_hi: ['डल झील', 'वुलर झील', 'चिल्का झील', 'लोकटक झील'],
        correctIndex: 1
      }
    ],
    english: [
      {
        question_en: 'Choose the synonym of "ABUNDANT":',
        question_hi: '"ABUNDANT" का समानार्थी शब्द चुनिए:',
        options_en: ['Scarce', 'Plentiful', 'Rare', 'Brief'],
        options_hi: ['Scarce', 'Plentiful', 'Rare', 'Brief'],
        correctIndex: 1
      },
      {
        question_en: 'Select the correctly spelt word:',
        question_hi: 'सही वर्तनी वाला शब्द चुनिए:',
        options_en: ['Accomodation', 'Accommodation', 'Acommodation', 'Accommadation'],
        options_hi: ['Accomodation', 'Accommodation', 'Acommodation', 'Accommadation'],
        correctIndex: 1
      },
      {
        question_en: 'Fill in the blank: "She has been living in Delhi _____ 2018."',
        question_hi: 'रिक्त स्थान भरिए: "She has been living in Delhi _____ 2018."',
        options_en: ['for', 'from', 'since', 'by'],
        options_hi: ['for', 'from', 'since', 'by'],
        correctIndex: 2
      },
      {
        question_en: 'Choose the antonym of "TRANSPARENT":',
        question_hi: '"TRANSPARENT" का विलोम शब्द चुनिए:',
        options_en: ['Clear', 'Opaque', 'Lucid', 'Bright'],
        options_hi: ['Clear', 'Opaque', 'Lucid', 'Bright'],
        correctIndex: 1
      }
    ],
    hindi: [
      {
        question_en: '"अंधे की लाठी" मुहावरे का सही अर्थ क्या है?',
        question_hi: '"अंधे की लाठी" मुहावरे का सही अर्थ क्या है?',
        options_en: ['एकमात्र सहारा', 'अंधा व्यक्ति', 'कठिन कार्य', 'बेकार की वस्तु'],
        options_hi: ['एकमात्र सहारा', 'अंधा व्यक्ति', 'कठिन कार्य', 'बेकार की वस्तु'],
        correctIndex: 0
      },
      {
        question_en: '"सूर्य" का पर्यायवाची शब्द कौन सा नहीं है?',
        question_hi: '"सूर्य" का पर्यायवाची शब्द कौन सा नहीं है?',
        options_en: ['दिनकर', 'दिवाकर', 'भास्कर', 'सुधाकर'],
        options_hi: ['दिनकर', 'दिवाकर', 'भास्कर', 'सुधाकर'],
        correctIndex: 3
      },
      {
        question_en: '"विद्यालय" शब्द का सही संधि-विच्छेद क्या है?',
        question_hi: '"विद्यालय" शब्द का सही संधि-विच्छेद क्या है?',
        options_en: ['विद्या + आलय', 'विद्य + आलय', 'विद्या + लय', 'विद् + आलय'],
        options_hi: ['विद्या + आलय', 'विद्य + आलय', 'विद्या + लय', 'विद् + आलय'],
        correctIndex: 0
      },
      {
        question_en: 'शुद्ध वर्तनी वाला शब्द चुनिए:',
        question_hi: 'शुद्ध वर्तनी वाला शब्द चुनिए:',
        options_en: ['कवयित्री', 'कवियित्री', 'कवयत्री', 'कविइत्री'],
        options_hi: ['कवयित्री', 'कवियित्री', 'कवयत्री', 'कविइत्री'],
        correctIndex: 0
      }
    ],
    science: [
      {
        question_en: 'Which vitamin is primarily produced in human skin in the presence of sunlight?',
        question_hi: 'सूर्य के प्रकाश की उपस्थिति में मानव त्वचा में मुख्य रूप से कौन सा विटामिन बनता है?',
        options_en: ['Vitamin A', 'Vitamin C', 'Vitamin D', 'Vitamin K'],
        options_hi: ['विटामिन A', 'विटामिन C', 'विटामिन D', 'विटामिन K'],
        correctIndex: 2
      },
      {
        question_en: 'What is the powerhouse of the cell?',
        question_hi: 'कोशिका का पावरहाउस किसे कहा जाता है?',
        options_en: ['Nucleus', 'Ribosome', 'Mitochondria', 'Golgi body'],
        options_hi: ['केंद्रक', 'राइबोसोम', 'माइटोकॉन्ड्रिया', 'गॉल्जीकाय'],
        correctIndex: 2
      },
      {
        question_en: 'Which gas is most abundant in Earth’s atmosphere?',
        question_hi: 'पृथ्वी के वायुमंडल में कौन सी गैस सबसे अधिक मात्रा में पाई जाती है?',
        options_en: ['Oxygen', 'Carbon Dioxide', 'Nitrogen', 'Argon'],
        options_hi: ['ऑक्सीजन', 'कार्बन डाइऑक्साइड', 'नाइट्रोजन', 'आर्गन'],
        correctIndex: 2
      },
      {
        question_en: 'What is the normal pH value of human blood?',
        question_hi: 'मानव रक्त का सामान्य pH मान कितना होता है?',
        options_en: ['6.4', '7.0', '7.4', '8.2'],
        options_hi: ['6.4', '7.0', '7.4', '8.2'],
        correctIndex: 2
      }
    ],
    physics_chem: [
      {
        question_en: 'What is the SI unit of electric current?',
        question_hi: 'विद्युत धारा का SI मात्रक क्या है?',
        options_en: ['Volt', 'Ohm', 'Ampere', 'Watt'],
        options_hi: ['वोल्ट', 'ओम', 'एम्पीयर', 'वाट'],
        correctIndex: 2
      },
      {
        question_en: 'Which of the following is the chemical symbol for Gold?',
        question_hi: 'निम्नलिखित में से सोने (Gold) का रासायनिक प्रतीक क्या है?',
        options_en: ['Ag', 'Au', 'Fe', 'Gd'],
        options_hi: ['Ag', 'Au', 'Fe', 'Gd'],
        correctIndex: 1
      },
      {
        question_en: 'Newton’s First Law of Motion is also known as the Law of:',
        question_hi: 'न्यूटन के गति के प्रथम नियम को किस नियम के रूप में भी जाना जाता है?',
        options_en: ['Momentum', 'Inertia', 'Gravitation', 'Action-Reaction'],
        options_hi: ['संवेग', 'जड़त्व', 'गुरुत्वाकर्षण', 'क्रिया-प्रतिक्रिया'],
        correctIndex: 1
      },
      {
        question_en: 'What is the chemical formula of baking soda?',
        question_hi: 'बेकिंग सोडा का रासायनिक सूत्र क्या है?',
        options_en: ['Na2CO3', 'NaHCO3', 'NaCl', 'CaCO3'],
        options_hi: ['Na2CO3', 'NaHCO3', 'NaCl', 'CaCO3'],
        correctIndex: 1
      }
    ],
    computer: [
      {
        question_en: 'What does CPU stand for?',
        question_hi: 'CPU का पूर्ण रूप क्या है?',
        options_en: ['Central Processing Unit', 'Computer Personal Unit', 'Central Program Utility', 'Core Processing Unit'],
        options_hi: ['सेंट्रल प्रोसेसिंग यूनिट', 'कंप्यूटर पर्सनल यूनिट', 'सेंट्रल प्रोग्राम यूटिलिटी', 'कोर प्रोसेसिंग यूनिट'],
        correctIndex: 0
      },
      {
        question_en: 'Which shortcut key is used to copy selected text in Windows?',
        question_hi: 'विंडोज़ में चयनित टेक्स्ट को कॉपी करने के लिए किस शॉर्टकट कुंजी का उपयोग किया जाता है?',
        options_en: ['Ctrl + V', 'Ctrl + X', 'Ctrl + C', 'Ctrl + Z'],
        options_hi: ['Ctrl + V', 'Ctrl + X', 'Ctrl + C', 'Ctrl + Z'],
        correctIndex: 2
      },
      {
        question_en: '1 Kilobyte (KB) is equal to how many bytes?',
        question_hi: '1 किलोबाइट (KB) कितने बाइट्स के बराबर होता है?',
        options_en: ['1000 bytes', '1024 bytes', '512 bytes', '2048 bytes'],
        options_hi: ['1000 बाइट्स', '1024 बाइट्स', '512 बाइट्स', '2048 बाइट्स'],
        correctIndex: 1
      },
      {
        question_en: 'Which of the following is a volatile memory?',
        question_hi: 'निम्नलिखित में से कौन सी एक अस्थायी (Volatile) मेमोरी है?',
        options_en: ['ROM', 'Hard Disk', 'RAM', 'SSD'],
        options_hi: ['ROM', 'हार्ड डिस्क', 'RAM', 'SSD'],
        correctIndex: 2
      }
    ],
    pedagogy_cdp: [
      {
        question_en: 'Who proposed the Theory of Cognitive Development in children?',
        question_hi: 'बच्चों में संज्ञानात्मक विकास का सिद्धांत किसने प्रतिपादित किया?',
        options_en: ['B.F. Skinner', 'Jean Piaget', 'Ivan Pavlov', 'Sigmund Freud'],
        options_hi: ['बी.एफ. स्किनर', 'जीन पियाजे', 'इवान पावलोव', 'सिगमंड फ्रायड'],
        correctIndex: 1
      },
      {
        question_en: 'According to Vygotsky, learning takes place primarily through:',
        question_hi: 'वाइगोत्स्की के अनुसार, अधिगम मुख्य रूप से किसके माध्यम से होता है?',
        options_en: ['Rote memorization', 'Social interaction', 'Punishment', 'Isolation'],
        options_hi: ['रटकर याद करना', 'सामाजिक अंतःक्रिया', 'दंड', 'एकांत'],
        correctIndex: 1
      },
      {
        question_en: 'What is the full form of NCF 2005?',
        question_hi: 'NCF 2005 का पूर्ण रूप क्या है?',
        options_en: ['National Curriculum Framework', 'National Child Foundation', 'New Course Format', 'National Council Forum'],
        options_hi: ['नेशनल करिकुलम फ्रेमवर्क', 'नेशनल चाइल्ड फाउंडेशन', 'न्यू कोर्स फॉर्मेट', 'नेशनल काउंसिल फोरम'],
        correctIndex: 0
      },
      {
        question_en: 'Formative assessment is primarily conducted to:',
        question_hi: 'रचनात्मक मूल्यांकन मुख्य रूप से किस लिए किया जाता है?',
        options_en: ['Rank students at year end', 'Monitor learning and give feedback', 'Award degrees', 'Expel weak students'],
        options_hi: ['वर्ष के अंत में रैंक देने के लिए', 'सीखने की निगरानी और फीडबैक देने के लिए', 'डिग्री देने के लिए', 'कमजोर छात्रों को निकालने के लिए'],
        correctIndex: 1
      }
    ],
    polity_law: [
      {
        question_en: 'Which Article of the Indian Constitution deals with the Right to Equality?',
        question_hi: 'भारतीय संविधान का कौन सा अनुच्छेद समानता के अधिकार से संबंधित है?',
        options_en: ['Articles 14–18', 'Articles 19–22', 'Articles 23–24', 'Articles 25–28'],
        options_hi: ['अनुच्छेद 14–18', 'अनुच्छेद 19–22', 'अनुच्छेद 23–24', 'अनुच्छेद 25–28'],
        correctIndex: 0
      },
      {
        question_en: 'Who is the ex-officio Chairman of the Rajya Sabha?',
        question_hi: 'राज्य सभा का पदेन सभापति कौन होता है?',
        options_en: ['President of India', 'Prime Minister', 'Vice President of India', 'Speaker of Lok Sabha'],
        options_hi: ['भारत के राष्ट्रपति', 'प्रधानमंत्री', 'भारत के उपराष्ट्रपति', 'लोकसभा अध्यक्ष'],
        correctIndex: 2
      },
      {
        question_en: 'Which institution regulates the monetary policy in India?',
        question_hi: 'भारत में मौद्रिक नीति को कौन सी संस्था नियंत्रित करती है?',
        options_en: ['SEBI', 'NITI Aayog', 'Reserve Bank of India (RBI)', 'NABARD'],
        options_hi: ['सेबी (SEBI)', 'नीति आयोग', 'भारतीय रिजर्व बैंक (RBI)', 'नाबार्ड (NABARD)'],
        correctIndex: 2
      },
      {
        question_en: 'Fundamental Duties were added to the Indian Constitution by which Amendment?',
        question_hi: 'भारतीय संविधान में मौलिक कर्तव्य किस संशोधन द्वारा जोड़े गए थे?',
        options_en: ['42nd Amendment', '44th Amendment', '73rd Amendment', '86th Amendment'],
        options_hi: ['42वां संशोधन', '44वां संशोधन', '73वां संशोधन', '86वां संशोधन'],
        correctIndex: 0
      }
    ],
    current_affairs: [
      {
        question_en: 'Which Indian city is known as the "Silicon Valley of India"?',
        question_hi: 'किस भारतीय शहर को "भारत की सिलिकॉन वैली" के रूप में जाना जाता है?',
        options_en: ['Hyderabad', 'Pune', 'Bengaluru', 'Chennai'],
        options_hi: ['हैदराबाद', 'पुणे', 'बेंगलुरु', 'चेन्नई'],
        correctIndex: 2
      },
      {
        question_en: 'ISRO’s headquarters is located in which city?',
        question_hi: 'इसरो (ISRO) का मुख्यालय किस शहर में स्थित है?',
        options_en: ['New Delhi', 'Bengaluru', 'Thiruvananthapuram', 'Sriharikota'],
        options_hi: ['नई दिल्ली', 'बेंगलुरु', 'तिरुवनंतपुरम', 'श्रीहरिकोटा'],
        correctIndex: 1
      },
      {
        question_en: 'National Science Day in India is celebrated every year on:',
        question_hi: 'भारत में राष्ट्रीय विज्ञान दिवस प्रतिवर्ष कब मनाया जाता है?',
        options_en: ['28 February', '15 August', '5 September', '14 November'],
        options_hi: ['28 फरवरी', '15 अगस्त', '5 सितंबर', '14 नवंबर'],
        correctIndex: 0
      },
      {
        question_en: 'Which of the following is India’s highest civilian award?',
        question_hi: 'निम्नलिखित में से भारत का सर्वोच्च नागरिक सम्मान कौन सा है?',
        options_en: ['Padma Vibhushan', 'Padma Bhushan', 'Bharat Ratna', 'Padma Shri'],
        options_hi: ['पद्म विभूषण', 'पद्म भूषण', 'भारत रत्न', 'पद्म श्री'],
        correctIndex: 2
      }
    ]
  };

  /**
   * Builds a fresh deep-cloned initial question bank keyed by [examId][subjectId].
   * Every subject across all 9 sectors and 40+ exams is guaranteed to have sample bilingual questions.
   */
  function createInitialQuestionBank() {
    const bank = {};
    for (const category of EXAM_CATALOG) {
      for (const exam of category.exams) {
        bank[exam.id] = {};
        for (const subject of exam.subjects) {
          const pool = QUESTION_POOLS[subject.pool] || QUESTION_POOLS.gk_ga;
          bank[exam.id][subject.id] = pool.map((q, idx) => ({
            id: `${exam.id}_${subject.id}_q${idx + 1}`,
            question_en: q.question_en,
            question_hi: q.question_hi,
            options_en: [...q.options_en],
            options_hi: [...q.options_hi],
            correctIndex: q.correctIndex
          }));
        }
      }
    }
    return bank;
  }

  return {
    EXAM_CATALOG,
    createInitialQuestionBank
  };
})();
