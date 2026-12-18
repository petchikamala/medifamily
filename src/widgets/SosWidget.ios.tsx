import { HStack, RoundedRectangle, Text, ZStack } from '@expo/ui/swift-ui';
import {
  background,
  cornerRadius,
  font,
  foregroundStyle,
  frame,
  padding,
  widgetURL,
} from '@expo/ui/swift-ui/modifiers';
import { createWidget } from 'expo-widgets';

export interface SosWidgetProps {
  familyCount?: number;
  primaryContact?: string;
}

/**
 * Compact iOS home screen SOS pill button widget matching the chat SOS pill.
 * Tapping launches `medifamily://sos` directly into Emergency SOS.
 */
function MediFamilySosIosWidget(_props: SosWidgetProps) {
  'widget';

  return (
    <ZStack
      modifiers={[
        frame({ maxWidth: Infinity, maxHeight: Infinity }),
        padding({ all: 6 }),
        widgetURL('medifamily://sos'),
      ]}>
      <HStack
        spacing={6}
        modifiers={[
          padding({ horizontal: 14, vertical: 8 }),
          background('#c2410c'),
          cornerRadius(999),
        ]}>
        <ZStack
          modifiers={[
            frame({ width: 18, height: 18 }),
            background('#ffffff'),
            cornerRadius(9),
          ]}>
          <RoundedRectangle
            cornerRadius={1.5}
            modifiers={[
              frame({ width: 10, height: 3 }),
              foregroundStyle('#c2410c'),
            ]}
          />
          <RoundedRectangle
            cornerRadius={1.5}
            modifiers={[
              frame({ width: 3, height: 10 }),
              foregroundStyle('#c2410c'),
            ]}
          />
        </ZStack>
        <Text
          modifiers={[
            font({ size: 14, weight: 'heavy' }),
            foregroundStyle('#ffffff'),
          ]}>
          SOS
        </Text>
      </HStack>
    </ZStack>
  );
}

const SosWidget = createWidget<SosWidgetProps>(
  'MediFamilySosWidget',
  MediFamilySosIosWidget,
  { familyCount: 0, primaryContact: 'Family' }
);

export default SosWidget;
