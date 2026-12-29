import { practitionerStimulus } from "./practitioners.mjs";

const [mode,language,variant] = process.argv.slice(2);
process.stdout.write(practitionerStimulus(mode,language,variant));
