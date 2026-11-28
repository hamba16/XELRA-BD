import { randomUUID } from 'node:crypto';

// Test-only storage attestation. Worker tests separately verify real byte hashes
// and the caller-token/service-token separation at this boundary.
export async function verifiedDocument(db, as, value, owner, document, sha = 'a'.repeat(64), expected = null) {
  const upload = randomUUID();
  await as(owner, () => value('select api.begin_file_upload($1,\'document\',$2,\'report.pdf\',\'application/pdf\',32,$3,null,$4)', [upload, document, sha, expected]));
  await db.exec('set role service_role');
  try { await value('select api.verify_file_upload($1,$2,32)', [upload, sha]); }
  finally { await db.exec('reset role'); }
  await as(owner, () => value('select api.commit_document_upload($1)', [upload]));
  return upload;
}
