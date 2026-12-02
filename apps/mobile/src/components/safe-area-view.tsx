import { styled } from 'react-native-css';
import { SafeAreaView as BaseSafeAreaView } from 'react-native-safe-area-context';

// react-native-css only maps `className` on core components: without this, a SafeAreaView
// silently drops its classes (flex-1, padding…) and the screen collapses.
export const SafeAreaView = styled(BaseSafeAreaView);
