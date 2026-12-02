import { SectionType } from '../src/data/syllabus';

export interface SeedQuestionInput {
  id: string;
  subject: string;
  chapter: string;
  section_type: SectionType;
  question_text: string;
  options: [string, string, string, string];
  correct_index: number;
  explanation: string;
  source_year?: string;
}

export const SEED_QUESTIONS: SeedQuestionInput[] = [
  // Accountancy
  {
    id: 'seed-acc-1',
    subject: 'Accountancy',
    chapter: 'Accounting for Partnership Firms – Basic Concepts',
    section_type: 'Quiz',
    question_text:
      'In the absence of a partnership deed, what is the rate of interest allowed on a partner’s loan to the firm?',
    options: ['6% per annum', '5% per annum', '10% per annum', 'No interest is allowed'],
    correct_index: 0,
    explanation:
      'Under the Indian Partnership Act, 1932, when there is no partnership deed, a partner who advances a loan to the firm is entitled to interest at 6% per annum.',
    source_year: 'Practice Set',
  },
  {
    id: 'seed-acc-2',
    subject: 'Accountancy',
    chapter: 'Reconstitution of a Partnership Firm – Admission of a Partner',
    section_type: 'Christmas Exam',
    question_text:
      'When a new partner brings cash for goodwill, which account is credited if old partners sacrifice in their old ratio?',
    options: [
      'Old Partners’ Capital Accounts in sacrificing ratio',
      'New Partner’s Capital Account',
      'Revaluation Account',
      'Profit and Loss Appropriation Account',
    ],
    correct_index: 0,
    explanation:
      'Premium for goodwill brought by the incoming partner compensates existing partners for their sacrifice and is credited to their Capital Accounts in the sacrificing ratio.',
    source_year: 'Christmas 2024',
  },
  {
    id: 'seed-acc-3',
    subject: 'Accountancy',
    chapter: 'Reconstitution of a Partnership Firm – Retirement/Death of a Partner',
    section_type: 'Model Exam',
    question_text:
      'How is the gaining ratio calculated on the retirement of a partner?',
    options: [
      'New Ratio − Old Ratio',
      'Old Ratio − New Ratio',
      'Sacrificing Ratio + Old Ratio',
      'Equal Ratio among remaining partners',
    ],
    correct_index: 0,
    explanation:
      'Gaining ratio measures the increase in the profit share of continuing partners: Gaining Ratio = New Profit Sharing Ratio − Old Profit Sharing Ratio.',
    source_year: 'Model 2025',
  },
  {
    id: 'seed-acc-4',
    subject: 'Accountancy',
    chapter: 'Dissolution of a Partnership Firm',
    section_type: 'Public Exam',
    question_text:
      'On dissolution of a firm, Realisation Account is a:',
    options: [
      'Nominal Account',
      'Real Account',
      'Personal Account',
      'Suspense Account',
    ],
    correct_index: 0,
    explanation:
      'Realisation Account records profits or losses arising from the sale of assets and settlement of liabilities on dissolution, making it a Nominal Account.',
    source_year: 'HSE March 2024',
  },

  // Computerised Accounting
  {
    id: 'seed-ca-acc-1',
    subject: 'Computerised Accounting',
    chapter: 'Overview of Computerised Accounting System',
    section_type: 'Quiz',
    question_text:
      'Which of the following is NOT a pillar/component of a Computerised Accounting System?',
    options: ['Manual Ledger Folio', 'Procedure', 'Data', 'People'],
    correct_index: 0,
    explanation:
      'The core components of a Computerised Accounting System are Hardware, Software, People, Procedures, and Data—not a physical Manual Ledger Folio.',
    source_year: 'Practice Set',
  },
  {
    id: 'seed-ca-acc-2',
    subject: 'Computerised Accounting',
    chapter: 'Recording Accounting Transactions',
    section_type: 'Christmas Exam',
    question_text:
      'In GNU Khata / Tally-style accounting software, which voucher is used to record cash deposited into a bank?',
    options: ['Contra Voucher', 'Payment Voucher', 'Receipt Voucher', 'Journal Voucher'],
    correct_index: 0,
    explanation:
      'Contra vouchers (F4) are specifically used for cash-to-bank, bank-to-cash, and bank-to-bank internal fund transfers.',
    source_year: 'Christmas 2024',
  },
  {
    id: 'seed-ca-acc-3',
    subject: 'Computerised Accounting',
    chapter: 'Creating Accounting Masters',
    section_type: 'Model Exam',
    question_text:
      'Under which default group should "Furniture and Fixtures" be classified while creating a ledger?',
    options: ['Fixed Assets', 'Current Assets', 'Direct Expenses', 'Indirect Incomes'],
    correct_index: 0,
    explanation:
      'Long-term tangible assets used in business operations such as Furniture and Fixtures belong to the Fixed Assets primary group.',
    source_year: 'Model 2025',
  },
  {
    id: 'seed-ca-acc-4',
    subject: 'Computerised Accounting',
    chapter: 'Generating Accounting Reports',
    section_type: 'Public Exam',
    question_text:
      'Which report shows the financial position (Assets and Liabilities) of a company as on a specific date?',
    options: ['Balance Sheet', 'Trial Balance', 'Day Book', 'Cash Flow Statement'],
    correct_index: 0,
    explanation:
      'A Balance Sheet summarises Assets, Liabilities, and Capital on a specific closing date, reflecting financial position.',
    source_year: 'HSE March 2024',
  },

  // Business Studies
  {
    id: 'seed-bs-1',
    subject: 'Business Studies',
    chapter: 'Nature and Significance of Management',
    section_type: 'Quiz',
    question_text:
      'Which force binds all other functions of management together and is known as the essence of management?',
    options: ['Coordination', 'Planning', 'Controlling', 'Staffing'],
    correct_index: 0,
    explanation:
      'Coordination synchronises the activities of different departments across planning, organising, staffing, directing, and controlling.',
    source_year: 'Practice Set',
  },
  {
    id: 'seed-bs-2',
    subject: 'Business Studies',
    chapter: 'Principles of Management',
    section_type: 'Christmas Exam',
    question_text:
      'Who proposed the 14 Principles of Management?',
    options: ['Henri Fayol', 'F.W. Taylor', 'Peter Drucker', 'Elton Mayo'],
    correct_index: 0,
    explanation:
      'Henri Fayol, known as the Father of General Management, formulated 14 universal principles of administrative management.',
    source_year: 'Christmas 2024',
  },
  {
    id: 'seed-bs-3',
    subject: 'Business Studies',
    chapter: 'Financial Markets',
    section_type: 'Model Exam',
    question_text:
      'Treasury Bills (T-Bills) are instruments traded in which market?',
    options: ['Money Market', 'Capital Market', 'Primary Equity Market', 'Commodity Spot Market'],
    correct_index: 0,
    explanation:
      'Treasury Bills are short-term borrowing instruments issued by the RBI on behalf of the Government of India and belong to the Money Market.',
    source_year: 'Model 2025',
  },
  {
    id: 'seed-bs-4',
    subject: 'Business Studies',
    chapter: 'Consumer Protection',
    section_type: 'Public Exam',
    question_text:
      'Under the Consumer Protection Act 2019, what is the pecuniary jurisdiction of the District Commission for value of goods or services paid as consideration?',
    options: [
      'Up to ₹50 lakh (or as notified up to ₹1 crore under 2019 Act)',
      'Above ₹10 crore only',
      'Up to ₹5 lakh only',
      'Unlimited jurisdiction',
    ],
    correct_index: 0,
    explanation:
      'Under the Consumer Protection Act 2019 (and updated rules), the District Commission handles complaints up to ₹50 lakh (originally ₹1 crore in the 2019 Act text), State Commission above that up to ₹2 crore/₹10 crore, and National Commission above.',
    source_year: 'HSE March 2024',
  },

  // Economics
  {
    id: 'seed-eco-1',
    subject: 'Economics',
    chapter: 'National Income Accounting',
    section_type: 'Quiz',
    question_text:
      'Which identity correctly connects GDP at Market Price to GDP at Factor Cost?',
    options: [
      'GDP_FC = GDP_MP − Net Indirect Taxes',
      'GDP_FC = GDP_MP + Net Indirect Taxes',
      'GDP_FC = GNP_MP − Depreciation',
      'GDP_FC = NDP_MP + NFIA',
    ],
    correct_index: 0,
    explanation:
      'Factor cost excludes net indirect taxes (Indirect Taxes − Subsidies), so GDP at Factor Cost = GDP at Market Price − Net Indirect Taxes.',
    source_year: 'Practice Set',
  },
  {
    id: 'seed-eco-2',
    subject: 'Economics',
    chapter: 'Money and Banking',
    section_type: 'Christmas Exam',
    question_text:
      'If the Cash Reserve Ratio (CRR) is 20%, what is the value of the money multiplier (assuming no other leakages)?',
    options: ['5', '20', '4', '0.2'],
    correct_index: 0,
    explanation:
      'Money Multiplier = 1 / LRR = 1 / 0.20 = 5.',
    source_year: 'Christmas 2024',
  },
  {
    id: 'seed-eco-3',
    subject: 'Economics',
    chapter: 'Determination of Income and Employment',
    section_type: 'Model Exam',
    question_text:
      'If Marginal Propensity to Consume (MPC) is 0.8, what is the value of the Investment Multiplier (k)?',
    options: ['5', '4', '0.8', '1.25'],
    correct_index: 0,
    explanation:
      'Investment Multiplier k = 1 / (1 − MPC) = 1 / (1 − 0.8) = 1 / 0.2 = 5.',
    source_year: 'Model 2025',
  },
  {
    id: 'seed-eco-4',
    subject: 'Economics',
    chapter: 'Government Budget and the Economy',
    section_type: 'Public Exam',
    question_text:
      'Primary Deficit is equal to:',
    options: [
      'Fiscal Deficit − Interest Payments',
      'Revenue Deficit − Capital Expenditure',
      'Total Expenditure − Total Receipts',
      'Fiscal Deficit + Interest Payments',
    ],
    correct_index: 0,
    explanation:
      'Primary Deficit measures the borrowing requirement of the government excluding interest obligations on past debt: Primary Deficit = Fiscal Deficit − Interest Payments.',
    source_year: 'HSE March 2024',
  },

  // Computer Application (Commerce)
  {
    id: 'seed-comp-1',
    subject: 'Computer Application (Commerce)',
    chapter: 'Review of C++ Programming',
    section_type: 'Quiz',
    question_text:
      'Which C++ statement immediately exits the innermost loop or switch block?',
    options: ['break;', 'continue;', 'return 0;', 'goto next;'],
    correct_index: 0,
    explanation:
      'The break statement terminates the enclosing loop or switch immediately, whereas continue skips only the remaining statements of the current iteration.',
    source_year: 'Practice Set',
  },
  {
    id: 'seed-comp-2',
    subject: 'Computer Application (Commerce)',
    chapter: 'Web Designing Using HTML',
    section_type: 'Christmas Exam',
    question_text:
      'Which HTML tag is used to create a drop-down selection list inside a form?',
    options: ['<select>', '<input type="list">', '<dropdown>', '<optionlist>'],
    correct_index: 0,
    explanation:
      'The <select> element defines a drop-down list, with nested <option> elements representing each choice.',
    source_year: 'Christmas 2024',
  },
  {
    id: 'seed-comp-3',
    subject: 'Computer Application (Commerce)',
    chapter: 'Structured Query Language (SQL)',
    section_type: 'Model Exam',
    question_text:
      'Which SQL command belongs to DML (Data Manipulation Language)?',
    options: ['INSERT', 'CREATE', 'ALTER', 'DROP'],
    correct_index: 0,
    explanation:
      'INSERT, UPDATE, DELETE, and SELECT (DQL/DML) manipulate table data, whereas CREATE, ALTER, and DROP are DDL commands.',
    source_year: 'Model 2025',
  },
  {
    id: 'seed-comp-4',
    subject: 'Computer Application (Commerce)',
    chapter: 'Client Side Scripting Using JavaScript',
    section_type: 'Public Exam',
    question_text:
      'In JavaScript, which operator checks both value and data type equality?',
    options: ['===', '==', '=', '!='],
    correct_index: 0,
    explanation:
      'The strict equality operator (===) compares both value and data type without performing implicit type conversion.',
    source_year: 'HSE March 2024',
  },

  // English
  {
    id: 'seed-eng-1',
    subject: 'English',
    chapter: 'The 3Ls of Empowerment',
    section_type: 'Quiz',
    question_text:
      'What do the "3Ls" stand for in Christine Lagarde’s speech "The 3Ls of Empowerment"?',
    options: [
      'Learning, Labour, and Leadership',
      'Law, Liberty, and Literacy',
      'Language, Logic, and Learning',
      'Labour, Land, and Leadership',
    ],
    correct_index: 0,
    explanation:
      'Christine Lagarde identifies Learning, Labour, and Leadership as the three essential pillars of women’s economic empowerment.',
    source_year: 'Practice Set',
  },
  {
    id: 'seed-eng-2',
    subject: 'English',
    chapter: 'Any Woman',
    section_type: 'Christmas Exam',
    question_text:
      'In Katharine Tynan’s poem "Any Woman", what metaphor does the mother use for herself in the opening line?',
    options: [
      'The pillars of the house',
      'The roof above the garden',
      'A lamp in the courtyard',
      'A river beside the hearth',
    ],
    correct_index: 0,
    explanation:
      'The speaker begins with "I am the pillars of the house", emphasising how the mother holds the family structure together.',
    source_year: 'Christmas 2024',
  },
  {
    id: 'seed-eng-3',
    subject: 'English',
    chapter: 'Amigo Brothers',
    section_type: 'Model Exam',
    question_text:
      'Why do Antonio Cruz and Felix Vargas decide to separate for a week before the Golden Gloves championship bout?',
    options: [
      'To train independently and stay focused without emotional distraction',
      'Because they had a permanent quarrel over money',
      'Because their coach banned them from speaking forever',
      'Because Antonio moved to another city permanently',
    ],
    correct_index: 0,
    explanation:
      'Both friends agree to train separately before the fight so their close friendship will not weaken their focus in the ring.',
    source_year: 'Model 2025',
  },
  {
    id: 'seed-eng-4',
    subject: 'English',
    chapter: 'The Hour of Truth',
    section_type: 'Public Exam',
    question_text:
      'Who offers Robert Baldwin a hundred thousand dollars to say "I don’t remember" during the trial?',
    options: ['John Gresham', 'Mr. Marshall', 'Evie Baldwin', 'Donovan'],
    correct_index: 0,
    explanation:
      'John Gresham, the bank president and Baldwin’s longtime friend, tries to bribe Baldwin with $100,000 to protect himself at trial.',
    source_year: 'HSE March 2024',
  },

  // Malayalam (Second Language)
  {
    id: 'seed-mal-1',
    subject: 'Malayalam (Second Language)',
    chapter: 'കണ്ണാടി കാണ്മോളവും',
    section_type: 'Quiz',
    question_text:
      '‘കണ്ണാടി കാണ്മോളവും’ എന്ന പാഠഭാഗം ഏത് കൃതിയിൽ നിന്നെടുത്തതാണ്?',
    options: [
      'കൃഷ്ണഗാഥ',
      'അദ്ധ്യാത്മരാമായണം കിളിപ്പാട്ട്',
      'നളചരിതം ആട്ടക്കഥ',
      'തുഞ്ചത്തെഴുത്തച്ഛന്റെ ഹരിനാമകീർത്തനം',
    ],
    correct_index: 0,
    explanation:
      'ചെറുശ്ശേരി നമ്പൂതിരിയുടെ ‘കൃഷ്ണഗാഥ’ എന്ന മഹാകാവ്യത്തിൽ നിന്നുള്ള ഭാഗമാണ് ‘കണ്ണാടി കാണ്മോളവും’.',
    source_year: 'Practice Set',
  },
  {
    id: 'seed-mal-2',
    subject: 'Malayalam (Second Language)',
    chapter: 'പ്രകാശം ജലം പോലെ ആണ്',
    section_type: 'Christmas Exam',
    question_text:
      '‘പ്രകാശം ജലം പോലെ ആണ്’ എന്ന കഥയുടെ രചയിതാവ് ആരാണ്?',
    options: [
      'ഗബ്രിയേൽ ഗാർസിയ മാർക്വേസ്',
      'ഒ.വി. വിജയൻ',
      'വൈക്കം മുഹമ്മദ് ബഷീർ',
      'പാബ്ലോ നെരൂദ',
    ],
    correct_index: 0,
    explanation:
      'നോബൽ സമ്മാന ജേതാവായ ഗബ്രിയേൽ ഗാർസിയ മാർക്വേസിന്റെ പ്രശസ്തമായ ചെറുകഥയാണ് ‘പ്രകാശം ജലം പോലെ ആണ്’ (Light is Like Water).',
    source_year: 'Christmas 2024',
  },
  {
    id: 'seed-mal-3',
    subject: 'Malayalam (Second Language)',
    chapter: 'കിരാതവൃത്തം',
    section_type: 'Model Exam',
    question_text:
      '‘കിരാതവൃത്തം’ എന്ന കവിത രചിച്ച കവി ആരാണ്?',
    options: [
      'കടമ്മനിട്ട രാമകൃഷ്ണൻ',
      'കുമാരനാശാൻ',
      'ചങ്ങമ്പുഴ കൃഷ്ണപിള്ള',
      'ഒ.എൻ.വി. കുറുപ്പ്',
    ],
    correct_index: 0,
    explanation:
      'പ്രകൃതിയും മനുഷ്യനും തമ്മിലുള്ള സംഘർഷം പ്രമേയമാക്കിയ ‘കിരാതവൃത്തം’ കടമ്മനിട്ട രാമകൃഷ്ണന്റെ പ്രശസ്ത കവിതയാണ്.',
    source_year: 'Model 2025',
  },
  {
    id: 'seed-mal-4',
    subject: 'Malayalam (Second Language)',
    chapter: 'അവകാശങ്ങളുടെ പ്രശ്നം',
    section_type: 'Public Exam',
    question_text:
      '‘അവകാശങ്ങളുടെ പ്രശ്നം’ എന്ന കഥയിലൂടെ വൈക്കം മുഹമ്മദ് ബഷീർ പ്രധാനമായും ആവിഷ്കരിക്കുന്നത് എന്ത്?',
    options: [
      'ഭൂമിയിലെ സർവ്വ ജീവജാലങ്ങൾക്കും ജീവിക്കാനുള്ള തുല്യ അവകാശം',
      'നഗരജീവിതത്തിന്റെ വേഗത',
      'പഴയകാല വ്യാപാര ബന്ധങ്ങൾ',
      'രാജഭരണത്തിന്റെ മഹത്വം',
    ],
    correct_index: 0,
    explanation:
      'ഭൂമി മനുഷ്യന്റേതു മാത്രമല്ല, എല്ലാ ജീവജാലങ്ങൾക്കും അവകാശപ്പെട്ടതാണെന്ന പാരിസ്ഥിതിക ദർശനമാണ് ബഷീർ ഈ കഥയിലൂടെ പങ്കുവയ്ക്കുന്നത്.',
    source_year: 'HSE March 2024',
  },
];
