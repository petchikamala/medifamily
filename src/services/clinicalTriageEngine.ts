import { Attachment, ClinicalStepData } from '@/types';

export const MEDICAL_KEYWORDS_REGEX =
  /(fever|cough|cold|pain|ache|headache|stomach|vomit|nausea|diarrhea|rash|allerg|blood|sugar|diabet|pressure|bp|heart|chest|asthma|breath|medic|medicine|tablet|dose|drug|doctor|symptom|infection|injur|wound|burn|pregnan|baby|child|vaccin|diet|nutrition|vitamin|sleep|anxiety|stress|depress|cancer|report|test|thyroid|kidney|liver|skin|hair|eye|ear|tooth|dental|exercise|first aid|covid|flu|dengue|malaria|toddler)/i;

export interface TriageResult {
  role: 'ai' | 'refuse';
  clinicalData?: ClinicalStepData;
  refusalText?: string;
  suggestedQuestions?: string[];
}

export function isMedicalQuery(text: string): boolean {
  if (!text || !text.trim()) return false;
  return MEDICAL_KEYWORDS_REGEX.test(text);
}

export function processClinicalTriage(
  query: string,
  attachment?: Attachment | null
): TriageResult {
  const cleanQuery = (query || '').trim();

  // If there's an attachment without accompanying text, treat as valid clinical upload
  if (attachment && !cleanQuery) {
    return {
      role: 'ai',
      clinicalData: {
        lead: `I have received your ${attachment.kind.toLowerCase()}: "${attachment.name}".`,
        steps: [
          'Image data securely uploaded to your encrypted Medi Family vault.',
          'Always verify critical prescription dosages with the dispensing pharmacist.',
          'Confirm numerical reference intervals directly against your laboratory diagnostic sheet.',
        ],
        redFlags:
          'The document indicates urgent panic values (marked in bold or red), or patient vitals deviate significantly from normal baseline.',
      },
    };
  }

  // Check conversational greeting
  const GREETING_REGEX = /^(hi|hello|hey|good\s*(morning|afternoon|evening|day)|greetings)[\s!.]*$/i;
  if (cleanQuery && GREETING_REGEX.test(cleanQuery)) {
    return {
      role: 'ai',
      clinicalData: {
        lead: 'Hello! I am Dr. Aarav AI, your family clinical health assistant. How can I help you today?',
        steps: [
          'Describe acute or ongoing family symptoms (fever, cough, aches, allergies).',
          'Review medicine dosages, schedules, and drug interactions.',
          'Upload or attach diagnostic lab reports for medical interpretation.',
        ],
        redFlags:
          'If you or a family member experiences severe chest pain, acute shortness of breath, sudden numbness, or heavy trauma, seek immediate in-person emergency care.',
      },
    };
  }

  // Check refusal scope
  if (cleanQuery && !isMedicalQuery(cleanQuery)) {
    return {
      role: 'refuse',
      refusalText:
        'I am strictly programmed to answer health, medical symptoms, medication dosage, and family wellness inquiries. Non-health questions are safely declined.',
      suggestedQuestions: [
        'Exercise after a sports knee injury',
        'Healthy balanced family diet plan',
      ],
    };
  }

  const lower = cleanQuery.toLowerCase();

  if (lower.includes('fever')) {
    return {
      role: 'ai',
      clinicalData: {
        lead: "Fever indicates that the body's immune system is mounting an active targeted defense.",
        steps: [
          'Maintain consistent fluid intake (ORS, tender coconut water, clear broths) to prevent cellular dehydration.',
          'Apply lukewarm water sponge compresses to forehead and neck if oral temperature climbs.',
          'Administer weight-appropriate antipyretic tablets or pediatric drops under doctor guidance.',
        ],
        redFlags:
          'The fever surpasses 103°F (39.4°C), lasts over 3 full days, or is accompanied by stiff neck, convulsions, or rash.',
      },
    };
  }

  if (lower.includes('cough') || lower.includes('cold')) {
    return {
      role: 'ai',
      clinicalData: {
        lead: 'Cough and respiratory congestion are standard defense responses to common seasonal viral strains.',
        steps: [
          'Inhale warm saline steam for 10 minutes to liquify thick bronchial secretions.',
          'Sip warm fluids such as ginger-honey tea or warm turmeric milk before sleeping.',
          'Sleep with head elevated on extra pillows to mitigate nocturnal post-nasal drainage.',
        ],
        redFlags:
          'You observe blood-tinged sputum, severe chest constriction, or breathing accompanied by high-pitched wheezing.',
      },
    };
  }

  if (lower.includes('sugar') || lower.includes('diabet')) {
    return {
      role: 'ai',
      clinicalData: {
        lead: 'Fasting and postprandial glucose levels reflect metabolic carbohydrate and insulin tolerance.',
        steps: [
          'Drink 2-3 liters of clean water daily to assist kidneys in filtration.',
          'Perform a light 15-minute brisk walk after meals to aid muscular glucose utilization.',
          'Limit processed sugars, refined wheat, and high-glycemic sweetened beverages.',
        ],
        redFlags:
          'You experience acute confusion, extreme thirst accompanied by fruity breath odor, or persistent vomiting.',
      },
    };
  }

  if (lower.includes('iron') || lower.includes('anemia')) {
    return {
      role: 'ai',
      clinicalData: {
        lead: 'Iron is vital for hemoglobin synthesis and oxygen transport throughout body tissues:',
        steps: [
          'Plant sources: Moringa leaves, spinach, lentils, chickpeas, beetroot, and jaggery.',
          'Bio-enhancers: Consume vitamin C (lemon juice, amla, oranges) alongside plant iron to double absorption.',
          'Avoid tea or coffee within 1 hour of meals, as tannins block iron bioavailability.',
        ],
        redFlags:
          'She experiences extreme fatigue, dizziness upon standing, pale inner eyelids, or rapid heart pounding.',
      },
    };
  }

  if (lower.includes('knee') || lower.includes('joint')) {
    return {
      role: 'ai',
      clinicalData: {
        lead: 'Weight-bearing knee pain post-walking frequently relates to early osteoarthritis or patellar strain:',
        steps: [
          'Apply cold compression packs for 15 minutes twice daily to reduce joint inflammation.',
          'Ensure footwear possesses cushioned arch support and avoid deep squatting or stairs.',
          'Maintain gentle low-impact quad strengthening exercises when pain subsides.',
        ],
        redFlags:
          'The joint swells rapidly, feels warm to the touch, or he is unable to bear full weight.',
      },
    };
  }

  if (lower.includes('pressure') || lower.includes('bp')) {
    return {
      role: 'ai',
      clinicalData: {
        lead: 'In healthy adults, an optimal rested arterial blood pressure is universally cited around 120/80 mmHg:',
        steps: [
          'Readings consistently measuring 130-139 / 80-89 indicate Stage 1 hypertension.',
          'Measure while comfortably seated with feet flat, resting quietly for 5 minutes prior.',
          'Moderate dietary sodium intake and maintain active daily movement.',
        ],
        redFlags:
          'The reading spikes past 180/120 mmHg, or is accompanied by severe chest pressure, sudden vision blur, or blinding headache.',
      },
    };
  }

  if (lower.includes('allerg')) {
    return {
      role: 'ai',
      clinicalData: {
        lead: 'Allergic rhinitis is triggered when airborne pollens or dust provoke histamine release in nasal passages:',
        steps: [
          'Perform morning saline nasal irrigation to clear trapped allergens from sinuses.',
          'Keep bedroom windows shut during early morning peak pollen hours.',
          'Wash bedding weekly in warm water and shower after returning from outdoors.',
        ],
        redFlags:
          'Wheezing develops, breathing feels constricted, or eye swelling becomes severe.',
      },
    };
  }

  // Standard clinical response fallback
  return {
    role: 'ai',
    clinicalData: {
      lead: 'Here is evidence-based clinical guidance regarding your family health question:',
      steps: [
        'Follow standardized clinical dosage recommendations and do not self-prescribe antibiotics.',
        'Ensure the patient rests adequately in a calm, comfortably ventilated environment.',
        'Keep a timestamped written log of symptoms and temperature for your physician.',
      ],
      redFlags:
        'Symptoms worsen over 48 hours, pain becomes acutely severe, or signs of disorientation appear.',
    },
  };
}
