'use strict';
// All content: roles, phrase bank, credentials, posting terms and example resumes.
// After editing, run "npm run build" to refresh the generated pages.
// Content in this file: CC BY 4.0 (see LICENSE-CONTENT).

/* ---------- credentials: id -> [letters, name, issuer, link] ---------- */
const CREDS = {
  cph: [
    'CPH',
    'Certified in Public Health',
    'National Board of Public Health Examiners',
    'https://www.nbphe.org/',
  ],
  cdi: [
    'CDI',
    'Certified in Disease Intervention',
    'National Board of Public Health Examiners',
    'https://www.nbphe.org/',
  ],
  ches: [
    'CHES',
    'Certified Health Education Specialist',
    'National Commission for Health Education Credentialing',
    'https://www.nchec.org/',
  ],
  mches: [
    'MCHES',
    'Master Certified Health Education Specialist',
    'National Commission for Health Education Credentialing',
    'https://www.nchec.org/',
  ],
  rehs: [
    'REHS/RS',
    'Registered Environmental Health Specialist/Registered Sanitarian',
    'National Environmental Health Association',
    'https://www.neha.org/rehs-rs-credential',
  ],
  cic: [
    'CIC',
    'Certification in Infection Prevention and Control',
    'Certification Board of Infection Control and Epidemiology',
    'https://www.cbic.org/',
  ],
  rn: ['RN', 'Registered Nurse license', 'Your state board of nursing', 'https://www.ncsbn.org/'],
  nims: [
    'ICS and NIMS',
    'Incident command courses, such as IS-100, IS-200 and IS-700',
    'FEMA Emergency Management Institute',
    'https://training.fema.gov/is/',
  ],
};

/* ---------- role guides ---------- */
const ROLES = [
  {
    id: 'nurse',
    name: 'Public health nurse',
    a: 'a public health nurse',
    sum: 'Immunizations, case management, home visits and disease follow-up.',
    summary:
      'Registered nurse with [number] years in [settings, such as community health and home visiting]. Experienced in [two strengths, such as immunization clinics and TB case management] with [communities you serve]. [Language] speaker.',
    show: [
      'Your nursing license, with the state and expiration date',
      'Caseload, clinic volume and the populations you served',
      'Times you used nursing judgment outside a hospital or clinic',
      'Work with interpreters, schools, shelters or community partners',
    ],
    skills: [
      ['Clinical', 'Immunization administration, vaccine storage and handling, TB testing, case management'],
      ['Community', 'Home visiting, motivational interviewing, health education, care coordination'],
      ['Systems', '[Immunization registry], [electronic health record], [case management system]'],
    ],
    creds: ['rn', 'cph', 'cic', 'nims'],
  },
  {
    id: 'epi',
    name: 'Epidemiologist',
    a: 'an epidemiologist',
    sum: 'Surveillance, outbreak investigation, analysis and reporting.',
    summary:
      'Epidemiologist with [number] years in [areas, such as communicable disease surveillance and outbreak response]. Skilled in [software, such as R, SAS or SQL] and in turning data into decisions for [audiences].',
    show: [
      'The software you use, and what you built or answered with it',
      'Outbreaks you worked on and the part you played',
      'Datasets and surveillance systems by name',
      'Reports, dashboards or publications that led to action',
    ],
    skills: [
      [
        'Analysis',
        'Descriptive epidemiology, regression, survey analysis, geographic information systems (GIS)',
      ],
      ['Software', '[R, SAS, Python or Stata], SQL, [Tableau or Power BI], [ArcGIS or QGIS], REDCap'],
      ['Surveillance', 'Case definitions, syndromic surveillance, data quality, outbreak investigation'],
    ],
    creds: ['cph', 'cic', 'nims'],
  },
  {
    id: 'eh',
    name: 'Environmental health specialist',
    a: 'an environmental health specialist',
    sum: 'Inspections, complaints, permits, enforcement and education.',
    summary:
      'Environmental health specialist with [number] years of experience in [program areas, such as retail food, pools and onsite wastewater]. Known for [strength, such as clear reports and steady work with operators].',
    show: [
      'Programs you are authorized to inspect',
      'Inspection numbers and the kinds of facilities',
      'Complaints, enforcement actions and hearings you handled',
      'How you helped operators fix problems for good',
    ],
    skills: [
      [
        'Inspection',
        'Risk-based food inspection, pools and spas, onsite wastewater, body art, vector control',
      ],
      ['Field methods', 'Water and food sampling, complaint investigation, plan review, chain of custody'],
      ['Enforcement', 'Code interpretation, report writing, compliance plans, hearing preparation'],
    ],
    creds: ['rehs', 'cph', 'nims'],
  },
  {
    id: 'educator',
    name: 'Health educator',
    a: 'a health educator',
    sum: 'Programs, outreach, training and health communication.',
    summary:
      'Health educator with [number] years of experience planning and evaluating programs on [topics]. Creates plain-language materials in [languages] and builds partnerships with [kinds of groups].',
    show: [
      'Programs you planned, from needs assessment to evaluation',
      'How many people took part, and what changed for them',
      'Materials you wrote, tested or translated',
      'Policy or environment changes, not only classes',
    ],
    skills: [
      ['Programs', 'Needs assessment, logic models, curriculum development, program evaluation'],
      ['Communication', 'Plain language, social media, community outreach, group facilitation'],
      ['Tools', '[Canva or Adobe], [survey tool], [learning management system]'],
    ],
    creds: ['ches', 'mches', 'cph'],
  },
  {
    id: 'chw',
    name: 'Community health worker',
    a: 'a community health worker',
    sum: 'Outreach, navigation, home visits and advocacy.',
    summary:
      'Community health worker with [number] years of experience connecting [community] to [services]. Trusted for [strength, such as follow-through and knowledge of local resources]. Speaks [languages].',
    show: [
      'Your ties to the community, including unpaid and lived experience you want to share',
      'Languages you speak, read and write',
      'How many people you connected to care, food, housing or insurance',
      'State certification or training hours, if your state has them',
    ],
    skills: [
      ['Community', 'Outreach, health coaching, motivational interviewing, cultural mediation'],
      [
        'Navigation',
        'Insurance enrollment, referrals and follow-up, appointment support, benefits applications',
      ],
      ['Records', 'Confidential documentation, [referral platform or client database]'],
    ],
    creds: ['cph'],
  },
  {
    id: 'dis',
    name: 'Disease intervention specialist',
    a: 'a disease intervention specialist',
    sum: 'Case interviews, partner services and field follow-up.',
    summary:
      'Disease intervention specialist with [number] years of experience in [areas, such as syphilis and HIV partner services]. Skilled in confidential interviews, field work and linking people to treatment.',
    show: [
      'Interviews, partner follow-up and treatment results',
      'Conditions you have worked on',
      'Field work, including hard-to-reach clients',
      'How you protected confidentiality',
    ],
    skills: [
      ['Investigation', 'Case interviews, partner services, contact tracing, record searches'],
      ['Field work', 'Referral delivery, specimen collection, de-escalation, field safety'],
      ['Systems', '[Disease surveillance system], [laboratory portal], confidential documentation'],
    ],
    creds: ['cdi', 'cph', 'nims'],
  },
  {
    id: 'prep',
    name: 'Preparedness coordinator',
    a: 'a preparedness coordinator',
    sum: 'Plans, exercises, responses and partner coordination.',
    summary:
      'Preparedness coordinator with [number] years of experience in planning, exercises and response. Has served as [incident command role] during [kinds of incidents] and managed [grant or program].',
    show: [
      'Incident command roles you have held in real events and exercises',
      'Plans you wrote and after-action items you closed',
      'Work with hospitals, emergency management and schools',
      'Grants, supplies or volunteers you managed',
    ],
    skills: [
      ['Planning', 'Emergency operations plans, continuity of operations, medical countermeasures'],
      ['Exercises', 'HSEEP design and evaluation, after-action reports, improvement plans'],
      ['Response', 'Incident Command System, resource requests, volunteer management, risk communication'],
    ],
    creds: ['nims', 'cph'],
  },
  {
    id: 'manager',
    name: 'Program manager',
    a: 'a program manager',
    sum: 'Staff, budgets, grants and program performance.',
    summary:
      'Public health program manager with [number] years of experience leading [programs]. Has managed budgets of [amount] and teams of [number], with a record of [result].',
    show: [
      'Budget size, funding sources and team size',
      'Grant deliverables met and audits passed',
      'Improvements you led, with before and after figures',
      'How you developed and kept staff',
    ],
    skills: [
      ['Leadership', 'Supervision, hiring, coaching, strategic planning, change management'],
      ['Funding', 'Grant writing, budget management, contract monitoring, federal reporting'],
      ['Performance', 'Quality improvement, performance measures, program evaluation, accreditation'],
    ],
    creds: ['cph', 'mches', 'nims'],
  },
  {
    id: 'admin',
    name: 'Administration and finance',
    a: 'an administration or finance job',
    sum: 'Budgets, contracts, billing, people and records.',
    summary:
      'Administrative and finance professional with [number] years of experience in [government or health settings]. Experienced in [two strengths, such as grant accounting and contract management].',
    show: [
      'Budget, payroll or contract amounts you handled',
      'Audit results and deadlines met',
      'Processes you made faster or more accurate',
      'Systems you know by name',
    ],
    skills: [
      ['Finance', 'Budget preparation, grant accounting, accounts payable, medical billing'],
      ['Administration', 'Contract management, purchasing, records management, board support'],
      ['Software', 'Excel, [financial system], [human resources system], [billing system]'],
    ],
    creds: ['nims'],
  },
  {
    id: 'director',
    name: 'Health officer or director',
    a: 'a health officer or director',
    sum: 'Strategy, policy, governance and leadership of a department.',
    summary:
      'Public health executive with [number] years of leadership, including [number] as [title]. Has led a department of [number] staff and [budget], serving [population].',
    show: [
      'Department size, budget and population served',
      'Work with your governing body and elected officials',
      'Policies adopted, funding won and accreditation status',
      'Leadership in emergencies and public trust',
    ],
    skills: [
      ['Leadership', 'Strategic planning, workforce development, organizational change, succession planning'],
      ['Policy', 'Board relations, public health law, legislative testimony, Health in All Policies'],
      ['Public role', 'Media interviews, crisis communication, coalition leadership, budget advocacy'],
    ],
    creds: ['cph', 'nims'],
  },
  {
    id: 'new',
    name: 'Student or new graduate',
    a: 'your first public health job',
    sum: 'Practicum, coursework, volunteering and jobs in other fields.',
    summary:
      'Recent [degree] graduate with experience in [two areas from a practicum, job or class project]. Skilled in [tools or methods] and ready to support [kind of program] at [kind of organization].',
    show: [
      'Practicum and capstone projects, written like jobs',
      'Customer service, caregiving, military or other work that built useful skills',
      'Software and methods you can use without help',
      'Volunteer work, such as the Medical Reserve Corps',
    ],
    skills: [
      ['Methods', 'Literature review, survey design, data cleaning, [qualitative or quantitative analysis]'],
      ['Software', 'Excel, [R, SAS or Python], [mapping or dashboard tool]'],
      ['Communication', 'Presentations, plain-language writing, teamwork, [languages]'],
    ],
    creds: ['cph', 'ches', 'nims'],
  },
];

/* ---------- phrase bank: [topic, [[phrase, roles], ...]] ---------- */
// Square brackets mark what the writer fills in. The app won't call a resume finished while any remain.
const PHRASES = [
  [
    'Disease control and immunization',
    [
      [
        'Investigated [number] reports of [condition] a year and started [percent] of them within [number] days',
        'nurse dis epi',
      ],
      [
        'Interviewed [number] people with [condition], and located and referred [number] partners or contacts for testing',
        'dis nurse',
      ],
      [
        'Confirmed treatment for [percent] of [condition] cases within [number] days of diagnosis',
        'dis nurse',
      ],
      [
        'Managed directly observed therapy for [number] TB patients, and [percent] completed treatment',
        'nurse chw dis',
      ],
      ['Gave [number] vaccine doses a year at [clinics, schools or community sites]', 'nurse'],
      [
        'Raised [vaccine] coverage from [percent] to [percent] among [group] by [action]',
        'nurse manager educator',
      ],
      [
        'Managed vaccine inventory worth [amount], with [number] doses lost to temperature excursions in [period]',
        'nurse prep admin',
      ],
      [
        'Led the response to [number] outbreaks in [schools, shelters or long-term care], from first report to closure',
        'nurse epi manager dis',
      ],
      ['Advised [number] facilities on infection control during [outbreak or season]', 'nurse epi'],
    ],
  ],
  [
    'Data, surveillance and evaluation',
    [
      [
        'Built a [software] dashboard that [audience] used to [decision], updated [how often]',
        'epi manager new',
      ],
      ['Automated [report] in [R, SAS or Python], cutting preparation time from [time] to [time]', 'epi new'],
      ['Analyzed [dataset] of [number] records to identify [finding], which led to [action]', 'epi new'],
      ['Monitored [surveillance system] each day and followed up [number] alerts a year', 'epi'],
      [
        'Found and corrected [kind of error] in [dataset], raising completeness from [percent] to [percent]',
        'epi admin new',
      ],
      ['Designed the [question] study for an outbreak of [condition] that identified [source]', 'epi'],
      [
        'Led data collection for the community health assessment, including [number] survey responses and [number] focus groups',
        'epi educator manager new',
      ],
      [
        'Evaluated [program] and recommended [number] changes, of which [number] were adopted',
        'epi educator manager new',
      ],
      ['Wrote [number] reports for [audience] in plain language', 'epi educator new'],
    ],
  ],
  [
    'Environmental health',
    [
      ['Completed [number] routine and follow-up inspections a year at [kinds of facilities]', 'eh'],
      [
        'Reduced repeat priority violations by [percent] at [number] food establishments through [action]',
        'eh manager',
      ],
      ['Investigated [number] complaints a year and answered [percent] within [number] business days', 'eh'],
      [
        'Reviewed plans for [number] new or remodeled [facilities] and issued permits within [number] days',
        'eh',
      ],
      ['Collected [water, food or environmental] samples with no chain-of-custody errors in [period]', 'eh'],
      ['Prepared evidence and testified in [number] enforcement hearings', 'eh'],
      ['Trained [number] operators in [topic], in [languages]', 'eh educator'],
      ['Coordinated lead investigations for [number] children with elevated blood lead levels', 'eh nurse'],
    ],
  ],
  [
    'Family and clinical services',
    [
      [
        'Carried a caseload of [number] families in [home visiting program] and completed [percent] of planned visits',
        'nurse chw',
      ],
      ['Screened [number] clients for [need] and connected [percent] of those referred to care', 'nurse chw'],
      ['Helped [number] residents enroll in [Medicaid, CHIP or Marketplace] coverage', 'chw admin'],
      ['Cut the average wait for [service] from [time] to [time] by [change]', 'nurse manager admin'],
      [
        'Coordinated care for [number] children with special health care needs across [number] agencies',
        'nurse chw',
      ],
      ['Provided [service] in [language] to [number] clients a month', 'chw nurse dis'],
      [
        'Distributed [number] naloxone kits and trained [number] people to use them',
        'nurse educator chw manager dis',
      ],
    ],
  ],
  [
    'Outreach and health education',
    [
      [
        'Planned and led [number] [topic] workshops for [number] participants, and [percent] reported [change]',
        'educator chw new',
      ],
      [
        'Created [material] in [languages], tested with [number] community members before release',
        'educator chw new',
      ],
      [
        'Built partnerships with [number] [schools, faith groups or employers] to reach [group]',
        'educator chw manager prep dis',
      ],
      ['Ran a [topic] campaign that reached [number] people and led to [result]', 'educator manager'],
      ['Grew [social media channel] from [number] to [number] followers in [period]', 'educator new'],
      ['Answered [number] community questions a week by phone, text and in person', 'chw educator admin new'],
      ['Recruited and trained [number] volunteers or peer educators', 'educator chw prep manager new'],
      [
        'Helped [city, school or employer] adopt a [topic] policy that covers [number] people',
        'educator manager director',
      ],
    ],
  ],
  [
    'Emergency preparedness and response',
    [
      [
        'Served as [incident command role] for [incident], supporting [number] staff over [number] operational periods',
        'prep manager director nurse epi eh',
      ],
      ['Wrote or updated [number] emergency plans and trained [number] staff to use them', 'prep'],
      [
        'Designed and ran [number] exercises with [number] partner agencies, and closed [percent] of improvement items on time',
        'prep',
      ],
      [
        'Set up a [vaccination or medication] site that served [number] people in [time]',
        'prep nurse manager',
      ],
      [
        'Managed [number] Medical Reserve Corps volunteers, including credential checks and training',
        'prep admin',
      ],
      ['Managed [amount] in preparedness funds and met every reporting deadline', 'prep manager admin'],
      [
        'Supported the response to [incident] by [task], working [number] shifts',
        'new chw admin nurse eh educator dis',
      ],
    ],
  ],
  [
    'Leadership, grants and finance',
    [
      [
        'Supervised [number] staff across [programs], with [percent] retention over [period]',
        'manager director nurse',
      ],
      [
        'Managed a [amount] budget from [number] funding sources, with no audit findings in [period]',
        'manager director admin',
      ],
      ['Wrote or co-wrote grant proposals that won [amount] for [purpose]', 'manager director educator prep'],
      [
        'Led a quality improvement project that [result], measured by [measure]',
        'manager director nurse admin',
      ],
      ['Guided the department to PHAB accreditation by [role or task]', 'director manager admin'],
      [
        'Presented to the [governing body] each [period] and won approval for [policy or budget]',
        'director manager',
      ],
      ['Negotiated and monitored [number] contracts worth [amount]', 'admin manager director'],
      ['Processed [number] invoices a month with [percent] paid on time', 'admin'],
      ['Shortened [process] from [time] to [time] by [change]', 'admin manager'],
      [
        'Led a strategic plan with input from [number] staff and [number] partners, and reported progress every [period]',
        'director manager',
      ],
    ],
  ],
  [
    'Skills from other jobs',
    [
      ['Served [number] customers or patients a day and resolved concerns calmly', 'new chw admin'],
      ['Handled confidential records for [number] clients with no privacy incidents', 'new admin chw'],
      ['Trained [number] new team members in [task]', 'new chw admin'],
      ['Managed schedules for [number] people across [number] sites', 'new admin'],
      ['Interpreted or translated between [language] and [language] for [setting]', 'new chw'],
      ['Completed a practicum at [organization], where I [result]', 'new'],
      ['Presented [project] to [audience], and [what they did with it]', 'new epi educator'],
    ],
  ],
];

/* ---------- cover letter starting points: [when to use it, text] ---------- */
// The app fills in {job} and {org}. Square brackets mark what the writer adds.
const LETTERS = {
  open: [
    [
      'You do this work now',
      'I am applying for the {job} position at {org}. For the past [number] years I have [what you do, such as run immunization clinics] for [community], and I would like to bring that experience to your team.',
    ],
    [
      'You are new to the field',
      'I am applying for the {job} position at {org}. I recently finished [degree or program], where I [project or practicum result], and I am ready to put that training to work.',
    ],
    [
      'You are changing careers',
      'I am applying for the {job} position at {org}. My background is in [field], where I [skill this job also needs]. I am moving into public health because [reason].',
    ],
    [
      'Someone suggested it',
      '[Name], [their role], suggested I apply for the {job} position at {org}. We worked together on [project], and the work you describe is close to what I did there.',
    ],
    [
      'You already work there',
      'I am applying for the {job} position. As [current job title] in [program] for the past [number] years, I know the people {org} serves and the partners you work with.',
    ],
  ],
  fit: [
    [
      'Their plan or priority',
      'I am drawn to {org} because of [a priority from its health improvement plan or website]. In my first months I would like to help by [one specific contribution].',
    ],
    [
      'The community',
      'I care about [community] because [your connection to it]. I have seen [a need or strength there], and I want to work with the people already making progress on it.',
    ],
    [
      'A program you admire',
      'Your [program or campaign] stood out to me because [what it does well]. I have done similar work on [project], and I would be glad to help it grow.',
    ],
  ],
  close: [
    [
      'Simple',
      'Thank you for considering my application. I would welcome the chance to talk about how I can help. You can reach me at [phone or email].',
    ],
    [
      'With your availability',
      'Thank you for your time. I am available for an interview [days or times] and could start [date or notice period].',
    ],
  ],
  // One sentence for each job, about why the work matters.
  role: {
    nurse:
      'I like public health nursing because one good conversation at a clinic or kitchen table can change what happens for a whole family.',
    epi: 'I like epidemiology most when the numbers change a decision, so I build every analysis around the question a program needs answered.',
    eh: 'I see inspections as prevention, and I do my best work when an operator understands the risk well enough to fix it for good.',
    educator:
      'I believe health information only works when people can use it, so I test what I write with the people it is for.',
    chw: 'I know how hard it can be to find help, and I take pride in being the person who stays with someone until they get it.',
    dis: 'People share private things in this work, and I earn that trust by being calm, respectful and careful with what they tell me.',
    prep: 'I believe a plan is only as good as the last time people practiced it together, so I put partners in the room early.',
    manager:
      'I manage so that staff can do their best work, which means clear goals, honest data and quick help when something is stuck.',
    admin:
      'Programs run on accurate budgets, contracts and records, and I like being the person who makes that part reliable.',
    director:
      'I lead by listening to staff and the community first, then being clear about what we will do and how we will know it worked.',
    new: 'I chose public health because I want to solve problems before people get sick, and I learn fastest beside people who do this work every day.',
  },
};

/* ---------- terms to look for in a job posting: label, then other ways it is written ---------- */
// Words in capitals match exactly. Everything else ignores case.
const TERMS = [
  ['Accreditation', 'accredited', 'PHAB'],
  ['Budget management', 'budgeting', 'budget', 'budgets', 'fiscal management'],
  ['Care coordination', 'coordination of care', 'coordinate care'],
  ['Case investigation', 'case investigations', 'case interviews', 'case interviewing', 'investigate cases'],
  ['Case management', 'case manager', 'caseload'],
  ['Chronic disease', 'chronic diseases', 'chronic disease prevention'],
  ['Coalition building', 'coalition', 'coalitions'],
  ['Communicable disease', 'communicable diseases', 'infectious disease', 'infectious diseases'],
  ['Community engagement', 'engage communities', 'community involvement'],
  ['Community health assessment', 'community health needs assessment', 'CHA', 'CHNA'],
  ['Community health improvement plan', 'CHIP plan', 'improvement planning'],
  ['Community outreach', 'outreach'],
  ['Community partnerships', 'partnerships', 'partnership', 'community partners'],
  ['Confidentiality', 'confidential', 'HIPAA'],
  ['Contact tracing', 'contact investigation', 'contact investigations'],
  ['Contract management', 'contracts', 'contract monitoring', 'procurement', 'purchasing'],
  [
    'Cultural responsiveness',
    'cultural competence',
    'cultural humility',
    'culturally responsive',
    'culturally appropriate',
    'CLAS',
  ],
  ['Customer service', 'client service'],
  ['Data analysis', 'analyze data', 'data analytics', 'statistical analysis', 'analyzed', 'biostatistics'],
  ['Data visualization', 'dashboard', 'dashboards', 'visualizations'],
  ['Disease surveillance', 'surveillance', 'syndromic surveillance'],
  ['Electronic health records', 'electronic health record', 'electronic medical record', 'EHR', 'EMR'],
  ['Emergency preparedness', 'emergency response', 'preparedness', 'emergency planning'],
  ['Enforcement', 'code enforcement', 'regulatory compliance'],
  ['Environmental health', 'sanitation', 'sanitarian'],
  ['Epidemiology', 'epidemiologic', 'epidemiological', 'epidemiologist'],
  ['Excel', 'Microsoft Excel', 'spreadsheets'],
  ['Food safety', 'food inspection', 'food inspections', 'food service inspections'],
  ['Geographic information systems (GIS)', 'GIS', 'ArcGIS', 'QGIS', 'mapping'],
  ['Grant management', 'grants management', 'grant administration', 'grant reporting', 'grants'],
  ['Grant writing', 'grant proposals', 'grant applications'],
  ['Group facilitation', 'facilitation', 'facilitate meetings', 'facilitated'],
  ['Harm reduction', 'naloxone', 'syringe services', 'overdose prevention'],
  ['Health communication', 'health communications', 'risk communication', 'public information'],
  ['Health education', 'health educator', 'health promotion', 'health literacy'],
  ['Health equity', 'equity', 'health disparities', 'social determinants of health'],
  ['Health insurance enrollment', 'Medicaid', 'benefits enrollment', 'insurance navigation'],
  ['HIV and STI services', 'HIV', 'STI', 'STD', 'syphilis', 'sexually transmitted'],
  ['Home visiting', 'home visits', 'home visitation'],
  ['Immunization', 'immunizations', 'vaccination', 'vaccinations', 'vaccines', 'vaccine'],
  ['Incident Command System', 'ICS', 'NIMS', 'incident command', 'emergency operations center'],
  ['Infection control', 'infection prevention'],
  ['Inspections', 'inspection', 'inspector', 'inspect'],
  ['Language access', 'interpreter', 'interpreters', 'translation', 'bilingual'],
  ['Laboratory samples', 'specimen collection', 'sampling', 'phlebotomy', 'specimens'],
  ['Lead poisoning prevention', 'blood lead', 'lead hazard'],
  ['Maternal and child health', 'maternal', 'prenatal', 'MCH', 'WIC'],
  ['Medical Reserve Corps', 'MRC', 'volunteer management'],
  ['Mental health', 'behavioral health', 'suicide prevention'],
  ['Motivational interviewing', 'health coaching'],
  ['Outbreak investigation', 'outbreak', 'outbreaks', 'outbreak response'],
  ['Patient navigation', 'navigation', 'referrals', 'referral', 'linkage to care'],
  ['Performance management', 'performance measures', 'performance measurement', 'key performance indicators'],
  ['Plain language', 'easy to read', 'plain-language'],
  ['Policy development', 'policy', 'policies', 'policy analysis', 'legislation'],
  ['Power BI', 'PowerBI'],
  ['Program evaluation', 'evaluation', 'evaluate programs', 'logic models'],
  [
    'Program management',
    'program planning',
    'program development',
    'program coordination',
    'manage programs',
  ],
  ['Project management', 'project manager', 'project planning', 'PMP'],
  ['Public speaking', 'presentations', 'presentation', 'presented'],
  ['Python', 'pandas'],
  ['Quality improvement', 'continuous improvement', 'process improvement', 'QI'],
  [
    'R programming',
    'RStudio',
    'R software',
    'in R',
    'using R',
    'R and',
    'R or',
    'R, SAS',
    'SAS, R',
    'SAS or R',
  ],
  ['REDCap', 'REDCap surveys'],
  ['Report writing', 'write reports', 'technical writing', 'written reports', 'reports'],
  ['SAS', 'SAS programming'],
  ['SQL', 'relational databases'],
  ['Social media', 'social media campaigns'],
  ['Spanish', 'bilingual Spanish'],
  ['Strategic planning', 'strategic plan'],
  ['Supervision', 'supervise', 'supervised', 'supervisory', 'lead a team', 'staff management'],
  ['Survey design', 'surveys', 'survey', 'questionnaire', 'questionnaires'],
  ['Tableau', 'Tableau dashboards'],
  ['Teamwork', 'multidisciplinary', 'interdisciplinary', 'team member', 'collaboration', 'collaborate'],
  ['Tobacco prevention', 'tobacco', 'tobacco cessation', 'vaping'],
  ['Training and curriculum', 'curriculum', 'train staff', 'trainings', 'training'],
  ['Tuberculosis (TB)', 'tuberculosis', 'TB', 'directly observed therapy'],
  ['Vaccine storage and handling', 'cold chain', 'vaccine storage'],
  ['Water and wastewater', 'drinking water', 'wastewater', 'septic', 'water quality'],
  ['CPH credential', 'CPH', 'Certified in Public Health'],
  ['CHES or MCHES credential', 'CHES', 'MCHES', 'Certified Health Education Specialist'],
  [
    'REHS or RS credential',
    'REHS',
    'REHS/RS',
    'Registered Environmental Health Specialist',
    'Registered Sanitarian',
  ],
  ['RN license', 'registered nurse', 'RN', 'nursing license', 'BSN'],
  ['CIC credential', 'CIC', 'Certified in Infection Control'],
  ['CHW certification', 'certified community health worker', 'community health worker', 'promotora', 'CHW'],
  ['Master’s degree', "master's degree", 'MPH', 'Master of Public Health', 'MSPH', 'MHA'],
  ['Driver’s license', "driver's license", 'driver license', 'valid license to drive'],
];

/* ---------- references ---------- */
const SRC = {
  opm: [
    'Agency Guidance on the Two-Page Limit on Resume Length',
    'U.S. Office of Personnel Management',
    'Guidance',
    'https://www.opm.gov/policy-data-oversight/hiring-information/merit-hiring-plan-resources/agency-guidance-on-the-two-page-limit-on-resume-length',
  ],
  applicant: [
    'Applicant Guidance on the Two-Page Resume Limit',
    'U.S. Office of Personnel Management',
    'Guidance',
    'https://www.fs.usda.gov/media/260143',
  ],
  nist: [
    'Federal resume tips',
    'National Institute of Standards and Technology',
    'Guidance',
    'https://www.nist.gov/careers/application-tips/section-4-resume-tips',
  ],
  usajobs: [
    'What should I leave out of my resume?',
    'USAJOBS Help Center',
    'Guidance',
    'https://help.usajobs.gov/faq/application/documents/resume/what-to-leave-out',
  ],
  wcag: ['Web Content Accessibility Guidelines 2.1', 'W3C', 'Standard', 'https://www.w3.org/TR/WCAG21/'],
  pac: ['PAC, the PDF Accessibility Checker', 'axes4', 'Tool', 'https://pac.pdf-accessibility.org/'],
};

/* ---------- example resumes; the people and organizations are invented ---------- */
const EXAMPLES = {
  nurse: {
    label: 'Public health nurse',
    name: 'Example: public health nurse',
    role: 'nurse',
    setting: 'local',
    basics: {
      name: 'Jordan Rivera',
      creds: 'BSN, RN, CPH',
      city: 'Cedar Falls, Iowa',
      phone: '(319) 555-0142',
      email: 'jordan.rivera@example.com',
      link: 'https://www.linkedin.com/in/example',
    },
    summary:
      'Public health nurse with 9 years of experience in immunizations, communicable disease follow-up and home visiting. Leads clinics that reach rural and Spanish-speaking families. Bilingual in English and Spanish.',
    work: [
      {
        title: 'Public Health Nurse II',
        org: 'Cedar County Health Department',
        place: 'Cedar Falls, Iowa',
        start: '2021-03',
        end: '',
        now: true,
        bullets: [
          'Lead 4 immunization clinics a month that gave 6,200 doses in 2025, including evening clinics for farmworkers',
          'Raised second-dose MMR coverage among kindergartners from 88% to 95% in 2 years by working with 11 schools',
          'Manage directly observed therapy for 8 to 12 TB patients a year, and every patient since 2022 has completed treatment',
          'Train and mentor 5 nurses in vaccine storage, case investigation and use of interpreters',
        ],
      },
      {
        title: 'Community Health Nurse',
        org: 'Prairie Family Partners',
        place: 'Waterloo, Iowa',
        start: '2017-06',
        end: '2021-02',
        bullets: [
          'Carried a caseload of 25 families in a nurse home visiting program and completed 92% of planned visits',
          'Screened 300 parents a year for depression and connected 8 in 10 of those referred to care',
          'Wrote a safe sleep handout in English and Spanish, tested with 20 parents, that 3 hospitals now use',
        ],
      },
    ],
    respond: [
      {
        title: 'Vaccination Site Supervisor',
        org: 'Regional respiratory virus response',
        place: '',
        start: '2024-10',
        end: '2024-12',
        bullets: [
          'Supervised 14 staff and volunteers at a drive-through site that served 2,900 people in 9 days',
        ],
      },
    ],
    edu: [
      {
        degree: 'Bachelor of Science in Nursing',
        school: 'Northern Plains University',
        place: 'Ames, Iowa',
        year: '2017',
        note: '',
      },
    ],
    certs: [
      { name: 'Registered Nurse (RN)', org: 'Iowa Board of Nursing', date: '', exp: '2028-05' },
      {
        name: 'Certified in Public Health (CPH)',
        org: 'National Board of Public Health Examiners',
        date: '2022',
        exp: '',
      },
      { name: 'ICS-100, ICS-200 and IS-700', org: 'FEMA', date: '2021', exp: '' },
    ],
    skills: [
      {
        k: 'Clinical',
        v: 'Immunization, TB case management, vaccine storage and handling, care coordination',
      },
      {
        k: 'Community',
        v: 'Home visiting, motivational interviewing, health education, school partnerships',
      },
      { k: 'Systems', v: 'Immunization registry, electronic health record, disease surveillance system' },
    ],
    langs: 'Spanish (fluent, spoken and written)',
    letter: {
      job: 'Immunization Program Coordinator',
      org: 'Blackhawk Valley Public Health',
      person: 'Dana Whitfield',
      about: 'Nursing Division Manager',
      address: '200 River Street\nWaterloo, Iowa 50701',
      open: 'I am applying for the Immunization Program Coordinator position at Blackhawk Valley Public Health. For the past five years I have led clinics and school vaccine work in the next county, and I would like to bring that experience to your team.',
      proof:
        'At Cedar County Health Department, I raised second-dose MMR coverage among kindergartners from 88% to 95% in two years. The change came from sitting down with staff at 11 schools, learning why families missed doses, and adding evening clinics close to where they work.\n\nI also train nurses in vaccine storage and lead four clinics a month, which gave 6,200 doses in 2025. Because I speak Spanish, I can often answer a parent’s question on the spot.',
      fit: 'Your health improvement plan puts rural vaccine access first. I have built that kind of outreach with farm employers and churches, and I would start by asking your partners what has worked so far.',
      close:
        'Thank you for considering my application. I would welcome the chance to talk about how I can help. You can reach me at (319) 555-0142.',
    },
  },
  grad: {
    label: 'New graduate',
    name: 'Example: new graduate',
    role: 'new',
    style: 'compact',
    setting: 'local',
    basics: {
      name: 'Amara Okafor',
      creds: 'MPH',
      city: 'Columbus, Ohio',
      phone: '(614) 555-0177',
      email: 'amara.okafor@example.com',
      link: '',
    },
    summary:
      'Recent Master of Public Health graduate with practicum experience in overdose surveillance and 3 years in customer service. Uses R and Tableau to turn local data into clear reports.',
    projects: [
      {
        title: 'Epidemiology Practicum Student',
        org: 'Lakeside City Health Department',
        place: 'Columbus, Ohio',
        start: '2026-01',
        end: '2026-05',
        bullets: [
          'Cleaned and linked 3 years of emergency department and death records, covering 4,100 overdose events',
          'Built a Tableau dashboard that the overdose response team uses each week to place naloxone boxes',
          'Presented findings to 30 members of the county overdose review board',
        ],
      },
      {
        title: 'Community Health Assessment, Graduate Team Project',
        org: 'Great Lakes State University',
        place: '',
        start: '2025-08',
        end: '2025-12',
        bullets: [
          'Designed a 15-question survey with 2 neighborhood groups and collected 212 responses in English and Somali',
        ],
      },
    ],
    work: [
      {
        title: 'Shift Lead',
        org: 'Buckeye Pharmacy and Market',
        place: 'Columbus, Ohio',
        start: '2022-06',
        end: '2025-07',
        bullets: [
          'Helped about 120 customers a day, including people with questions about insurance and refills',
          'Trained 9 new team members in privacy rules and customer service',
        ],
      },
    ],
    edu: [
      {
        degree: 'Master of Public Health, Epidemiology',
        school: 'Great Lakes State University',
        place: 'Columbus, Ohio',
        year: '2026',
        note: 'Capstone: Where naloxone boxes are used most',
      },
      {
        degree: 'Bachelor of Arts, Sociology',
        school: 'Great Lakes State University',
        place: 'Columbus, Ohio',
        year: '2022',
        note: '',
      },
    ],
    skills: [
      { k: 'Analysis', v: 'Descriptive epidemiology, survey design, data cleaning, record linkage' },
      { k: 'Software', v: 'R, Tableau, Excel, REDCap' },
      { k: 'Communication', v: 'Plain-language writing, presentations, customer service' },
    ],
    vol: [
      {
        title: 'Volunteer',
        org: 'Franklin Area Medical Reserve Corps',
        place: 'Columbus, Ohio',
        start: '2024-09',
        end: '',
        now: true,
        bullets: ['Greeted and registered more than 600 people at 7 community flu clinics'],
      },
    ],
    langs: '',
    letter: {
      job: 'Epidemiologist I',
      org: 'Scioto Ridge Health District',
      open: 'I am applying for the Epidemiologist I position at Scioto Ridge Health District. I recently finished a Master of Public Health, where I helped a city health department understand three years of overdose data, and I am ready to put that training to work.',
      proof:
        'During my practicum at Lakeside City Health Department, I cleaned and linked records for 4,100 overdose events. I then built a Tableau dashboard that the response team opens each week to decide where naloxone boxes should go. Presenting it to 30 review board members taught me to lead with the answer and keep the method ready for questions.\n\nBefore graduate school I spent three years as a pharmacy shift lead. Helping about 120 people a day showed me how confusing health information can be, and it still shapes how I write.',
      fit: 'I am drawn to your district because you publish your data in plain language every month. I would like to help keep that work going and make it easier for partners to use.',
      close:
        'Thank you for your time. I would be glad to walk you through the dashboard. You can reach me at (614) 555-0177.',
    },
  },
};
