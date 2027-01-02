import Constants from 'expo-constants';

const variant = Constants.expoConfig?.extra?.variant;
/** tester: the public build plus calliope books, for two phones */
export const isTester = variant === 'tester';
export const isPublic = variant === 'public' || isTester;
export const isPersonal = !isPublic;
