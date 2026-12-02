import { View } from 'react-native';

/** The little bar at the top of a sheet: it can be dragged down to close. */
export function SheetGrabber() {
  return (
    <View pointerEvents="none" className="items-center pb-1 pt-2">
      <View className="h-[5px] w-10 rounded-full bg-background-selected" />
    </View>
  );
}
