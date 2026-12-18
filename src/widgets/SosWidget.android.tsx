import { Box, Row, Spacer, Text } from '@expo/ui/jetpack-compose';
import {
  background,
  cornerRadius,
  fillMaxSize,
  height,
  openURL,
  padding,
  paddingAll,
  width,
  wrapContentHeight,
  wrapContentWidth,
} from '@expo/ui/jetpack-compose/modifiers';
import { createWidget } from 'expo-widgets';

export interface SosWidgetProps {
  familyCount?: number;
  primaryContact?: string;
}

/**
 * Compact home screen SOS pill button inspired by warm minimal health CTAs,
 * sized cleanly to match the in-app SOS floating pill.
 * Tapping launches `medifamily://sos` directly into Emergency SOS.
 */
function MediFamilySosAndroidWidget(_props: SosWidgetProps) {
  'widget';

  return (
    <Box
      contentAlignment="center"
      modifiers={[
        fillMaxSize(),
        paddingAll(4),
        openURL('medifamily://sos'),
      ]}>
      <Box
        contentAlignment="center"
        modifiers={[
          width(98),
          height(38),
          background('#fed7aa'),
          cornerRadius(19),
          padding(1.5, 1.5, 1.5, 1.5),
          openURL('medifamily://sos'),
        ]}>
        <Box
          contentAlignment="center"
          modifiers={[
            fillMaxSize(),
            background('#c2410c'),
            cornerRadius(17.5),
            padding(12, 6, 12, 6),
            openURL('medifamily://sos'),
          ]}>
          <Row
            horizontalAlignment="center"
            verticalAlignment="center"
            modifiers={[wrapContentWidth(), wrapContentHeight()]}>
            <Box
              contentAlignment="center"
              modifiers={[
                width(18),
                height(18),
                background('#ffffff'),
                cornerRadius(9),
              ]}>
              <Box
                modifiers={[
                  width(10),
                  height(3),
                  background('#c2410c'),
                  cornerRadius(1.5),
                ]}
              />
              <Box
                modifiers={[
                  width(3),
                  height(10),
                  background('#c2410c'),
                  cornerRadius(1.5),
                ]}
              />
            </Box>
            <Spacer modifiers={[width(6)]} />
            <Text
              color="#ffffff"
              style={{
                fontSize: 14,
                fontWeight: '800',
                letterSpacing: 0.8,
              }}>
              SOS
            </Text>
          </Row>
        </Box>
      </Box>
    </Box>
  );
}

const SosWidget = createWidget<SosWidgetProps>(
  'MediFamilySosWidget',
  MediFamilySosAndroidWidget,
  { familyCount: 0, primaryContact: 'Family' }
);

export default SosWidget;
