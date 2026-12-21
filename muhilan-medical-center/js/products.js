/**
 * MUHILAN MEDICAL CENTER — Complete Medicine & Healthcare Catalogue
 * Structured for seamless future integration with Python REST API & Supabase PostgreSQL.
 *
 * Regulation Flags:
 * - rxStatus: 'OTC' | 'RX' | 'RESTRICTED'
 *   * OTC: Over-the-counter medicine or healthcare product
 *   * RX: Prescription required (pharmacist verification required before dispatch)
 *   * RESTRICTED: Hospital / specialist restricted product (direct consumer checkout disabled)
 */

window.MMC_CATEGORIES = [
  {
    id: 'pain-relief',
    name: 'Pain Relief & Analgesics',
    shortName: 'Pain Relief',
    icon: 'bi-bandaid',
    condition: 'Fever & Pain',
    description: 'Antipyretics, NSAIDs, and analgesic formulations for fever, headache, and musculoskeletal relief.',
    image: 'assets/images/medicines/paracetamol_tablets.jpg'
  },
  {
    id: 'antibiotics',
    name: 'Antibiotics',
    shortName: 'Antibiotics',
    icon: 'bi-capsule',
    condition: 'Infection Care',
    description: 'Prescription antibacterial therapies requiring valid physician prescription and pharmacist verification.',
    image: 'assets/images/medicines/amoxicillin_capsules.jpg'
  },
  {
    id: 'antifungals-antivirals',
    name: 'Antifungals & Antivirals',
    shortName: 'Antifungals & Antivirals',
    icon: 'bi-shield-plus',
    condition: 'Infection Care',
    description: 'Targeted antifungal and antiviral treatments for dermatological, systemic, and viral conditions.',
    image: 'assets/images/medicines/povidone_iodine_solution.jpg'
  },
  {
    id: 'heart-blood-pressure',
    name: 'Heart & Blood Pressure',
    shortName: 'Heart & BP',
    icon: 'bi-heart-pulse',
    condition: 'Heart Care',
    description: 'Cardiovascular and antihypertensive therapies dispensed under valid medical supervision.',
    image: 'assets/images/medicines/digital_blood_pressure_monitor.jpg'
  },
  {
    id: 'cholesterol-blood-thinners',
    name: 'Cholesterol & Blood Thinners',
    shortName: 'Cholesterol & Thinners',
    icon: 'bi-droplet-half',
    condition: 'Heart Care',
    description: 'Lipid-lowering statins, antiplatelets, and anticoagulants with strict clinical verification.',
    image: 'assets/images/medicines/atorvastatin_tablets.jpg'
  },
  {
    id: 'stomach-digestion',
    name: 'Stomach & Digestion',
    shortName: 'Stomach & Digestion',
    icon: 'bi-cup-straw',
    condition: 'Digestive Health',
    description: 'Acid suppressants, antiemetics, rehydration salts, and gastrointestinal support formulations.',
    image: 'assets/images/medicines/omeprazole_capsules.jpg'
  },
  {
    id: 'breathing-allergy',
    name: 'Breathing & Allergy',
    shortName: 'Breathing & Allergy',
    icon: 'bi-lungs',
    condition: 'Cold & Cough',
    description: 'Bronchodilators, corticosteroid inhalers, and non-drowsy antihistamines for respiratory & allergy care.',
    image: 'assets/images/medicines/salbutamol_inhaler_pack.jpg'
  },
  {
    id: 'diabetes-hormones',
    name: 'Diabetes & Hormones',
    shortName: 'Diabetes & Hormones',
    icon: 'bi-activity',
    condition: 'Diabetes Care',
    description: 'Oral hypoglycemics, insulins, incretin therapies, and thyroid hormone replacements.',
    image: 'assets/images/medicines/metformin_tablets.jpg'
  },
  {
    id: 'vitamins-nutrition',
    name: 'Vitamins & Nutrition',
    shortName: 'Vitamins & Nutrition',
    icon: 'bi-sun',
    condition: 'Vitamins & Nutrition',
    description: 'Essential vitamins, minerals, hematinics, and bone health supplements.',
    image: 'assets/images/medicines/vitamin_d3_capsules.jpg'
  },
  {
    id: 'brain-nerve-care',
    name: 'Brain & Nerve Care',
    shortName: 'Brain & Nerve',
    icon: 'bi-lightning-charge',
    condition: 'Neurological Care',
    description: 'Anticonvulsants, neuropathic pain modulators, and SSRI therapies dispensed strictly on prescription.',
    image: 'assets/images/cat-capsules.svg'
  },
  {
    id: 'skin-care',
    name: 'Skin Care',
    shortName: 'Skin Care',
    icon: 'bi-droplet',
    condition: 'Skin Care',
    description: 'Topical dermatological creams, antiseptics, and medicated skin solutions.',
    image: 'assets/images/medicines/hydrocortisone_cream.jpg'
  },
  {
    id: 'emergency-medical',
    name: 'Emergency & Medical Products',
    shortName: 'Emergency & Medical',
    icon: 'bi-hospital',
    condition: 'First Aid & Equipment',
    description: 'Restricted hospital emergency injectables alongside OTC first aid, protection, and diagnostic devices.',
    image: 'assets/images/medicines/surgical_masks.jpg'
  }
];

window.MMC_SHOP_TYPES = [
  { name: 'Tablets', icon: 'bi-capsule-pill', image: 'assets/images/medicines/paracetamol_tablets.jpg', sub: 'Oral solid doses' },
  { name: 'Syrups', icon: 'bi-cup-straw', image: 'assets/images/medicines/cough_syrup.jpg', sub: 'Liquid & suspensions' },
  { name: 'Capsules', icon: 'bi-capsule', image: 'assets/images/medicines/omeprazole_capsules.jpg', sub: 'Hard & soft gels' },
  { name: 'Creams & Ointments', icon: 'bi-droplet', image: 'assets/images/medicines/hydrocortisone_cream.jpg', sub: 'Topical care' },
  { name: 'Masks & Protection', icon: 'bi-shield-check', image: 'assets/images/medicines/surgical_masks.jpg', sub: 'PPE & hygiene' },
  { name: 'First Aid', icon: 'bi-bandaid-fill', image: 'assets/images/medicines/povidone_iodine_solution.jpg', sub: 'Wound & emergency' },
  { name: 'Vitamins & Supplements', icon: 'bi-sun', image: 'assets/images/medicines/vitamin_d3_capsules.jpg', sub: 'Daily wellness' },
  { name: 'Healthcare Products', icon: 'bi-heart-pulse', image: 'assets/images/medicines/digital_thermometer.jpg', sub: 'Everyday essentials' },
  { name: 'Inhalers', icon: 'bi-lungs', image: 'assets/images/medicines/salbutamol_inhaler.jpg', sub: 'Respiratory devices' },
  { name: 'Medical Equipment', icon: 'bi-thermometer-half', image: 'assets/images/medicines/digital_blood_pressure_monitor.jpg', sub: 'Home diagnostics' }
];

window.MMC_HEALTH_CONDITIONS = [
  { name: 'Fever & Pain', icon: 'bi-thermometer-high', desc: 'Analgesics & antipyretics' },
  { name: 'Cold & Cough', icon: 'bi-wind', desc: 'Respiratory & bronchodilators' },
  { name: 'Diabetes Care', icon: 'bi-droplet-half', desc: 'Glucose & endocrine support' },
  { name: 'Heart Care', icon: 'bi-heart-pulse-fill', desc: 'BP, lipids & cardiac health' },
  { name: 'Digestive Health', icon: 'bi-capsule', desc: 'Acidity, nausea & hydration' },
  { name: 'Allergy Care', icon: 'bi-flower1', desc: 'Non-drowsy antihistamines' },
  { name: 'Skin Care', icon: 'bi-stars', desc: 'Topical creams & antiseptics' },
  { name: 'Vitamins & Nutrition', icon: 'bi-brightness-high', desc: 'Immunity & mineral support' }
];

const EXACT_IMAGE_MAP = {
  'med-paracetamol': 'assets/images/medicines/paracetamol_tablets.jpg',
  'med-ibuprofen': 'assets/images/medicines/ibuprofen_tablets.jpg',
  'med-amoxicillin': 'assets/images/medicines/amoxicillin_capsules.jpg',
  'med-azithromycin': 'assets/images/medicines/azithromycin_tablets.jpg',
  'med-ciprofloxacin': 'assets/images/medicines/ciprofloxacin_tablets.jpg',
  'med-atorvastatin': 'assets/images/medicines/atorvastatin_tablets.jpg',
  'med-omeprazole': 'assets/images/medicines/omeprazole_capsules.jpg',
  'med-lactulose': 'assets/images/medicines/lactulose_solution.jpg',
  'med-salbutamol': 'assets/images/medicines/salbutamol_inhaler_pack.jpg',
  'med-budesonide': 'assets/images/medicines/salbutamol_inhaler.jpg',
  'med-formoterol': 'assets/images/medicines/salbutamol_inhaler.jpg',
  'med-tiotropium': 'assets/images/medicines/salbutamol_inhaler.jpg',
  'med-ipratropium': 'assets/images/medicines/salbutamol_inhaler.jpg',
  'med-cetirizine': 'assets/images/medicines/cetirizine_tablets.jpg',
  'med-loratadine': 'assets/images/medicines/loratadine_tablets.jpg',
  'med-metformin': 'assets/images/medicines/metformin_tablets.jpg',
  'med-folic-acid': 'assets/images/medicines/folic_acid_tablets.jpg',
  'med-vitamin-d3': 'assets/images/medicines/vitamin_d3_capsules.jpg',
  'med-calcium-carbonate': 'assets/images/medicines/calcium_carbonate_tablets.jpg',
  'med-hydrocortisone': 'assets/images/medicines/hydrocortisone_cream.jpg',
  'med-mometasone': 'assets/images/medicines/mometasone_cream.jpg',
  'med-povidone-iodine': 'assets/images/medicines/povidone_iodine_solution.jpg',
  'prod-cough-syrup': 'assets/images/medicines/cough_syrup.jpg',
  'prod-surgical-masks': 'assets/images/medicines/surgical_masks.jpg',
  'prod-bp-monitor': 'assets/images/medicines/digital_blood_pressure_monitor.jpg',
  'prod-thermometer': 'assets/images/medicines/digital_thermometer.jpg',
  'prod-iron-syrup': 'assets/images/medicines/iron_syrup.jpg',
  'prod-benzoyl-peroxide': 'assets/images/medicines/benzoyl_peroxide_cream.jpg'
};

// Fallback generic SVG icons per dosage form when a dedicated named tile is not present
const DOSAGE_IMG_MAP = {
  Tablet: 'assets/images/cat-tablets.svg',
  Capsule: 'assets/images/cat-capsules.svg',
  Syrup: 'assets/images/cat-syrups.svg',
  'Oral Solution': 'assets/images/cat-syrups.svg',
  Cream: 'assets/images/cat-creams.svg',
  Ointment: 'assets/images/cat-creams.svg',
  Solution: 'assets/images/cat-creams.svg',
  Inhaler: 'assets/images/medicines/salbutamol_inhaler.jpg',
  Injection: 'assets/images/cat-injectables.svg',
  Powder: 'assets/images/cat-healthcare.svg',
  Equipment: 'assets/images/cat-equipment.svg',
  'First Aid': 'assets/images/cat-firstaid.svg',
  Protection: 'assets/images/cat-protection.svg'
};

/**
 * Compact catalogue tuples:
 * [id, name, generic, brand, categoryId, dosageForm, shopType, condition, strength, packSize, manufacturer, price, mrp, rxStatus, stockQty, popularity, featured, usesSummary, warningNote]
 */
const RAW_CATALOGUE = [
  // CATEGORY 1: PAIN RELIEF & ANALGESICS (6)
  ['med-paracetamol', 'Paracetamol 500mg', 'Paracetamol (Acetaminophen)', 'Muhilan Care Relief', 'pain-relief', 'Tablet', 'Tablets', 'Fever & Pain', '500 mg', '15 Tablets', 'Standard Pharma Labs (Placeholder)', 28, 35, 'OTC', 140, 99, true, 'Commonly used OTC analgesic and antipyretic for mild-to-moderate fever and body aches.', 'Do not exceed recommended daily dose; avoid combining with other paracetamol-containing products.'],
  ['med-ibuprofen', 'Ibuprofen 400mg', 'Ibuprofen', 'BruCare Tabs', 'pain-relief', 'Tablet', 'Tablets', 'Fever & Pain', '400 mg', '10 Tablets', 'Apex Generics (Placeholder)', 42, 50, 'OTC', 95, 92, true, 'Non-steroidal anti-inflammatory medicine (NSAID) for pain, inflammation, and fever.', 'Take with food or milk. Consult a doctor if you have stomach ulcers, kidney issues, or asthma.'],
  ['med-diclofenac', 'Diclofenac Sodium 50mg', 'Diclofenac Sodium', 'VoltRelief SR', 'pain-relief', 'Tablet', 'Tablets', 'Fever & Pain', '50 mg', '10 Tablets', 'MedCore Formulations (Placeholder)', 55, 65, 'RX', 72, 84, false, 'Prescription NSAID indicated for musculoskeletal inflammation and joint discomfort.', 'Prescription required. Use the lowest effective dose for the shortest duration under medical advice.'],
  ['med-naproxen', 'Naproxen 500mg', 'Naproxen', 'Naprosyn Care', 'pain-relief', 'Tablet', 'Tablets', 'Fever & Pain', '500 mg', '10 Tablets', 'MedCore Formulations (Placeholder)', 78, 90, 'RX', 60, 74, false, 'Prescription NSAID used for inflammatory joint conditions and acute pain management.', 'Prescription required. May cause gastric irritation; avoid concurrent NSAIDs.'],
  ['med-aceclofenac', 'Aceclofenac 100mg', 'Aceclofenac', 'Acefen Plus', 'pain-relief', 'Tablet', 'Tablets', 'Fever & Pain', '100 mg', '10 Tablets', 'Apex Generics (Placeholder)', 68, 80, 'RX', 85, 79, false, 'Prescription NSAID prescribed for joint stiffness and inflammatory pain.', 'Prescription required. Not recommended during pregnancy or active peptic ulcer disease.'],
  ['med-aspirin', 'Aspirin 75mg Low-Dose', 'Acetylsalicylic Acid', 'CardioShield 75', 'pain-relief', 'Tablet', 'Tablets', 'Heart Care', '75 mg', '14 Tablets', 'Vanguard Lifesciences (Placeholder)', 24, 30, 'OTC', 120, 88, false, 'Low-dose salicylate commonly used under medical guidance; also an antiplatelet agent.', 'Consult a physician before regular daily use. Avoid in children/adolescents with viral fevers.'],

  // CATEGORY 2: ANTIBIOTICS (9)
  ['med-amoxicillin', 'Amoxicillin 500mg', 'Amoxicillin Trihydrate', 'Moxilife 500', 'antibiotics', 'Capsule', 'Capsules', 'Cold & Cough', '500 mg', '10 Capsules', 'BioHeal Labs (Placeholder)', 95, 115, 'RX', 110, 94, true, 'Prescription penicillin-class antibiotic for susceptible bacterial infections.', 'Prescription required. Complete the full prescribed course. Inform your doctor of penicillin allergies.'],
  ['med-azithromycin', 'Azithromycin 500mg', 'Azithromycin', 'AzeeCare 500', 'antibiotics', 'Tablet', 'Tablets', 'Cold & Cough', '500 mg', '5 Tablets', 'BioHeal Labs (Placeholder)', 118, 138, 'RX', 90, 95, true, 'Prescription macrolide antibiotic for bacterial respiratory and soft-tissue infections.', 'Prescription required. Do not self-medicate antibiotics; use strictly per physician direction.'],
  ['med-cefixime', 'Cefixime 200mg', 'Cefixime', 'Cefspan 200', 'antibiotics', 'Tablet', 'Tablets', 'Cold & Cough', '200 mg', '10 Tablets', 'Zenith Pharma (Placeholder)', 135, 160, 'RX', 65, 83, false, 'Prescription third-generation oral cephalosporin antibiotic.', 'Prescription required. Report any hypersensitivity reactions promptly.'],
  ['med-ceftriaxone', 'Ceftriaxone 1g Injection', 'Ceftriaxone Sodium', 'CeftriMed 1g IV', 'antibiotics', 'Injection', 'Healthcare Products', 'Cold & Cough', '1 g Vial', '1 Vial + WFI', 'Hospital Care Steriles (Placeholder)', 89, 105, 'RESTRICTED', 25, 62, false, 'Hospital/clinical parenteral cephalosporin antibiotic for severe bacterial infections.', 'RESTRICTED HOSPITAL-USE MEDICINE: Direct online consumer purchase is disabled. Specialist prescription and clinical administration required.'],
  ['med-ciprofloxacin', 'Ciprofloxacin 500mg', 'Ciprofloxacin', 'Ciproxin 500', 'antibiotics', 'Tablet', 'Tablets', 'Digestive Health', '500 mg', '10 Tablets', 'Zenith Pharma (Placeholder)', 62, 75, 'RX', 78, 81, false, 'Prescription fluoroquinolone antibacterial for specific bacterial infections.', 'Prescription required. Stay well hydrated; avoid taking simultaneously with dairy or antacids.'],
  ['med-doxycycline', 'Doxycycline 100mg', 'Doxycycline Hyclate', 'DoxyGuard 100', 'antibiotics', 'Capsule', 'Capsules', 'Skin Care', '100 mg', '10 Capsules', 'BioHeal Labs (Placeholder)', 54, 65, 'RX', 88, 77, false, 'Prescription tetracycline-class broad-spectrum antibiotic.', 'Prescription required. Take with plenty of water while upright; avoid prolonged sun exposure.'],
  ['med-metronidazole', 'Metronidazole 400mg', 'Metronidazole', 'MetroFlag 400', 'antibiotics', 'Tablet', 'Tablets', 'Digestive Health', '400 mg', '15 Tablets', 'Standard Pharma Labs (Placeholder)', 38, 46, 'RX', 102, 85, false, 'Prescription nitroimidazole antimicrobial for anaerobic bacterial and protozoal infections.', 'Prescription required. Strictly avoid alcohol during treatment and for 48 hours afterward.'],
  ['med-meropenem', 'Meropenem 1g IV Injection', 'Meropenem', 'MeroSterile 1g', 'antibiotics', 'Injection', 'Healthcare Products', 'Cold & Cough', '1 g Vial', '1 Sterile Vial', 'Hospital Care Steriles (Placeholder)', 690, 820, 'RESTRICTED', 12, 50, false, 'Reserved hospital-use carbapenem antibiotic for severe multidrug-resistant infections.', 'RESTRICTED HOSPITAL-USE MEDICINE: Not available for direct consumer ordering. Institutional/specialist verification required.'],
  ['med-vancomycin', 'Vancomycin 500mg IV', 'Vancomycin Hydrochloride', 'VancoGuard IV', 'antibiotics', 'Injection', 'Healthcare Products', 'Skin Care', '500 mg Vial', '1 Sterile Vial', 'Hospital Care Steriles (Placeholder)', 440, 510, 'RESTRICTED', 10, 48, false, 'Hospital-grade glycopeptide antibiotic administered via controlled intravenous infusion.', 'RESTRICTED HOSPITAL-USE MEDICINE: Requires inpatient/specialist prescription and pharmacist verification.'],

  // CATEGORY 3: ANTIFUNGALS & ANTIVIRALS (6)
  ['med-fluconazole', 'Fluconazole 150mg', 'Fluconazole', 'Flucan 150', 'antifungals-antivirals', 'Tablet', 'Tablets', 'Skin Care', '150 mg', '1 Tablet', 'DermaTrust Pharma (Placeholder)', 32, 40, 'RX', 95, 86, false, 'Prescription triazole antifungal for mucosal and systemic fungal infections.', 'Prescription required. Check drug interactions with blood thinners or statins before use.'],
  ['med-clotrimazole', 'Clotrimazole 1% Cream', 'Clotrimazole', 'ClotriDerm 1%', 'antifungals-antivirals', 'Cream', 'Creams & Ointments', 'Skin Care', '1% w/w', '30 g Tube', 'DermaTrust Pharma (Placeholder)', 65, 78, 'OTC', 130, 89, false, 'Topical broad-spectrum antifungal cream for superficial skin fungal infections.', 'For external use only. Avoid eye contact; continue full course even after symptoms clear.'],
  ['med-itraconazole', 'Itraconazole 100mg', 'Itraconazole', 'ItraCap 100', 'antifungals-antivirals', 'Capsule', 'Capsules', 'Skin Care', '100 mg', '10 Capsules', 'DermaTrust Pharma (Placeholder)', 165, 195, 'RX', 52, 76, false, 'Prescription systemic antifungal capsule used for resistant dermatophytic and nail infections.', 'Prescription required. Take immediately after a full meal; monitor liver function if long-term.'],
  ['med-amphotericin-b', 'Amphotericin B 50mg IV', 'Amphotericin B', 'AmphoCare Liposomal', 'antifungals-antivirals', 'Injection', 'Healthcare Products', 'Cold & Cough', '50 mg Vial', '1 Sterile Vial', 'Hospital Care Steriles (Placeholder)', 2450, 2800, 'RESTRICTED', 6, 40, false, 'Specialist hospital-only intravenous antifungal for life-threatening systemic mycoses.', 'RESTRICTED HOSPITAL-USE MEDICINE: Direct online consumer checkout is disabled. Specialist hospital clearance required.'],
  ['med-acyclovir', 'Acyclovir 400mg', 'Acyclovir', 'Acivir 400', 'antifungals-antivirals', 'Tablet', 'Tablets', 'Skin Care', '400 mg', '10 Tablets', 'Vanguard Lifesciences (Placeholder)', 112, 130, 'RX', 64, 72, false, 'Prescription nucleoside antiviral used in managing herpes simplex and zoster infections.', 'Prescription required. Maintain adequate hydration while taking oral acyclovir.'],
  ['med-lamivudine', 'Lamivudine 150mg', 'Lamivudine', 'LamiCare 150', 'antifungals-antivirals', 'Tablet', 'Tablets', 'Vitamins & Nutrition', '150 mg', '30 Tablets', 'Vanguard Lifesciences (Placeholder)', 310, 350, 'RX', 40, 58, false, 'Prescription nucleoside reverse transcriptase inhibitor used under specialist antiviral regimens.', 'Prescription required. Must only be dispensed against a valid specialist prescription.'],

  // CATEGORY 4: HEART & BLOOD PRESSURE (8)
  ['med-amlodipine', 'Amlodipine 5mg', 'Amlodipine Besylate', 'AmloPress 5', 'heart-blood-pressure', 'Tablet', 'Tablets', 'Heart Care', '5 mg', '15 Tablets', 'CardioPlus Pharma (Placeholder)', 45, 55, 'RX', 130, 93, false, 'Prescription calcium-channel blocker for hypertension and angina management.', 'Prescription required. Do not stop taking blood pressure medication abruptly without physician advice.'],
  ['med-telmisartan', 'Telmisartan 40mg', 'Telmisartan', 'TelmaCare 40', 'heart-blood-pressure', 'Tablet', 'Tablets', 'Heart Care', '40 mg', '15 Tablets', 'CardioPlus Pharma (Placeholder)', 98, 118, 'RX', 115, 91, false, 'Prescription angiotensin II receptor blocker (ARB) for blood pressure control.', 'Prescription required. Contraindicated during pregnancy; monitor blood pressure regularly.'],
  ['med-ramipril', 'Ramipril 5mg', 'Ramipril', 'RamiHeart 5', 'heart-blood-pressure', 'Capsule', 'Capsules', 'Heart Care', '5 mg', '15 Capsules', 'CardioPlus Pharma (Placeholder)', 84, 98, 'RX', 74, 80, false, 'Prescription ACE inhibitor for hypertension and cardiovascular risk reduction.', 'Prescription required. Report persistent dry cough or swelling to your doctor immediately.'],
  ['med-losartan', 'Losartan Potassium 50mg', 'Losartan Potassium', 'LosarCare 50', 'heart-blood-pressure', 'Tablet', 'Tablets', 'Heart Care', '50 mg', '15 Tablets', 'CardioPlus Pharma (Placeholder)', 76, 90, 'RX', 92, 85, false, 'Prescription ARB antihypertensive and renal protective therapy.', 'Prescription required. Monitor serum potassium and kidney function as advised by your doctor.'],
  ['med-metoprolol', 'Metoprolol Succinate 50mg', 'Metoprolol Succinate', 'MetoXL 50', 'heart-blood-pressure', 'Tablet', 'Tablets', 'Heart Care', '50 mg', '15 Tablets', 'CardioPlus Pharma (Placeholder)', 92, 110, 'RX', 82, 84, false, 'Prescription beta-blocker extended-release tablet for blood pressure and heart rate control.', 'Prescription required. Do not discontinue abruptly; taper only under physician supervision.'],
  ['med-furosemide', 'Furosemide 40mg', 'Furosemide', 'LasixCare 40', 'heart-blood-pressure', 'Tablet', 'Tablets', 'Heart Care', '40 mg', '15 Tablets', 'CardioPlus Pharma (Placeholder)', 26, 32, 'RX', 90, 78, false, 'Prescription loop diuretic used for fluid retention (edema) and blood pressure support.', 'Prescription required. Monitor electrolyte balance and hydration status as directed.'],
  ['med-spironolactone', 'Spironolactone 25mg', 'Spironolactone', 'AldaCare 25', 'heart-blood-pressure', 'Tablet', 'Tablets', 'Heart Care', '25 mg', '15 Tablets', 'CardioPlus Pharma (Placeholder)', 48, 58, 'RX', 60, 70, false, 'Prescription potassium-sparing diuretic and aldosterone antagonist.', 'Prescription required. Avoid high-potassium supplements unless specifically prescribed.'],
  ['med-digoxin', 'Digoxin 0.25mg', 'Digoxin', 'LanoxCare 0.25', 'heart-blood-pressure', 'Tablet', 'Tablets', 'Heart Care', '0.25 mg', '10 Tablets', 'CardioPlus Pharma (Placeholder)', 34, 42, 'RESTRICTED', 30, 56, false, 'Narrow-therapeutic-index cardiac glycoside requiring specialist cardiology monitoring.', 'RESTRICTED SPECIALIST MEDICINE: Direct consumer ordering disabled. Requires verified cardiologist prescription and monitoring.'],

  // CATEGORY 5: CHOLESTEROL & BLOOD THINNERS (9)
  ['med-atorvastatin', 'Atorvastatin 20mg', 'Atorvastatin Calcium', 'AtorvaLip 20', 'cholesterol-blood-thinners', 'Tablet', 'Tablets', 'Heart Care', '20 mg', '15 Tablets', 'CardioPlus Pharma (Placeholder)', 115, 138, 'RX', 105, 92, true, 'Prescription HMG-CoA reductase inhibitor (statin) for cholesterol management.', 'Prescription required. Report unexplained muscle pain or weakness to your physician.'],
  ['med-rosuvastatin', 'Rosuvastatin 10mg', 'Rosuvastatin Calcium', 'Rosuvas 10', 'cholesterol-blood-thinners', 'Tablet', 'Tablets', 'Heart Care', '10 mg', '15 Tablets', 'CardioPlus Pharma (Placeholder)', 132, 155, 'RX', 98, 90, false, 'Prescription lipid-lowering statin for LDL reduction and cardiovascular protection.', 'Prescription required. Periodic lipid and liver enzyme monitoring recommended.'],
  ['med-simvastatin', 'Simvastatin 20mg', 'Simvastatin', 'SimvaCore 20', 'cholesterol-blood-thinners', 'Tablet', 'Tablets', 'Heart Care', '20 mg', '15 Tablets', 'CardioPlus Pharma (Placeholder)', 74, 88, 'RX', 68, 72, false, 'Prescription statin medication typically taken in the evening for cholesterol control.', 'Prescription required. Avoid grapefruit juice while taking simvastatin.'],
  ['med-ezetimibe', 'Ezetimibe 10mg', 'Ezetimibe', 'EzeLip 10', 'cholesterol-blood-thinners', 'Tablet', 'Tablets', 'Heart Care', '10 mg', '10 Tablets', 'CardioPlus Pharma (Placeholder)', 125, 148, 'RX', 55, 69, false, 'Prescription cholesterol absorption inhibitor used alone or alongside statin therapy.', 'Prescription required. Follow heart-healthy dietary guidance alongside therapy.'],
  ['med-clopidogrel', 'Clopidogrel 75mg', 'Clopidogrel Bisulfate', 'ClopiGuard 75', 'cholesterol-blood-thinners', 'Tablet', 'Tablets', 'Heart Care', '75 mg', '15 Tablets', 'CardioPlus Pharma (Placeholder)', 88, 105, 'RX', 96, 87, false, 'Prescription antiplatelet medication helping prevent unwanted blood clots.', 'Prescription required. Inform dentists or surgeons before procedures due to bleeding risk.'],
  ['med-warfarin', 'Warfarin Sodium 5mg', 'Warfarin Sodium', 'WarfCare 5', 'cholesterol-blood-thinners', 'Tablet', 'Tablets', 'Heart Care', '5 mg', '30 Tablets', 'CardioPlus Pharma (Placeholder)', 65, 78, 'RESTRICTED', 28, 61, false, 'High-alert vitamin K antagonist anticoagulant requiring regular INR blood testing.', 'RESTRICTED HIGH-ALERT MEDICINE: Requires specialist prescription, INR monitoring confirmation, and pharmacist verification.'],
  ['med-heparin', 'Heparin 5000 IU/ml Injection', 'Heparin Sodium', 'HepariSterile 5000', 'cholesterol-blood-thinners', 'Injection', 'Healthcare Products', 'Heart Care', '5000 IU/ml', '1 Vial (5ml)', 'Hospital Care Steriles (Placeholder)', 195, 230, 'RESTRICTED', 18, 52, false, 'Hospital-use parenteral anticoagulant administered under clinical supervision.', 'RESTRICTED HOSPITAL-USE MEDICINE: Direct online consumer purchase is disabled. Clinical verification required.'],
  ['med-rivaroxaban', 'Rivaroxaban 20mg', 'Rivaroxaban', 'RivaClot 20', 'cholesterol-blood-thinners', 'Tablet', 'Tablets', 'Heart Care', '20 mg', '10 Tablets', 'Vanguard Lifesciences (Placeholder)', 390, 450, 'RX', 44, 75, false, 'Prescription direct oral anticoagulant (Factor Xa inhibitor) taken with food.', 'Prescription required. Do not miss or double doses; watch for unusual bruising or bleeding.'],
  ['med-edoxaban', 'Edoxaban 60mg', 'Edoxaban Tosylate', 'EdoGuard 60', 'cholesterol-blood-thinners', 'Tablet', 'Tablets', 'Heart Care', '60 mg', '10 Tablets', 'Vanguard Lifesciences (Placeholder)', 420, 480, 'RX', 32, 63, false, 'Prescription direct Factor Xa inhibitor anticoagulant.', 'Prescription required. Requires physician dosage adjustment based on renal function.'],

  // CATEGORY 6: STOMACH & DIGESTION (11)
  ['med-omeprazole', 'Omeprazole 20mg', 'Omeprazole', 'OmezCare 20', 'stomach-digestion', 'Capsule', 'Capsules', 'Digestive Health', '20 mg', '15 Capsules', 'GastroWell Labs (Placeholder)', 44, 54, 'OTC', 145, 94, true, 'Proton pump inhibitor (PPI) for short-term relief of heartburn and gastric acidity.', 'Take 30–60 minutes before breakfast. Consult a doctor if symptoms persist beyond 14 days.'],
  ['med-pantoprazole', 'Pantoprazole 40mg', 'Pantoprazole Sodium', 'PanCare 40', 'stomach-digestion', 'Tablet', 'Tablets', 'Digestive Health', '40 mg', '15 Tablets', 'GastroWell Labs (Placeholder)', 78, 92, 'RX', 135, 93, false, 'Prescription gastro-resistant proton pump inhibitor for acid reflux and ulcers.', 'Prescription required. Swallow tablet whole; do not crush or chew enteric coating.'],
  ['med-rabeprazole', 'Rabeprazole 20mg', 'Rabeprazole Sodium', 'RazoCare 20', 'stomach-digestion', 'Tablet', 'Tablets', 'Digestive Health', '20 mg', '15 Tablets', 'GastroWell Labs (Placeholder)', 86, 102, 'RX', 90, 82, false, 'Prescription PPI reducing stomach acid production in GERD and gastritis.', 'Prescription required. Long-term PPI therapy should be periodically reviewed by a doctor.'],
  ['med-esomeprazole', 'Esomeprazole 40mg', 'Esomeprazole Magnesium', 'EsoNex 40', 'stomach-digestion', 'Capsule', 'Capsules', 'Digestive Health', '40 mg', '15 Capsules', 'GastroWell Labs (Placeholder)', 105, 125, 'RX', 84, 83, false, 'Prescription S-isomer PPI for erosive esophagitis and acid-related disorders.', 'Prescription required. Report severe abdominal pain or persistent difficulty swallowing.'],
  ['med-ondansetron', 'Ondansetron 4mg', 'Ondansetron', 'EmesetCare 4', 'stomach-digestion', 'Tablet', 'Tablets', 'Digestive Health', '4 mg', '10 Tablets', 'GastroWell Labs (Placeholder)', 49, 58, 'RX', 100, 86, false, 'Prescription 5-HT3 antagonist antiemetic for nausea and vomiting control.', 'Prescription required. Seek medical evaluation for persistent vomiting or dehydration.'],
  ['med-domperidone', 'Domperidone 10mg', 'Domperidone', 'DomstalCare 10', 'stomach-digestion', 'Tablet', 'Tablets', 'Digestive Health', '10 mg', '15 Tablets', 'GastroWell Labs (Placeholder)', 36, 44, 'RX', 88, 79, false, 'Prescription prokinetic and antiemetic medication taken before meals.', 'Prescription required. Use lowest effective dose; avoid in patients with cardiac rhythm conditions.'],
  ['med-metoclopramide', 'Metoclopramide 10mg', 'Metoclopramide', 'PeriNorm 10', 'stomach-digestion', 'Tablet', 'Tablets', 'Digestive Health', '10 mg', '10 Tablets', 'GastroWell Labs (Placeholder)', 28, 35, 'RX', 70, 71, false, 'Prescription prokinetic agent for gastric motility and nausea management.', 'Prescription required. Short-term use only; discontinue if involuntary muscle movements occur.'],
  ['med-ors', 'Oral Rehydration Salts (ORS)', 'WHO Formula Dextrose & Electrolytes', 'HydroLyte ORS', 'stomach-digestion', 'Powder', 'Healthcare Products', 'Digestive Health', '21.8 g Sachet', 'Pack of 5 Sachets', 'Standard Pharma Labs (Placeholder)', 55, 65, 'OTC', 200, 96, false, 'WHO-recommended electrolyte and glucose powder for rapid fluid and salt replenishment.', 'Dissolve entire sachet in 1 litre of clean drinking water. Discard unused solution after 24 hours.'],
  ['med-loperamide', 'Loperamide 2mg', 'Loperamide Hydrochloride', 'LopeStop 2', 'stomach-digestion', 'Capsule', 'Capsules', 'Digestive Health', '2 mg', '10 Capsules', 'GastroWell Labs (Placeholder)', 30, 38, 'OTC', 110, 80, false, 'Antimotility agent for acute non-infectious diarrhoea symptom relief.', 'Do not use if fever or blood in stool is present. Hydrate with ORS concurrently.'],
  ['med-lactulose', 'Lactulose Oral Solution', 'Lactulose', 'DuphaCare Syrup', 'stomach-digestion', 'Syrup', 'Syrups', 'Digestive Health', '10 g / 15 ml', '200 ml Bottle', 'GastroWell Labs (Placeholder)', 145, 170, 'OTC', 90, 84, true, 'Gentle osmotic laxative oral syrup for occasional constipation relief.', 'Drink adequate water throughout the day. Seek advice before use in galactosemia.'],
  ['med-bisacodyl', 'Bisacodyl 5mg', 'Bisacodyl', 'DulcoCare 5', 'stomach-digestion', 'Tablet', 'Tablets', 'Digestive Health', '5 mg', '10 Tablets', 'GastroWell Labs (Placeholder)', 22, 28, 'OTC', 115, 76, false, 'Enteric-coated stimulant laxative for short-term constipation relief.', 'Swallow whole at bedtime; do not take within 1 hour of milk or antacids.'],

  // CATEGORY 7: BREATHING & ALLERGY (10)
  ['med-salbutamol', 'Salbutamol 100mcg Inhaler', 'Salbutamol (Albuterol)', 'AsthaVent HFA', 'breathing-allergy', 'Inhaler', 'Inhalers', 'Cold & Cough', '100 mcg/puff', '200 Metered Doses', 'RespiraMed Labs (Placeholder)', 165, 195, 'RX', 95, 95, true, 'Prescription short-acting beta-2 agonist (SABA) reliever inhaler for acute bronchospasm.', 'Prescription required. Always carry as rescue inhaler if prescribed; seek emergency care if relief is inadequate.'],
  ['med-budesonide', 'Budesonide 200mcg Inhaler', 'Budesonide', 'BudeCort Inhaler', 'breathing-allergy', 'Inhaler', 'Inhalers', 'Cold & Cough', '200 mcg/puff', '200 Metered Doses', 'RespiraMed Labs (Placeholder)', 285, 330, 'RX', 72, 85, false, 'Prescription inhaled corticosteroid (ICS) preventer therapy for asthma control.', 'Prescription required. Rinse mouth with water and spit after each inhalation to prevent oral thrush.'],
  ['med-fluticasone', 'Fluticasone Propionate 50mcg Spray', 'Fluticasone Propionate', 'FlutiMist Nasal', 'breathing-allergy', 'Inhaler', 'Inhalers', 'Allergy Care', '50 mcg/spray', '120 Metered Sprays', 'RespiraMed Labs (Placeholder)', 240, 280, 'RX', 68, 82, false, 'Prescription intranasal corticosteroid spray for allergic rhinitis symptom control.', 'Prescription required. Direct spray away from nasal septum; use consistently as prescribed.'],
  ['med-formoterol', 'Formoterol 12mcg Inhaler', 'Formoterol Fumarate', 'ForaAir DPI', 'breathing-allergy', 'Inhaler', 'Inhalers', 'Cold & Cough', '12 mcg/dose', '60 Capsules + Inhaler', 'RespiraMed Labs (Placeholder)', 310, 360, 'RX', 54, 75, false, 'Prescription long-acting beta-agonist (LABA) bronchodilator for maintenance therapy.', 'Prescription required. Not for acute rescue relief; usually paired with an inhaled corticosteroid.'],
  ['med-tiotropium', 'Tiotropium 18mcg Inhaler', 'Tiotropium Bromide', 'TioResp 18', 'breathing-allergy', 'Inhaler', 'Inhalers', 'Cold & Cough', '18 mcg', '30 Rotacaps', 'RespiraMed Labs (Placeholder)', 340, 395, 'RX', 48, 74, false, 'Prescription long-acting anticholinergic bronchodilator for COPD maintenance.', 'Prescription required. Capsules are for inhalation via device only; do NOT swallow.'],
  ['med-ipratropium', 'Ipratropium Bromide Inhaler', 'Ipratropium Bromide', 'IpraVent HFA', 'breathing-allergy', 'Inhaler', 'Inhalers', 'Cold & Cough', '20 mcg/puff', '200 Metered Doses', 'RespiraMed Labs (Placeholder)', 210, 245, 'RX', 58, 73, false, 'Prescription short-acting muscarinic antagonist bronchodilator.', 'Prescription required. Avoid spraying into eyes; caution in narrow-angle glaucoma.'],
  ['med-cetirizine', 'Cetirizine 10mg', 'Cetirizine Hydrochloride', 'CetzineCare 10', 'breathing-allergy', 'Tablet', 'Tablets', 'Allergy Care', '10 mg', '10 Tablets', 'RespiraMed Labs (Placeholder)', 25, 32, 'OTC', 180, 97, true, 'Second-generation antihistamine for sneezing, runny nose, itchy eyes, and hives.', 'May cause mild drowsiness in some individuals; exercise caution when driving.'],
  ['med-loratadine', 'Loratadine 10mg', 'Loratadine', 'LoraClear 10', 'breathing-allergy', 'Tablet', 'Tablets', 'Allergy Care', '10 mg', '10 Tablets', 'RespiraMed Labs (Placeholder)', 38, 45, 'OTC', 120, 86, false, 'Non-drowsy antihistamine tablet providing 24-hour seasonal allergy relief.', 'Consult a healthcare professional before use if pregnant, breastfeeding, or with liver impairment.'],
  ['med-fexofenadine', 'Fexofenadine 120mg', 'Fexofenadine Hydrochloride', 'FexoAllegra 120', 'breathing-allergy', 'Tablet', 'Tablets', 'Allergy Care', '120 mg', '10 Tablets', 'RespiraMed Labs (Placeholder)', 95, 112, 'OTC', 95, 89, false, 'Non-sedating antihistamine for allergic rhinitis and chronic urticaria.', 'Take with water; avoid fruit juices (orange, grapefruit, apple) as they reduce absorption.'],
  ['med-montelukast', 'Montelukast 10mg', 'Montelukast Sodium', 'MonteAir 10', 'breathing-allergy', 'Tablet', 'Tablets', 'Allergy Care', '10 mg', '10 Tablets', 'RespiraMed Labs (Placeholder)', 110, 130, 'RX', 85, 84, false, 'Prescription leukotriene receptor antagonist for asthma prophylaxis and allergic rhinitis.', 'Prescription required. Typically taken once daily in the evening; monitor mood changes.'],

  // CATEGORY 8: DIABETES & HORMONES (9)
  ['med-metformin', 'Metformin 500mg SR', 'Metformin Hydrochloride', 'GlycoMet SR 500', 'diabetes-hormones', 'Tablet', 'Tablets', 'Diabetes Care', '500 mg', '15 Tablets', 'EndoCare Pharma (Placeholder)', 38, 46, 'RX', 160, 96, true, 'Prescription first-line biguanide therapy for type 2 diabetes glycemic control.', 'Prescription required. Take with meals to minimize GI upset; periodic kidney & B12 checks advised.'],
  ['med-glimepiride', 'Glimepiride 2mg', 'Glimepiride', 'GlimeStar 2', 'diabetes-hormones', 'Tablet', 'Tablets', 'Diabetes Care', '2 mg', '15 Tablets', 'EndoCare Pharma (Placeholder)', 62, 75, 'RX', 110, 88, false, 'Prescription sulfonylurea oral hypoglycemic taken before the first main meal.', 'Prescription required. Be alert for signs of low blood sugar (hypoglycemia).'],
  ['med-gliclazide', 'Gliclazide 80mg', 'Gliclazide', 'GliclaCare 80', 'diabetes-hormones', 'Tablet', 'Tablets', 'Diabetes Care', '80 mg', '15 Tablets', 'EndoCare Pharma (Placeholder)', 74, 88, 'RX', 88, 80, false, 'Prescription sulfonylurea for blood glucose management in type 2 diabetes.', 'Prescription required. Maintain regular meal schedules to reduce hypoglycemia risk.'],
  ['med-sitagliptin', 'Sitagliptin 100mg', 'Sitagliptin Phosphate', 'SitaJan 100', 'diabetes-hormones', 'Tablet', 'Tablets', 'Diabetes Care', '100 mg', '10 Tablets', 'EndoCare Pharma (Placeholder)', 245, 290, 'RX', 65, 84, false, 'Prescription DPP-4 inhibitor supporting glucose-dependent insulin regulation.', 'Prescription required. Report severe persistent abdominal pain to your physician.'],
  ['med-empagliflozin', 'Empagliflozin 10mg', 'Empagliflozin', 'EmpaGuard 10', 'diabetes-hormones', 'Tablet', 'Tablets', 'Diabetes Care', '10 mg', '10 Tablets', 'EndoCare Pharma (Placeholder)', 380, 440, 'RX', 58, 86, false, 'Prescription SGLT2 inhibitor for glycemic control and cardiorenal risk support.', 'Prescription required. Stay adequately hydrated; maintain good personal hygiene.'],
  ['med-dapagliflozin', 'Dapagliflozin 10mg', 'Dapagliflozin', 'DapaForx 10', 'diabetes-hormones', 'Tablet', 'Tablets', 'Diabetes Care', '10 mg', '10 Tablets', 'EndoCare Pharma (Placeholder)', 355, 410, 'RX', 62, 85, false, 'Prescription SGLT2 inhibitor used in type 2 diabetes and heart/renal indications.', 'Prescription required. Consult physician regarding sick-day rules before surgery or fasting.'],
  ['med-human-insulin', 'Human Insulin 40 IU/ml Vial', 'Human Insulin (Recombinant)', 'InsuCare 40 IU', 'diabetes-hormones', 'Injection', 'Healthcare Products', 'Diabetes Care', '40 IU/ml', '10 ml Vial (Cold Chain)', 'EndoCare Pharma (Placeholder)', 190, 220, 'RESTRICTED', 24, 78, false, 'Temperature-sensitive injectable insulin requiring verified prescription and cold-chain handling.', 'RESTRICTED COLD-CHAIN MEDICINE: Store at 2°C–8°C (do not freeze). Pharmacist & prescription verification required before dispatch.'],
  ['med-semaglutide', 'Semaglutide 1mg/dose Pen', 'Semaglutide', 'SemaPen 1mg', 'diabetes-hormones', 'Injection', 'Healthcare Products', 'Diabetes Care', '1 mg/dose', '1 Pre-filled Pen', 'EndoCare Pharma (Placeholder)', 4850, 5400, 'RESTRICTED', 10, 82, false, 'Specialist-prescribed GLP-1 receptor agonist requiring endocrinologist verification & cold chain.', 'RESTRICTED SPECIALIST MEDICINE: Direct consumer ordering is disabled. Specialist prescription and cold-chain verification required.'],
  ['med-levothyroxine', 'Levothyroxine 50mcg', 'Levothyroxine Sodium', 'ThyroNorm 50', 'diabetes-hormones', 'Tablet', 'Tablets', 'Diabetes Care', '50 mcg', '100 Tablets Bottle', 'EndoCare Pharma (Placeholder)', 115, 135, 'RX', 125, 92, false, 'Prescription thyroid hormone replacement taken once daily on an empty stomach.', 'Prescription required. Take 30–60 minutes before breakfast; separate from calcium or iron by 4 hours.'],

  // CATEGORY 9: VITAMINS & NUTRITION (4)
  ['med-folic-acid', 'Folic Acid 5mg', 'Folic Acid (Vitamin B9)', 'FolVite 5', 'vitamins-nutrition', 'Tablet', 'Vitamins & Supplements', 'Vitamins & Nutrition', '5 mg', '30 Tablets', 'NutriVital Labs (Placeholder)', 35, 42, 'OTC', 175, 90, true, 'Essential B-vitamin supplement supporting red blood cell formation and cellular health.', 'Consult a healthcare professional for personalized prenatal or therapeutic dosing.'],
  ['med-ferrous-sulfate', 'Ferrous Sulfate 200mg', 'Ferrous Sulfate', 'FeroPlus 200', 'vitamins-nutrition', 'Tablet', 'Vitamins & Supplements', 'Vitamins & Nutrition', '200 mg', '30 Tablets', 'NutriVital Labs (Placeholder)', 48, 58, 'OTC', 140, 85, false, 'Oral iron supplement for nutritional iron support.', 'Keep strictly out of reach of children. May darken stools; avoid taking with tea or coffee.'],
  ['med-vitamin-d3', 'Vitamin D3 60,000 IU', 'Cholecalciferol', 'D3-Rise Softgel', 'vitamins-nutrition', 'Capsule', 'Vitamins & Supplements', 'Vitamins & Nutrition', '60,000 IU', '4 Softgel Capsules', 'NutriVital Labs (Placeholder)', 110, 135, 'OTC', 165, 96, true, 'Cholecalciferol softgel supplement supporting bone mineralization and immune health.', 'Weekly or physician-guided regimen. Avoid excessive cumulative high-dose vitamin D intake.'],
  ['med-calcium-carbonate', 'Calcium Carbonate 500mg + D3', 'Calcium Carbonate', 'CalciBone 500', 'vitamins-nutrition', 'Tablet', 'Vitamins & Supplements', 'Vitamins & Nutrition', '500 mg', '15 Tablets', 'NutriVital Labs (Placeholder)', 85, 100, 'OTC', 150, 88, false, 'Elemental calcium supplement supporting bone density and skeletal wellness.', 'Take with food for better absorption. Separate from iron or thyroid medications.'],

  // CATEGORY 10: BRAIN & NERVE CARE (9)
  ['med-levetiracetam', 'Levetiracetam 500mg', 'Levetiracetam', 'LevePil 500', 'brain-nerve-care', 'Tablet', 'Tablets', 'Neurological Care', '500 mg', '10 Tablets', 'NeuroShield Labs (Placeholder)', 145, 172, 'RX', 70, 80, false, 'Prescription antiepileptic medication used in seizure management.', 'Prescription required. Never stop antiepileptic therapy suddenly; take consistently as directed.'],
  ['med-sodium-valproate', 'Sodium Valproate 500mg CR', 'Sodium Valproate', 'ValproChrono 500', 'brain-nerve-care', 'Tablet', 'Tablets', 'Neurological Care', '500 mg', '10 Tablets', 'NeuroShield Labs (Placeholder)', 118, 140, 'RX', 65, 76, false, 'Prescription controlled-release mood stabilizer and anticonvulsant.', 'Prescription required. Strict medical supervision required; contraindicated in pregnancy unless specialist-directed.'],
  ['med-carbamazepine', 'Carbamazepine 200mg', 'Carbamazepine', 'CarbaZet 200', 'brain-nerve-care', 'Tablet', 'Tablets', 'Neurological Care', '200 mg', '10 Tablets', 'NeuroShield Labs (Placeholder)', 42, 50, 'RX', 72, 74, false, 'Prescription anticonvulsant and trigeminal neuralgia therapy.', 'Prescription required. Report skin rashes or persistent sore throat immediately.'],
  ['med-lamotrigine', 'Lamotrigine 50mg', 'Lamotrigine', 'LamoTrust 50', 'brain-nerve-care', 'Tablet', 'Tablets', 'Neurological Care', '50 mg', '10 Tablets', 'NeuroShield Labs (Placeholder)', 135, 158, 'RX', 50, 72, false, 'Prescription anticonvulsant and mood-stabilizing therapy.', 'Prescription required. Must follow slow dose titration schedule; seek urgent care if any rash develops.'],
  ['med-gabapentin', 'Gabapentin 300mg', 'Gabapentin', 'GabaPin 300', 'brain-nerve-care', 'Capsule', 'Capsules', 'Neurological Care', '300 mg', '10 Capsules', 'NeuroShield Labs (Placeholder)', 128, 150, 'RX', 80, 83, false, 'Prescription gabapentinoid for neuropathic pain and adjunctive seizure care.', 'Prescription required. May cause dizziness or drowsiness; do not discontinue abruptly.'],
  ['med-pregabalin', 'Pregabalin 75mg', 'Pregabalin', 'PregaNerve 75', 'brain-nerve-care', 'Capsule', 'Capsules', 'Neurological Care', '75 mg', '10 Capsules', 'NeuroShield Labs (Placeholder)', 142, 168, 'RX', 75, 85, false, 'Prescription medication for peripheral neuropathic pain and generalized nerve discomfort.', 'Prescription required. Dispensed strictly with valid physician prescription; avoid alcohol.'],
  ['med-sertraline', 'Sertraline 50mg', 'Sertraline Hydrochloride', 'SertLift 50', 'brain-nerve-care', 'Tablet', 'Tablets', 'Neurological Care', '50 mg', '10 Tablets', 'NeuroShield Labs (Placeholder)', 76, 90, 'RX', 84, 82, false, 'Prescription SSRI antidepressant prescribed for mood and anxiety disorders.', 'Prescription required. Effects build over several weeks; do not stop abruptly.'],
  ['med-escitalopram', 'Escitalopram 10mg', 'Escitalopram Oxalate', 'NexitoCare 10', 'brain-nerve-care', 'Tablet', 'Tablets', 'Neurological Care', '10 mg', '10 Tablets', 'NeuroShield Labs (Placeholder)', 88, 105, 'RX', 90, 86, false, 'Prescription selective serotonin reuptake inhibitor (SSRI).', 'Prescription required. Follow physician follow-up schedule closely.'],
  ['med-fluoxetine', 'Fluoxetine 20mg', 'Fluoxetine Hydrochloride', 'FlunilCare 20', 'brain-nerve-care', 'Capsule', 'Capsules', 'Neurological Care', '20 mg', '10 Capsules', 'NeuroShield Labs (Placeholder)', 52, 62, 'RX', 78, 79, false, 'Prescription SSRI capsule prescribed for depressive and anxiety conditions.', 'Prescription required. Inform physician of any other serotonergic medicines.'],

  // CATEGORY 11: SKIN CARE (5)
  ['med-hydrocortisone', 'Hydrocortisone 1% Cream', 'Hydrocortisone Acetate', 'CortiSoothe 1%', 'skin-care', 'Cream', 'Creams & Ointments', 'Skin Care', '1% w/w', '15 g Tube', 'DermaTrust Pharma (Placeholder)', 58, 70, 'OTC', 110, 87, true, 'Mild topical corticosteroid cream for temporary relief of minor skin irritation and itching.', 'For external use only. Apply thinly for short duration; avoid broken skin or facial prolonged use.'],
  ['med-mometasone', 'Mometasone Furoate 0.1% Cream', 'Mometasone Furoate', 'MomeDerm 0.1%', 'skin-care', 'Cream', 'Creams & Ointments', 'Skin Care', '0.1% w/w', '15 g Tube', 'DermaTrust Pharma (Placeholder)', 135, 160, 'RX', 76, 81, false, 'Prescription medium-potency topical corticosteroid for inflammatory dermatoses.', 'Prescription required. Use strictly for prescribed duration; do not use on untreated skin infections.'],
  ['med-povidone-iodine', 'Povidone-Iodine 5% Ointment', 'Povidone-Iodine', 'BetaCare 5%', 'skin-care', 'Ointment', 'Creams & Ointments', 'First Aid & Equipment', '5% w/w', '20 g Tube', 'DermaTrust Pharma (Placeholder)', 62, 74, 'OTC', 160, 91, true, 'Broad-spectrum topical antiseptic ointment for minor cuts, abrasions, and wound care.', 'For external use only. Avoid if allergic to iodine or with certain thyroid disorders.'],
  ['med-permethrin', 'Permethrin 5% Cream', 'Permethrin', 'PermeScab 5%', 'skin-care', 'Cream', 'Creams & Ointments', 'Skin Care', '5% w/w', '30 g Tube', 'DermaTrust Pharma (Placeholder)', 95, 112, 'RX', 65, 74, false, 'Prescription topical antiparasitic cream.', 'Prescription required. Follow exact application and wash-off instructions provided by physician.'],
  ['med-salicylic-acid', 'Salicylic Acid 6% Ointment', 'Salicylic Acid', 'SaliKerat 6%', 'skin-care', 'Ointment', 'Creams & Ointments', 'Skin Care', '6% w/w', '20 g Tube', 'DermaTrust Pharma (Placeholder)', 72, 85, 'OTC', 95, 80, false, 'Topical keratolytic ointment for scaly skin patches and calluses.', 'External use only. Avoid eyes, mucous membranes, and large body areas.'],

  // CATEGORY 12: EMERGENCY & MEDICAL PRODUCTS (3 core restricted + OTC healthcare/equipment)
  ['med-lignocaine', 'Lignocaine 2% Injection', 'Lignocaine (Lidocaine) HCl', 'XyloSterile 2%', 'emergency-medical', 'Injection', 'Healthcare Products', 'First Aid & Equipment', '2% w/v (30 ml)', '1 Sterile Vial', 'Hospital Care Steriles (Placeholder)', 48, 58, 'RESTRICTED', 20, 55, false, 'Clinical local anesthetic solution restricted to licensed medical procedures.', 'RESTRICTED CLINICAL MEDICINE: Direct online consumer purchase is disabled. Registered practitioner verification required.'],
  ['med-adrenaline', 'Adrenaline 1mg/ml Ampoule', 'Epinephrine (Adrenaline)', 'EpiStat 1:1000', 'emergency-medical', 'Injection', 'Healthcare Products', 'First Aid & Equipment', '1 mg/ml', '1 ml Ampoule', 'Hospital Care Steriles (Placeholder)', 35, 42, 'RESTRICTED', 15, 58, false, 'Hospital emergency sympathomimetic ampoule for acute anaphylaxis and resuscitation.', 'RESTRICTED EMERGENCY MEDICINE: Not available for unrestricted consumer ordering. Institutional/emergency authorization required.'],
  ['med-atropine', 'Atropine Sulfate 0.6mg/ml', 'Atropine Sulfate', 'AtroStat 0.6', 'emergency-medical', 'Injection', 'Healthcare Products', 'First Aid & Equipment', '0.6 mg/ml', '1 ml Ampoule', 'Hospital Care Steriles (Placeholder)', 28, 35, 'RESTRICTED', 15, 50, false, 'Hospital-only anticholinergic injection used in emergency bradycardia and clinical settings.', 'RESTRICTED EMERGENCY MEDICINE: Direct consumer purchase is disabled. Licensed clinical verification required.'],

  // COMPLEMENTARY OTC HEALTHCARE, FIRST AID, SYRUPS, MASKS & EQUIPMENT (so all 10 Shop-by-Category groups are rich)
  ['prod-cough-syrup', 'Soothing Expectorant Cough Syrup', 'Ambroxol + Guaifenesin (Placeholder)', 'RespiraClear Syrup', 'breathing-allergy', 'Syrup', 'Syrups', 'Cold & Cough', '100 ml', '100 ml Bottle', 'RespiraMed Labs (Placeholder)', 98, 115, 'OTC', 120, 90, true, 'Non-drowsy cough and chest congestion relief syrup.', 'Use provided measuring cup. Consult a physician if cough lasts more than 7 days or with high fever.'],
  ['prod-surgical-masks', '3-Ply Medical Face Masks', 'Melt-Blown Non-Woven Filter', 'ShieldGuard 3-Ply', 'emergency-medical', 'Protection', 'Masks & Protection', 'Cold & Cough', 'BFE ≥ 98%', 'Box of 50 Masks', 'MedEquip Care (Placeholder)', 185, 240, 'OTC', 220, 94, true, 'Disposable 3-layer breathable medical face masks with nose clip and soft earloops.', 'Single-use disposable mask. Replace when damp or after 4–6 hours of continuous wear.'],
  ['prod-first-aid-kit', 'Complete Home First Aid Kit', 'Antiseptic, Gauze, Plasters, Scissors', 'MediKit Pro 32', 'emergency-medical', 'First Aid', 'First Aid', 'First Aid & Equipment', '32 Pieces', '1 Compact Hard Case', 'MedEquip Care (Placeholder)', 420, 495, 'OTC', 85, 89, false, 'Essential home and travel first aid kit for minor cuts, scrapes, and emergency dressing.', 'Check expiry dates of sterile dressings periodically and replenish used items.'],
  ['prod-bp-monitor', 'Digital Blood Pressure Monitor', 'Oscillometric Upper-Arm Cuff', 'CardioCheck Pro', 'emergency-medical', 'Equipment', 'Medical Equipment', 'Heart Care', '22–42 cm Cuff', '1 Unit + Batteries', 'MedEquip Care (Placeholder)', 1650, 1990, 'OTC', 45, 92, true, 'Automatic upper-arm blood pressure monitor with irregular heartbeat indicator and memory.', 'Rest quietly for 5 minutes before measurement. Not a substitute for physician evaluation.'],
  ['prod-thermometer', 'Digital Clinical Thermometer', 'High-Accuracy LCD Probe', 'ThermoCare Rapid', 'emergency-medical', 'Equipment', 'Healthcare Products', 'Fever & Pain', '°C / °F Dual', '1 Unit + Storage Case', 'MedEquip Care (Placeholder)', 240, 295, 'OTC', 140, 91, true, 'Fast-read digital clinical thermometer suitable for oral or underarm temperature checks.', 'Clean probe with alcohol wipe before and after each use.'],
  ['prod-iron-syrup', 'Iron Supplement Syrup', 'Ferrous Ammonium Citrate', 'FeroTone Liquid', 'vitamins-nutrition', 'Syrup', 'Syrups', 'Vitamins & Nutrition', '200 ml', '200 ml Bottle + Cup', 'NutriVital Labs (Placeholder)', 135, 160, 'OTC', 95, 87, false, 'Palatable liquid iron supplement supporting healthy hemoglobin and energy levels.', 'Use provided measuring cup. Keep tightly capped and out of reach of children.'],
  ['prod-benzoyl-peroxide', 'Benzoyl Peroxide 5% Cream', 'Benzoyl Peroxide', 'AcneClear 5%', 'skin-care', 'Cream', 'Creams & Ointments', 'Skin Care', '5% w/w', '30 g Tube', 'DermaTrust Pharma (Placeholder)', 125, 148, 'OTC', 85, 85, false, 'Topical acne care formulation helping reduce acne-causing bacteria and excess oil.', 'For external use only. May bleach fabrics or hair; apply sunscreen during daytime.'],
  ['prod-pulse-oximeter', 'Fingertip Pulse Oximeter', 'SpO2 & Pulse Rate Sensor', 'OxySense LED', 'emergency-medical', 'Equipment', 'Medical Equipment', 'Cold & Cough', 'OLED Display', '1 Unit + Lanyard', 'MedEquip Care (Placeholder)', 890, 1100, 'OTC', 60, 88, false, 'Portable non-invasive fingertip SpO2 oxygen saturation and pulse rate monitor.', 'Remove dark nail polish and keep hand warm and still for accurate reading.'],
  ['prod-sanitizer', 'Alcohol Hand Sanitizer 70%', 'Isopropyl Alcohol 70% v/v', 'PureHands Gel', 'emergency-medical', 'Protection', 'Masks & Protection', 'First Aid & Equipment', '70% v/v', '500 ml Pump Bottle', 'MedEquip Care (Placeholder)', 160, 195, 'OTC', 190, 86, false, 'Quick-drying antiseptic hand rub with moisturizing emollients.', 'Flammable. External use only; keep away from open flame and eyes.']
];

window.MMC_PRODUCTS = RAW_CATALOGUE.map((item) => {
  const [
    id, name, genericName, brandName, categoryId, dosageForm, shopType,
    condition, strength, packSize, manufacturer, price, mrp, rxStatus,
    stockQty, popularity, featured, usesSummary, warningNote
  ] = item;

  const categoryObj = window.MMC_CATEGORIES.find((c) => c.id === categoryId);
  const discountPct = mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;
  const availability = stockQty === 0 ? 'Out of Stock' : stockQty <= 20 ? 'Limited Stock' : 'In Stock';

  return {
    id,
    slug: id,
    name,
    genericName,
    brandName,
    categoryId,
    categoryName: categoryObj ? categoryObj.name : 'General Healthcare',
    dosageForm,
    shopType,
    condition,
    strength,
    packSize,
    manufacturer,
    price,
    mrp,
    discountPct,
    rxStatus, // 'OTC' | 'RX' | 'RESTRICTED'
    prescriptionRequired: rxStatus !== 'OTC',
    restricted: rxStatus === 'RESTRICTED',
    stockQty,
    availability,
    popularity,
    featured,
    image: EXACT_IMAGE_MAP[id] || DOSAGE_IMG_MAP[dosageForm] || 'assets/images/cat-tablets.svg',
    description: `${name} (${genericName}) is supplied in ${packSize} (${strength}) by ${manufacturer}. [Informational Catalogue Summary — Consult a qualified pharmacist or physician prior to use.]`,
    uses: `${usesSummary} [Reference placeholder information only; verify clinical indication with your healthcare provider.]`,
    ingredients: `Active ingredient: ${genericName} (${strength}). Excipients: Pharmaceutical-grade standard excipients per manufacturer pack insert (placeholder reference).`,
    storage: rxStatus === 'RESTRICTED' && (id.includes('insulin') || id.includes('semaglutide'))
      ? 'Refrigerate at 2°C to 8°C. Do not freeze. Protect from light.'
      : 'Store in a cool, dry place below 25°C–30°C away from direct sunlight, moisture, and children.',
    warnings: warningNote,
    sideEffects: 'Individual reactions vary by patient profile and dose. Common mild effects may include gastrointestinal discomfort, headache, or hypersensitivity. Seek medical attention for severe reactions. [Placeholder safety summary — refer to official product leaflet.]',
    manufacturerInfo: `${manufacturer}. Dispensed with batch and expiry verification through MUHILAN MEDICAL CENTER quality workflow.`
  };
});
