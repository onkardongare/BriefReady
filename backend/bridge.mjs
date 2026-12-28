// A fixed, data-only bridge to the browser's exact deterministic engine.
import { analyze, validateEvidence } from '../engine.js';
let raw='';
for await (const chunk of process.stdin) {
  raw+=chunk;
  if(raw.length>100000)process.exit(1);
}
try {
  const request=JSON.parse(raw);
  const result=analyze(request);
  if(!validateEvidence(result))process.exit(1);
  process.stdout.write(JSON.stringify(result));
} catch {
  process.exitCode=1;
}
