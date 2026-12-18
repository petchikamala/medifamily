import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import {
  CheckIcon,
  ChevronDownIcon,
  HeartPulseIcon,
} from '@/components/common/SvgIcons';
import { Colors, Fonts, Radii, Shadows } from '@/constants/theme';
import {
  validateAge,
  validateHeight,
  validateWeight,
} from '@/utils/vitalsValidation';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

const COMMON_CONDITIONS = [
  'None',
  'Diabetes',
  'Hypertension',
  'Thyroid',
  'Asthma',
  'Allergies',
  'Heart Disease',
  'Arthritis',
];

function parseConditionTokens(value: string): string[] {
  return value
    .split(',')
    .map(s => s.trim())
    .filter(Boolean);
}

function isConditionActive(value: string, cond: string): boolean {
  return parseConditionTokens(value).some(
    token => token.toLowerCase() === cond.toLowerCase()
  );
}

function getBmiSummary(heightStr: string, weightStr: string): {
  value: string;
  label: string;
  tone: 'emerald' | 'honey' | 'neutral';
} {
  const h = parseFloat(heightStr);
  const w = parseFloat(weightStr);
  if (!Number.isFinite(h) || !Number.isFinite(w) || h < 50 || h > 260 || w < 4 || w > 350) {
    return { value: '—', label: 'Enter cm & kg', tone: 'neutral' };
  }
  const bmi = w / Math.pow(h / 100, 2);
  const formatted = bmi.toFixed(1);
  if (bmi < 18.5) return { value: formatted, label: 'Underweight', tone: 'honey' };
  if (bmi < 25) return { value: formatted, label: 'Normal', tone: 'emerald' };
  if (bmi < 30) return { value: formatted, label: 'Overweight', tone: 'honey' };
  return { value: formatted, label: 'Elevated', tone: 'honey' };
}

interface VitalsFormSectionProps {
  title?: string;
  subtitle?: string;
  variant?: 'card' | 'embedded';
  age: string;
  onChangeAge: (val: string) => void;
  height: string;
  onChangeHeight: (val: string) => void;
  weight: string;
  onChangeWeight: (val: string) => void;
  bloodGroup: string;
  onChangeBloodGroup: (val: string) => void;
  existingDiseases: string;
  onChangeExistingDiseases: (val: string) => void;
  agePlaceholder?: string;
  heightPlaceholder?: string;
  weightPlaceholder?: string;
  diseasesPlaceholder?: string;
  measurementsTargetRef?: (node: React.ElementRef<typeof View> | null) => void;
  bloodGroupTargetRef?: (node: React.ElementRef<typeof View> | null) => void;
  diseasesTargetRef?: (node: React.ElementRef<typeof View> | null) => void;
  onSectionLayout?: () => void;
  onBloodGroupSelected?: (val: string) => void;
  onDiseasesClosed?: () => void;
  showValidationErrors?: boolean;
}

export function VitalsFormSection({
  title = 'My Health Vitals & Medical History',
  subtitle = '',
  variant = 'card',
  age,
  onChangeAge,
  height,
  onChangeHeight,
  weight,
  onChangeWeight,
  bloodGroup,
  onChangeBloodGroup,
  existingDiseases,
  onChangeExistingDiseases,
  agePlaceholder = 'e.g. 28',
  heightPlaceholder = 'e.g. 170 cm',
  weightPlaceholder = 'e.g. 65 kg',
  diseasesPlaceholder = "Other conditions (e.g. Migraine, PCOS) or 'None'",
  measurementsTargetRef,
  bloodGroupTargetRef,
  diseasesTargetRef,
  onSectionLayout,
  onBloodGroupSelected,
  onDiseasesClosed,
  showValidationErrors = false,
}: VitalsFormSectionProps) {
  const [bloodGroupOpen, setBloodGroupOpen] = useState(false);
  const [diseasesOpen, setDiseasesOpen] = useState(false);
  const [ageTouched, setAgeTouched] = useState(false);
  const [heightTouched, setHeightTouched] = useState(false);
  const [weightTouched, setWeightTouched] = useState(false);

  const ageError =
    showValidationErrors || ageTouched ? validateAge(age) : '';
  const heightError =
    showValidationErrors || heightTouched ? validateHeight(height) : '';
  const weightError =
    showValidationErrors || weightTouched ? validateWeight(weight) : '';

  const bmi = useMemo(() => getBmiSummary(height, weight), [height, weight]);

  const handleToggleCondition = (cond: string) => {
    if (cond === 'None') {
      const noneAlready = isConditionActive(existingDiseases, 'None');
      onChangeExistingDiseases(noneAlready ? '' : 'None');
      setDiseasesOpen(false);
      onDiseasesClosed?.();
      return;
    }
    const items = parseConditionTokens(existingDiseases).filter(
      token => token.toLowerCase() !== 'none'
    );
    const existsIndex = items.findIndex(
      token => token.toLowerCase() === cond.toLowerCase()
    );
    if (existsIndex >= 0) {
      items.splice(existsIndex, 1);
      onChangeExistingDiseases(items.join(', '));
    } else {
      items.push(cond);
      onChangeExistingDiseases(items.join(', '));
    }
    setDiseasesOpen(false);
    onDiseasesClosed?.();
  };

  return (
    <View style={variant === 'card' ? styles.card : styles.embeddedWrap}>
      {/* Structured Card Header */}
      {variant === 'card' ? (
        <View style={styles.cardHeader}>
          <View style={styles.headerIconBadge}>
            <HeartPulseIcon size={18} color={Colors.terracotta} />
          </View>
          <View style={styles.headerTextWrap}>
            <Text style={styles.cardTitle}>{title}</Text>
            {Boolean(subtitle) && (
              <Text style={styles.cardSubtitle}>{subtitle}</Text>
            )}
          </View>
        </View>
      ) : (
        <View style={styles.embeddedHeader}>
          <Text style={styles.embeddedTitle}>{title}</Text>
          {Boolean(subtitle) && (
            <Text style={styles.cardSubtitle}>{subtitle}</Text>
          )}
        </View>
      )}

      {/* Subsection 1: Body Measurements & Age */}
      <View
        ref={measurementsTargetRef}
        collapsable={false}
        onLayout={onSectionLayout}
        style={styles.subsection}>
        <Text style={styles.subsectionHeading}>Body Measurements & Age</Text>

        <View style={styles.twoColRow}>
          <View style={styles.colField}>
            <Text style={styles.fieldLabel}>Age</Text>
            <View
              style={[
                styles.inputWithUnit,
                Boolean(ageError) && styles.inputWithUnitError,
              ]}>
              <TextInput
                style={styles.unitInput}
                value={age}
                onChangeText={onChangeAge}
                onBlur={() => setAgeTouched(true)}
                keyboardType="decimal-pad"
                placeholder={agePlaceholder}
                placeholderTextColor={Colors.ink400}
              />
              <Text style={styles.unitSuffix}>yrs</Text>
            </View>
            {Boolean(ageError) && (
              <Text style={styles.fieldErrorText}>{ageError}</Text>
            )}
          </View>

          <View style={styles.colField}>
            <Text style={styles.fieldLabel}>Height</Text>
            <View
              style={[
                styles.inputWithUnit,
                Boolean(heightError) && styles.inputWithUnitError,
              ]}>
              <TextInput
                style={styles.unitInput}
                value={height}
                onChangeText={onChangeHeight}
                onBlur={() => setHeightTouched(true)}
                keyboardType="decimal-pad"
                placeholder={heightPlaceholder}
                placeholderTextColor={Colors.ink400}
              />
              {!height.toLowerCase().includes('cm') && (
                <Text style={styles.unitSuffix}>cm</Text>
              )}
            </View>
            {Boolean(heightError) && (
              <Text style={styles.fieldErrorText}>{heightError}</Text>
            )}
          </View>
        </View>

        <View style={[styles.twoColRow, { marginBottom: 0 }]}>
          <View style={styles.colField}>
            <Text style={styles.fieldLabel}>Weight</Text>
            <View
              style={[
                styles.inputWithUnit,
                Boolean(weightError) && styles.inputWithUnitError,
              ]}>
              <TextInput
                style={styles.unitInput}
                value={weight}
                onChangeText={onChangeWeight}
                onBlur={() => setWeightTouched(true)}
                keyboardType="decimal-pad"
                placeholder={weightPlaceholder}
                placeholderTextColor={Colors.ink400}
              />
              {!weight.toLowerCase().includes('kg') && (
                <Text style={styles.unitSuffix}>kg</Text>
              )}
            </View>
            {Boolean(weightError) && (
              <Text style={styles.fieldErrorText}>{weightError}</Text>
            )}
          </View>

          <View style={styles.colField}>
            <Text style={styles.fieldLabel}>Body Mass Index</Text>
            <View
              style={[
                styles.bmiBox,
                bmi.tone === 'emerald' && styles.bmiBoxWarm,
                bmi.tone === 'honey' && styles.bmiBoxHoney,
              ]}>
              <Text
                style={[
                  styles.bmiValue,
                  bmi.tone === 'emerald' && styles.bmiTextWarm,
                  bmi.tone === 'honey' && styles.bmiTextHoney,
                ]}>
                {bmi.value}
              </Text>
              <Text
                style={[
                  styles.bmiLabel,
                  bmi.tone === 'emerald' && styles.bmiTextWarm,
                  bmi.tone === 'honey' && styles.bmiTextHoney,
                ]}
                numberOfLines={1}>
                {bmi.label}
              </Text>
            </View>
          </View>
        </View>
      </View>

      {/* Subsection 2: Blood Group Trigger Button & Expandable Checkbox List */}
      <View
        ref={bloodGroupTargetRef}
        collapsable={false}
        onLayout={onSectionLayout}
        style={styles.subsection}>
        <Text style={styles.subsectionHeading}>Blood Group</Text>

        <TouchableOpacity
          style={[
            styles.selectorButton,
            bloodGroupOpen && styles.selectorButtonOpen,
          ]}
          onPress={() => {
            setBloodGroupOpen(prev => !prev);
            setDiseasesOpen(false);
          }}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityState={{ expanded: bloodGroupOpen }}
          accessibilityLabel="Select Blood Group">
          <View style={styles.selectorTextWrap}>
            <Text
              style={[
                styles.selectorValueText,
                !bloodGroup && styles.selectorPlaceholderText,
              ]}
              numberOfLines={1}>
              {bloodGroup ? bloodGroup : 'Select Blood Group'}
            </Text>
          </View>

          {Boolean(bloodGroup) && (
            <View style={styles.selectedPill}>
              <Text style={styles.selectedPillText}>{bloodGroup}</Text>
            </View>
          )}

          <View style={bloodGroupOpen ? styles.chevronRotated : undefined}>
            <ChevronDownIcon
              size={18}
              color={bloodGroupOpen ? Colors.terracotta : Colors.ink500}
            />
          </View>
        </TouchableOpacity>

        {bloodGroupOpen && (
          <View style={styles.dropdownPanel}>
            <View style={styles.checklistGrid}>
              {BLOOD_GROUPS.map(bg => {
                const checked = bloodGroup === bg;
                return (
                  <TouchableOpacity
                    key={bg}
                    style={[
                      styles.checklistItem,
                      checked && styles.checklistItemChecked,
                    ]}
                    onPress={() => {
                      onChangeBloodGroup(bg);
                      setBloodGroupOpen(false);
                      onBloodGroupSelected?.(bg);
                    }}
                    activeOpacity={0.75}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked }}>
                    <View
                      style={[
                        styles.checkboxBox,
                        checked && styles.checkboxBoxChecked,
                      ]}>
                      {checked && (
                        <CheckIcon size={11} color="#ffffff" strokeWidth={3} />
                      )}
                    </View>
                    <Text
                      style={[
                        styles.checklistLabel,
                        checked && styles.checklistLabelChecked,
                      ]}>
                      {bg}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <TouchableOpacity
              style={styles.doneRowButton}
              onPress={() => setBloodGroupOpen(false)}
              activeOpacity={0.8}>
              <Text style={styles.doneRowButtonText}>Done</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Subsection 3: Existing Diseases Trigger Button & Expandable Checkbox List */}
      <View
        ref={diseasesTargetRef}
        collapsable={false}
        onLayout={onSectionLayout}
        style={[styles.subsection, styles.lastSubsection]}>
        <Text style={styles.subsectionHeading}>Existing Diseases</Text>

        <TouchableOpacity
          style={[
            styles.selectorButton,
            diseasesOpen && styles.selectorButtonOpen,
          ]}
          onPress={() => {
            setDiseasesOpen(prev => !prev);
            setBloodGroupOpen(false);
          }}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityState={{ expanded: diseasesOpen }}
          accessibilityLabel="Select Existing Diseases">
          <View style={styles.selectorTextWrap}>
            <Text
              style={[
                styles.selectorValueText,
                !existingDiseases.trim() && styles.selectorPlaceholderText,
              ]}
              numberOfLines={1}>
              {existingDiseases.trim()
                ? existingDiseases.trim()
                : 'Select Existing Diseases'}
            </Text>
          </View>

          <View style={diseasesOpen ? styles.chevronRotated : undefined}>
            <ChevronDownIcon
              size={18}
              color={diseasesOpen ? Colors.terracotta : Colors.ink500}
            />
          </View>
        </TouchableOpacity>

        {diseasesOpen && (
          <View style={styles.dropdownPanel}>
            <View style={styles.checklistGrid}>
              {COMMON_CONDITIONS.map(cond => {
                const checked = isConditionActive(existingDiseases, cond);
                const isNone = cond === 'None';
                return (
                  <TouchableOpacity
                    key={cond}
                    style={[
                      styles.checklistItem,
                      checked &&
                        (isNone
                          ? styles.checklistItemNoneChecked
                          : styles.checklistItemChecked),
                    ]}
                    onPress={() => handleToggleCondition(cond)}
                    activeOpacity={0.75}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked }}>
                    <View
                      style={[
                        styles.checkboxBox,
                        checked && styles.checkboxBoxChecked,
                      ]}>
                      {checked && (
                        <CheckIcon size={11} color="#ffffff" strokeWidth={3} />
                      )}
                    </View>
                    <Text
                      style={[
                        styles.checklistLabel,
                        checked && styles.checklistLabelChecked,
                      ]}
                      numberOfLines={1}>
                      {cond}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.customFieldLabel}>
              Additional / Custom Conditions
            </Text>
            <TextInput
              style={styles.diseasesInput}
              value={existingDiseases}
              onChangeText={onChangeExistingDiseases}
              onSubmitEditing={() => {
                setDiseasesOpen(false);
                onDiseasesClosed?.();
              }}
              returnKeyType="done"
              placeholder={diseasesPlaceholder}
              placeholderTextColor={Colors.ink400}
            />

            <TouchableOpacity
              style={styles.doneRowButton}
              onPress={() => {
                setDiseasesOpen(false);
                onDiseasesClosed?.();
              }}
              activeOpacity={0.8}>
              <Text style={styles.doneRowButtonText}>Done</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.paper,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    borderRadius: Radii.lg,
    padding: 16,
    marginBottom: 16,
    ...Shadows.subtle,
  },
  embeddedWrap: {
    marginTop: 6,
    marginBottom: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
    paddingTop: 14,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  embeddedHeader: {
    marginBottom: 4,
  },
  embeddedTitle: {
    fontFamily: Fonts.sansBold,
    fontSize: 15,
    color: Colors.ink900,
  },
  headerIconBadge: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: Colors.terracottaSoft,
    borderWidth: 1,
    borderColor: '#fed7aa',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTextWrap: {
    flex: 1,
  },
  cardTitle: {
    fontFamily: Fonts.sansBold,
    fontSize: 15,
    color: Colors.ink900,
  },
  cardSubtitle: {
    fontFamily: Fonts.sans,
    fontSize: 11.5,
    color: Colors.ink500,
    marginTop: 2,
  },
  subsection: {
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  lastSubsection: {
    paddingBottom: 2,
    borderBottomWidth: 0,
  },
  subsectionHeading: {
    fontFamily: Fonts.sansBold,
    fontSize: 11.5,
    color: Colors.terracottaDark,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 10,
  },
  twoColRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 10,
  },
  colField: {
    flex: 1,
  },
  fieldLabel: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 12,
    color: Colors.ink800,
    marginBottom: 5,
  },
  inputWithUnit: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.sand50,
    borderWidth: 1.5,
    borderColor: Colors.borderSubtle,
    borderRadius: Radii.md,
    paddingHorizontal: 12,
    height: 44,
  },
  inputWithUnitError: {
    borderColor: Colors.alert,
    backgroundColor: Colors.alertSoft,
  },
  fieldErrorText: {
    fontFamily: Fonts.sansMedium,
    fontSize: 11,
    color: Colors.alert,
    marginTop: 4,
  },
  unitInput: {
    flex: 1,
    fontFamily: Fonts.sansMedium,
    fontSize: 14,
    color: Colors.ink900,
    paddingVertical: 0,
  },
  unitSuffix: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 11.5,
    color: Colors.ink500,
    marginLeft: 4,
  },
  bmiBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.sand50,
    borderWidth: 1.5,
    borderColor: Colors.borderSubtle,
    borderRadius: Radii.md,
    paddingHorizontal: 12,
    height: 44,
    gap: 6,
  },
  bmiBoxWarm: {
    backgroundColor: Colors.terracottaSoft,
    borderColor: '#fed7aa',
  },
  bmiBoxHoney: {
    backgroundColor: Colors.honeySoft,
    borderColor: Colors.honeyBorder,
  },
  bmiValue: {
    fontFamily: Fonts.serifBold,
    fontSize: 15,
    color: Colors.ink800,
  },
  bmiLabel: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 11,
    color: Colors.ink500,
    flexShrink: 1,
  },
  bmiTextWarm: {
    color: Colors.terracottaDark,
  },
  bmiTextHoney: {
    color: '#92400e',
  },
  selectorButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.sand50,
    borderWidth: 1.5,
    borderColor: Colors.borderSubtle,
    borderRadius: Radii.md,
    paddingHorizontal: 14,
    minHeight: 46,
    paddingVertical: 10,
  },
  selectorButtonOpen: {
    borderColor: Colors.terracotta,
    backgroundColor: Colors.paper,
  },
  selectorTextWrap: {
    flex: 1,
  },
  selectorValueText: {
    fontFamily: Fonts.sansMedium,
    fontSize: 14,
    color: Colors.ink900,
  },
  selectorPlaceholderText: {
    color: Colors.ink400,
  },
  selectedPill: {
    backgroundColor: Colors.terracottaSoft,
    borderWidth: 1,
    borderColor: '#fed7aa',
    borderRadius: Radii.full,
    paddingHorizontal: 9,
    paddingVertical: 2,
  },
  selectedPillText: {
    fontFamily: Fonts.sansBold,
    fontSize: 11,
    color: Colors.terracotta,
  },
  chevronRotated: {
    transform: [{ rotate: '180deg' }],
  },
  dropdownPanel: {
    marginTop: 10,
    backgroundColor: Colors.sand25,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    borderRadius: Radii.md,
    padding: 12,
  },
  checklistGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  checklistItem: {
    width: '48.5%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    backgroundColor: Colors.paper,
    borderWidth: 1.5,
    borderColor: Colors.borderSubtle,
    borderRadius: Radii.md,
    paddingHorizontal: 11,
    paddingVertical: 9,
  },
  checklistItemChecked: {
    backgroundColor: Colors.terracottaSoft,
    borderColor: Colors.terracotta,
  },
  checklistItemNoneChecked: {
    backgroundColor: Colors.sand100,
    borderColor: Colors.terracotta,
  },
  checkboxBox: {
    width: 18,
    height: 18,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: Colors.sand300,
    backgroundColor: Colors.paper,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxBoxChecked: {
    backgroundColor: Colors.terracotta,
    borderColor: Colors.terracotta,
  },
  checklistLabel: {
    flex: 1,
    fontFamily: Fonts.sansMedium,
    fontSize: 13,
    color: Colors.ink800,
  },
  checklistLabelChecked: {
    fontFamily: Fonts.sansBold,
    color: Colors.terracottaDark,
  },
  customFieldLabel: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 11.5,
    color: Colors.ink600,
    marginTop: 12,
    marginBottom: 6,
  },
  diseasesInput: {
    backgroundColor: Colors.paper,
    borderWidth: 1.5,
    borderColor: Colors.borderSubtle,
    borderRadius: Radii.md,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontFamily: Fonts.sansMedium,
    fontSize: 13.5,
    color: Colors.ink900,
  },
  doneRowButton: {
    alignSelf: 'flex-end',
    marginTop: 10,
    backgroundColor: Colors.terracottaSoft,
    borderWidth: 1,
    borderColor: '#fed7aa',
    borderRadius: Radii.full,
    paddingHorizontal: 14,
    paddingVertical: 5,
  },
  doneRowButtonText: {
    fontFamily: Fonts.sansBold,
    fontSize: 12,
    color: Colors.terracotta,
  },
});
