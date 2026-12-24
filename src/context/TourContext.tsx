import React, {
  createContext,
  useContext,
  useState,
  useRef,
  useCallback,
  ReactNode,
} from 'react';
import { View } from 'react-native';
import { useAuth } from '@/context/AuthContext';

export type MeasurableViewRef = React.ElementRef<typeof View>;

export type TourStepId = 'go_to_profile' | 'chat_history' | 'ask_input';

export interface TourStepMeta {
  id: TourStepId;
  title: string;
  description: string;
  highlights: string[];
  padding?: number;
  radius?: number;
}

export const TOUR_STEPS: TourStepMeta[] = [
  {
    id: 'go_to_profile',
    title: 'My Profile & Family Health Vault',
    description:
      'Tap the user profile icon in the top-right corner to set up your Age, Height, Weight (auto-BMI), Blood Group, Existing Diseases, and Family Members.',
    highlights: [
      'Personal Vitals & BMI',
      'Blood & Disease Checklists',
      'Family Members',
    ],
    padding: 6,
    radius: 20,
  },
  {
    id: 'chat_history',
    title: 'Saved Chat History & New Chat',
    description:
      'Open the top-left menu anytime to view your recent chat history directly inside the sidebar or start a New Chat.',
    highlights: ['Recent Conversations', 'Search Chats', 'New Chat'],
    padding: 6,
    radius: 16,
  },
  {
    id: 'ask_input',
    title: 'Ask Questions, Attach Reports & SOS',
    description:
      'Use the floating SOS button above the input bar for emergencies, type any symptom question for Medi AI, or tap the paperclip icon to attach photos and lab PDFs.',
    highlights: ['Quick SOS', '24/7 Clinical AI', 'Photos & Lab PDFs'],
    padding: 6,
    radius: 26,
  },
];

interface TourContextType {
  tourActive: boolean;
  stepIndex: number;
  currentStep: TourStepMeta;
  totalSteps: number;
  measureVersion: number;
  startTour: () => void;
  stopTour: () => Promise<void>;
  nextStep: () => void;
  prevStep: () => void;
  registerTarget: (id: TourStepId, ref: MeasurableViewRef | null) => void;
  getTargetRef: (id: TourStepId) => MeasurableViewRef | null;
  notifyLayoutChange: () => void;
}

const TourContext = createContext<TourContextType>({
  tourActive: false,
  stepIndex: 0,
  currentStep: TOUR_STEPS[0],
  totalSteps: TOUR_STEPS.length,
  measureVersion: 0,
  startTour: () => {},
  stopTour: async () => {},
  nextStep: () => {},
  prevStep: () => {},
  registerTarget: () => {},
  getTargetRef: () => null,
  notifyLayoutChange: () => {},
});

export function TourProvider({ children }: { children: ReactNode }) {
  const { completeTour, isAuthenticated } = useAuth();
  const [tourActive, setTourActive] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [measureVersion, setMeasureVersion] = useState(0);
  const targetsMapRef = useRef<Map<TourStepId, MeasurableViewRef>>(new Map());

  const currentStep = TOUR_STEPS[stepIndex] || TOUR_STEPS[0];

  const notifyLayoutChange = useCallback(() => {
    setMeasureVersion(v => v + 1);
  }, []);

  const registerTarget = useCallback(
    (id: TourStepId, node: MeasurableViewRef | null) => {
      if (node) {
        targetsMapRef.current.set(id, node);
      } else {
        targetsMapRef.current.delete(id);
      }
    },
    []
  );

  const getTargetRef = useCallback((id: TourStepId) => {
    return targetsMapRef.current.get(id) ?? null;
  }, []);

  const startTour = useCallback(() => {
    setStepIndex(0);
    setTourActive(true);
    setMeasureVersion(v => v + 1);
  }, []);

  const stopTour = useCallback(async () => {
    setTourActive(false);
    setStepIndex(0);
    await completeTour();
  }, [completeTour]);

  const nextStep = useCallback(() => {
    setStepIndex(prev => (prev + 1 < TOUR_STEPS.length ? prev + 1 : prev));
    setMeasureVersion(v => v + 1);
  }, []);

  const prevStep = useCallback(() => {
    setStepIndex(prev => (prev > 0 ? prev - 1 : 0));
    setMeasureVersion(v => v + 1);
  }, []);

  return (
    <TourContext.Provider
      value={{
        tourActive: isAuthenticated && tourActive,
        stepIndex: isAuthenticated ? stepIndex : 0,
        currentStep,
        totalSteps: TOUR_STEPS.length,
        measureVersion,
        startTour,
        stopTour,
        nextStep,
        prevStep,
        registerTarget,
        getTargetRef,
        notifyLayoutChange,
      }}>
      {children}
    </TourContext.Provider>
  );
}

export function useTour() {
  return useContext(TourContext);
}
