import { formatCents } from "./money.ts";
import { deriveConditions, fieldsOf, type DocumentRecord, type FieldRecord, type LoanRecord } from "./model.ts";

interface Seed {
  id: string;
  borrower: string;
  property: string;
  program?: string;
  amount: number;
  price: number;
  appraised?: number;
  rate: number;
  escrow: number;
  debts: number;
  income: number;
  /** What the extraction read, when it differs from what is printed. */
  incomeRead?: number;
  balance: number;
  employer: string;
  bank: string;
  daysToClose: number;
  /** How many conditions are already cleared. */
  progress: number;
}

// All people, addresses and companies are invented.
const seeds: Seed[] = [
  {
    id: "2041",
    borrower: "Marisol Vance",
    property: "18 Tamarack Lane, Duluth, MN",
    amount: 408_000,
    price: 510_000,
    rate: 6.375,
    escrow: 612,
    debts: 980,
    income: 9_150,
    incomeRead: 9_750,
    balance: 131_480.22,
    employer: "Northlight Dental Group",
    bank: "Harbor Street Bank",
    daysToClose: 9,
    progress: 0,
  },
  {
    id: "2037",
    borrower: "Theo Abernathy",
    property: "702 Quarry Road, Barre, VT",
    amount: 276_000,
    price: 345_000,
    rate: 6.25,
    escrow: 540,
    debts: 410,
    income: 7_480,
    balance: 96_210.4,
    employer: "Granite Valley Schools",
    bank: "Barre Savings",
    daysToClose: 3,
    progress: 8,
  },
  {
    id: "2029",
    borrower: "Priyanka Oduya",
    property: "55 Saltgrass Court, Beaufort, SC",
    amount: 522_500,
    price: 550_000,
    rate: 6.5,
    escrow: 890,
    debts: 640,
    income: 13_900,
    balance: 58_900,
    employer: "Low Country Imaging",
    bank: "Palmetto Mutual",
    daysToClose: 12,
    progress: 4,
  },
  {
    id: "2044",
    borrower: "Jonah Whitlock",
    property: "9 Cooper Alley, Galena, IL",
    amount: 198_000,
    price: 264_000,
    rate: 6.125,
    escrow: 388,
    debts: 215,
    income: 6_050,
    balance: 84_300.75,
    employer: "Riverbend Press",
    bank: "Lead Mine Credit Union",
    daysToClose: 21,
    progress: 2,
  },
  {
    id: "2018",
    borrower: "Camila Rosqvist",
    property: "1310 Alder Street, Astoria, OR",
    amount: 361_600,
    price: 452_000,
    rate: 6.375,
    escrow: 575,
    debts: 720,
    income: 10_200,
    balance: 118_020,
    employer: "Columbia Bar Pilots",
    bank: "Harbor Street Bank",
    daysToClose: 1,
    progress: 12,
  },
  {
    id: "2033",
    borrower: "Desmond Achterberg",
    property: "27 Mill Pond Way, Pella, IA",
    amount: 232_000,
    price: 290_000,
    appraised: 281_000,
    rate: 6.25,
    escrow: 460,
    debts: 350,
    income: 6_900,
    balance: 79_640.1,
    employer: "Tulip City Windows",
    bank: "Lead Mine Credit Union",
    daysToClose: 6,
    progress: 5,
  },
  {
    id: "2046",
    borrower: "Ingrid Balcazar",
    property: "480 Mesa Verde Drive, Gallup, NM",
    amount: 180_000,
    price: 225_000,
    rate: 6.5,
    escrow: 330,
    debts: 505,
    income: 5_400,
    balance: 55_100,
    employer: "Red Mesa Clinic",
    bank: "Four Corners Bank",
    daysToClose: 28,
    progress: 0,
  },
  {
    id: "2025",
    borrower: "Wes Fairbanks",
    property: "3 Lantern Hill, Rockport, ME",
    amount: 448_000,
    price: 560_000,
    rate: 6.25,
    escrow: 710,
    debts: 890,
    income: 11_750,
    balance: 152_700.9,
    employer: "Penobscot Boatworks",
    bank: "Barre Savings",
    daysToClose: 4,
    progress: 10,
  },
];

const dollars = (n: number) => formatCents(Math.round(n * 100));

const field = (key: string, kind: FieldRecord["kind"], extracted: string, confidence: number): FieldRecord => ({
  key,
  kind,
  extracted,
  confidence,
  status: "UNREVIEWED",
});

function documentsFor(s: Seed): DocumentRecord[] {
  const text = (label: string, key: string, printed: string, confidence = 0.99) => ({
    label,
    printed,
    field: field(key, "TEXT", printed, confidence),
  });
  return [
    {
      key: "paystub",
      title: "Paystub",
      issuer: s.employer,
      lines: [
        text("Employee", "employee", s.borrower),
        text("Employer", "employer", s.employer, 0.98),
        { label: "Pay frequency", printed: "Monthly" },
        {
          label: "Gross pay this month",
          printed: dollars(s.income),
          field: field("income", "MONEY", dollars(s.incomeRead ?? s.income), s.incomeRead ? 0.61 : 0.97),
        },
        { label: "Federal tax withheld", printed: dollars(s.income * 0.14) },
        { label: "Net pay", printed: dollars(s.income * 0.71) },
      ],
    },
    {
      key: "bank",
      title: "Bank statement",
      issuer: s.bank,
      lines: [
        text("Account holder", "holder", s.borrower),
        { label: "Account type", printed: "Savings" },
        { label: "Opening balance", printed: dollars(s.balance * 0.94) },
        { label: "Deposits", printed: dollars(s.balance * 0.06) },
        {
          label: "Ending balance",
          printed: dollars(s.balance),
          field: field("balance", "MONEY", dollars(s.balance), 0.96),
        },
      ],
    },
    {
      key: "appraisal",
      title: "Appraisal report",
      issuer: "Fieldstone Valuation",
      lines: [
        text("Property address", "address", s.property, 0.97),
        { label: "Purchase price", printed: dollars(s.price) },
        { label: "Condition rating", printed: "C3" },
        {
          label: "Appraised value",
          printed: dollars(s.appraised ?? s.price),
          field: field("value", "MONEY", dollars(s.appraised ?? s.price), 0.95),
        },
      ],
    },
  ];
}

function toRecord(s: Seed): LoanRecord {
  const loan: LoanRecord = {
    id: s.id,
    borrower: s.borrower,
    property: s.property,
    program: s.program ?? "30-year fixed, conventional",
    amountCents: s.amount * 100,
    priceCents: s.price * 100,
    ratePercent: s.rate,
    escrowCents: s.escrow * 100,
    debtsCents: s.debts * 100,
    daysToClose: s.daysToClose,
    documents: documentsFor(s),
    signedOff: new Set(),
  };
  for (let i = 0; i < s.progress; i++) {
    const next = deriveConditions(loan).find((c) => c.status === "READY");
    if (!next) break;
    const doc = loan.documents.find((d) => `${loan.id}:${d.key}` === next.documentId);
    if (doc) for (const f of fieldsOf(doc)) f.status = "ACCEPTED";
    else loan.signedOff.add(next.key);
  }
  return loan;
}

export const createLoans = () => seeds.map(toRecord);
