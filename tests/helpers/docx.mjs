import { execFileSync } from 'node:child_process';
export function docxParts(path) {
  return JSON.parse(execFileSync('python', ['-c', 'import zipfile,json,sys,xml.etree.ElementTree as E; z=zipfile.ZipFile(sys.argv[1]); assert z.testzip() is None; parts={n:z.read(n).decode("utf-8") for n in z.namelist() if n.endswith(".xml") or n.endswith(".rels")}; [E.fromstring(v) for v in parts.values()]; print(json.dumps(parts))', path], { encoding: 'utf8' }));
}
