// Do not consume a challenge or update a profile until the reviewed school
// workflow and atomic, rate-limited server-side implementation are ready.
import { handleSchoolVerification } from './handler.ts';

Deno.serve(handleSchoolVerification);
