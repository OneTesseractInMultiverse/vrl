import { readerStimulus } from "./readers.mjs";

const [language,format,fault] = process.argv.slice(2);
process.stdout.write(readerStimulus(language,format,fault));
