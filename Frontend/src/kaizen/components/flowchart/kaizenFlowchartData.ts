export interface FlowchartNode {
  id: string;
  type: 'terminal' | 'process' | 'decision' | 'document' | 'database' | 'impact';
  nodeCode: string;
  stepNumber?: string;
  title: string;
  subtitle: string;
  role: string;
  roleBg: string;
  description: string;
  keyInputs: string[];
  keyOutputs: string[];
  yesTarget?: string;
  noTarget?: string;
  yesLabel?: string;
  noLabel?: string;
  isImpactPoint?: boolean;
}

export const FLOWCHART_NODES: FlowchartNode[] = [
  {
    id: 'start',
    nodeCode: 'Start',
    type: 'terminal',
    title: 'START: Idea Identification & Gemba Walk',
    subtitle: 'Shopfloor Workstation Inspection',
    role: 'Shopfloor Operator / Technician',
    roleBg: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    description: 'Shopfloor employee identifies an operational bottleneck, safety hazard, quality defect, or waste (Muda) at their workstation.',
    keyInputs: ['Observed Waste or Defect', 'Before Photos', 'PQCDSM Tagging'],
    keyOutputs: ['Identified Kaizen Idea']
  },
  {
    id: 'process-1',
    nodeCode: 'Step1',
    type: 'process',
    stepNumber: 'STEP 1',
    title: '1. Log Kaizen Idea & Draft Sheet',
    subtitle: 'Digitize on Shopfloor Portal',
    role: 'Operator / Kaizen Initiator',
    roleBg: 'bg-sky-100 text-sky-800 border-sky-300',
    description: 'Log initial problem statement, 5-Why root cause analysis, and assigned Minifactory tag into the digital system.',
    keyInputs: ['5-Why Root Cause', 'Minifactory Tag', 'Problem Statement'],
    keyOutputs: ['Draft Kaizen Record (KZ-2026-XXX)']
  },
  {
    id: 'doc-1',
    nodeCode: 'Doc1',
    type: 'document',
    title: '📄 Document: A4/A3 Kaizen Sheet',
    subtitle: 'Digital Artifact Generated',
    role: 'System Document',
    roleBg: 'bg-amber-100 text-amber-800 border-amber-300',
    description: 'Official A4/A3 standardized printable Kaizen sheet generated with Before/After photos and cost impact.',
    keyInputs: ['System Form Data'],
    keyOutputs: ['Printable Kaizen Sheet']
  },
  {
    id: 'process-2',
    nodeCode: 'Step2',
    type: 'process',
    stepNumber: 'STEP 2',
    title: '2. Execute Physical Countermeasure',
    subtitle: 'Direct Shopfloor Implementation',
    role: 'Initiator & Maintenance Team',
    roleBg: 'bg-blue-100 text-blue-800 border-blue-300',
    description: 'Fabricate low-cost jig, install poka-yoke guide, re-arrange 5S layout, or tweak machine parameters.',
    keyInputs: ['Maintenance Tooling Support', 'In-house Materials'],
    keyOutputs: ['Implemented Physical Kaizen', 'After Implementation Photo']
  },
  {
    id: 'decision-1',
    nodeCode: 'Dec1',
    type: 'decision',
    title: 'Is Improvement Physically Verified & Safe?',
    subtitle: 'Line Leader Supervisor Checkpoint',
    role: 'Line Supervisor',
    roleBg: 'bg-purple-100 text-purple-800 border-purple-300',
    description: 'Supervisor physically inspects the workstation to ensure safety compliance, operational validity, and zero quality risk.',
    keyInputs: ['Implemented Kaizen', 'Workstation Visit'],
    keyOutputs: ['Supervisor Physical Sign-off'],
    yesLabel: 'YES: Verified & Safe',
    noLabel: 'NO: Refine Action',
    yesTarget: 'db-register',
    noTarget: 'process-2'
  },
  {
    id: 'db-register',
    nodeCode: 'DB',
    type: 'database',
    title: '🗄️ Database: Kaizen Master Register DB',
    subtitle: 'Central Storage System',
    role: 'Master Database Register',
    roleBg: 'bg-slate-100 text-slate-800 border-slate-300',
    description: 'Kaizen record is indexed in the master database and flagged for monthly Cross-Functional Team (CFT) board review.',
    keyInputs: ['Verified Kaizen Record'],
    keyOutputs: ['Indexed in CFT Master Register Board']
  },
  {
    id: 'process-3',
    nodeCode: 'Step3',
    type: 'process',
    stepNumber: 'STEP 3',
    title: '3. CFT Committee Review & Star Scoring',
    subtitle: 'Monthly Cross-Functional Evaluation',
    role: 'CFT Committee Board',
    roleBg: 'bg-amber-100 text-amber-800 border-amber-300',
    description: 'CFT members (Quality, Production, Maintenance) evaluate the Kaizen on 1-5 star criteria and audit cost savings.',
    keyInputs: ['Master Board Record', 'Cost Audit Verification'],
    keyOutputs: ['Cumulative CFT Score (1-25 Stars)']
  },
  {
    id: 'decision-2',
    nodeCode: 'Dec2',
    type: 'decision',
    title: 'CFT Score Approved & Savings Audited?',
    subtitle: 'Committee Threshold Gate (> 15 Stars)',
    role: 'Committee Board Lead',
    roleBg: 'bg-indigo-100 text-indigo-800 border-indigo-300',
    description: 'Check if total score meets minimum threshold (>15 Stars) and savings are verified for official approval.',
    keyInputs: ['CFT Committee Evaluation'],
    keyOutputs: ['Status Classification'],
    yesLabel: 'YES: Approved',
    noLabel: 'NO: Rejected / Feedback',
    yesTarget: 'process-impact',
    noTarget: 'end-reject'
  },
  {
    id: 'process-impact',
    nodeCode: 'Impact',
    type: 'impact',
    stepNumber: 'STEP 4',
    isImpactPoint: true,
    title: '4. 💥 5M & Process Impact Assessment',
    subtitle: 'Process Safety, PFD & PFMEA Audit',
    role: 'CFT Lead & Quality/Safety Specialist',
    roleBg: 'bg-rose-100 text-rose-800 border-rose-300 font-bold',
    description: 'Perform mandatory 5M (Man, Machine, Material, Method, Measurement) change verification, Safety EHS risk check, Process Flow Diagram (PFD) revision, and PFMEA failure mode RPN score update.',
    keyInputs: ['CFT Approved Kaizen', '5M / Safety / PFD / PFMEA Audit Check'],
    keyOutputs: ['Completed 5M Process Impact Assessment Sheet', 'PFMEA & Safety SOP Sign-off']
  },
  {
    id: 'doc-impact',
    nodeCode: 'DocImpact',
    type: 'document',
    title: '📄 Document: 5M Impact Sign-Off Sheet',
    subtitle: 'Mandatory Compliance Record',
    role: 'Quality & EHS Compliance',
    roleBg: 'bg-amber-100 text-amber-800 border-amber-300',
    description: 'Single-sheet formal document containing 5M, Safety, PFD, and PFMEA signed evidence and resource allocations.',
    keyInputs: ['5M Assessment Data'],
    keyOutputs: ['Signed Process Impact Document']
  },
  {
    id: 'process-4',
    nodeCode: 'Step4',
    type: 'process',
    stepNumber: 'STEP 5',
    title: '5. Horizontal Deployment & Standardization',
    subtitle: 'Replication Across Sister Plant Lines',
    role: 'Quality Engineering & Process Lead',
    roleBg: 'bg-indigo-100 text-indigo-800 border-indigo-300',
    description: 'Replicate proven Kaizen to sister machines/lines. Update Standard Operating Procedures (SOP), Work Instructions (WI), and PM logs.',
    keyInputs: ['Approved Kaizen Standard', 'Sister Machine Matrix'],
    keyOutputs: ['Standardized Operating Procedure (SOP)']
  },
  {
    id: 'process-5',
    nodeCode: 'Step5',
    type: 'process',
    stepNumber: 'STEP 6',
    title: '6. Monthly Best Kaizen Award Recognition',
    subtitle: 'Plant Head & Management Award',
    role: 'Plant Management & Operations Head',
    roleBg: 'bg-amber-100 text-amber-900 border-amber-300',
    description: 'Top-scoring Kaizens in each Minifactory earn Monthly Best Awards, Certificate of Excellence, and monetary incentives.',
    keyInputs: ['Final Winner Ranking'],
    keyOutputs: ['Printed Excellence Certificate', 'Reward Handover', 'Wall of Fame Post']
  },
  {
    id: 'end-success',
    nodeCode: 'EndSuccess',
    type: 'terminal',
    title: 'END: Standardized Lean Culture Sustained',
    subtitle: 'Continuous Improvement Cycle Complete',
    role: 'Plant Operations Culture',
    roleBg: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    description: 'The improvement is locked into daily operations as standard practice.',
    keyInputs: ['Standardized Process'],
    keyOutputs: ['Sustained Lean Culture']
  },
  {
    id: 'end-reject',
    nodeCode: 'EndReject',
    type: 'terminal',
    title: 'END (Rejected): Feedback Logged',
    subtitle: 'Return to Initiator with Guidance',
    role: 'Committee Feedback',
    roleBg: 'bg-rose-100 text-rose-800 border-rose-300',
    description: 'Kaizen is closed with explanatory feedback to help the initiator improve future submissions.',
    keyInputs: ['Committee Feedback Note'],
    keyOutputs: ['Closed with Explanation']
  }
];

export const MERMAID_DIAGRAM_CODE = `graph TD
    Start([🚀 START: Idea Identification & Gemba Walk]) --> Step1[1. Log Kaizen Idea & Draft Sheet]
    Step1 -.-> Doc1[/📄 Document: Kaizen Sheet KZ-2026/]
    Step1 --> Step2[2. Execute Physical Countermeasure]
    Step2 --> Dec1{Is Improvement Verified & Safe?}
    Dec1 -- ❌ NO: Refine Action --> Step2
    Dec1 -- ✅ YES: Verified --> DB[(🗄️ Database: Kaizen Master Register)]
    DB --> Step3[3. CFT Committee Review & Star Scoring]
    Step3 --> Dec2{CFT Score Approved >15 Stars?}
    Dec2 -- ❌ NO: Rejected --> EndReject([⛔ END: Closed with Feedback])
    Dec2 -- ✅ YES: Approved --> Impact[💥 4. 5M & Process Impact Assessment]
    Impact -.-> DocImpact[/📄 Document: 5M Impact Sign-Off Sheet/]
    Impact --> Step4[5. Horizontal Deployment & Standardization]
    Step4 --> Step5[6. Monthly Best Kaizen Award Recognition]
    Step5 --> EndSuccess([🏆 END: Standardized Lean Culture Sustained])
    
    style Impact fill:#fff1f2,stroke:#f43f5e,stroke-width:3px,color:#881337
    style Start fill:#ecfdf5,stroke:#10b981,stroke-width:2px,color:#064e3b
    style EndSuccess fill:#ecfdf5,stroke:#10b981,stroke-width:2px,color:#064e3b
    style Dec1 fill:#faf5ff,stroke:#a855f7,stroke-width:2px,color:#581c87
    style Dec2 fill:#eef2ff,stroke:#6366f1,stroke-width:2px,color:#312e81`;
