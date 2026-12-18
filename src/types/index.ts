export type MemberRelation =
  | 'You'
  | 'Mother'
  | 'Father'
  | 'Child'
  | 'Spouse'
  | 'Sibling'
  | 'Other';

export interface HealthVitals {
  age?: string;
  height?: string;
  weight?: string;
  bloodGroup?: string;
  existingDiseases?: string;
}

export interface FamilyMember extends HealthVitals {
  id?: string;
  n: string; // name
  r: MemberRelation; // relation
  phone?: string; // emergency contact phone number
  expoPushToken?: string; // paired family device Expo push token
  photo?: string;
}

export type SosDirection = 'outgoing' | 'incoming';

export interface SosAlertEvent {
  id: string;
  direction: SosDirection;
  memberName: string;
  relation: MemberRelation;
  phone?: string;
  bloodGroup?: string;
  existingDiseases?: string;
  message: string;
  timestamp: number;
  callInitiated: boolean;
  pushDispatched: boolean;
  status: 'active' | 'resolved';
}

export interface Attachment {
  name: string;
  size: number;
  uri?: string;
  kind: 'Camera' | 'Photo' | 'Lab Document' | 'File';
  mimeType?: string;
}

export interface SavedUpload extends Attachment {
  id: string;
  uploadedAt: number;
  memberName?: string;
  isPermanent?: boolean;
}

export interface ClinicalStepData {
  lead: string;
  steps: string[];
  redFlags: string;
}

export type MessageRole = 'me' | 'ai' | 'refuse';

export interface Message {
  id?: string;
  r: MessageRole;
  t?: string; // plain text for user message
  h?: string; // raw html or text for response
  clinicalData?: ClinicalStepData;
  a?: Attachment;
  timestamp?: number;
}

export interface ChatSession {
  id: number;
  title: string;
  who: string; // member name
  ts: number;
  msgs: Message[];
}

export interface UserProfile extends HealthVitals {
  name: string;
  email: string;
  phone: string;
  photo?: string;
  remindersEnabled?: boolean;
}
