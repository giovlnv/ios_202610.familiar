// Keeps exception messages out of native crash reports: they can quote file names or text. Fails the install if the code to patch moved.
import { readFileSync, writeFileSync } from 'node:fs';

const file = new URL('../node_modules/expo-app-metrics/ios/CrashReporting/CrashReport.swift', import.meta.url);
const from = 'composedMessage: reason.composedMessage as String';
const to = 'composedMessage: ""';
const src = readFileSync(file, 'utf8');
if (src.split(from).length === 2) writeFileSync(file, src.replace(from, to));
else if (!src.includes(to)) throw new Error('expo-app-metrics changed: check CrashReport.swift before shipping');
